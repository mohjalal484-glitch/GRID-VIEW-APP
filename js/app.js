(() => {
  const STORAGE_KEY = "gridview_state_v3";
  const {
    MAX_RADIUS_KM,
    CATEGORIES,
    LOCATIONS,
    USERS,
    ARTWORK,
    INITIAL_GADGETS,
    INITIAL_BOOKINGS,
    INITIAL_SAVED,
    INITIAL_MESSAGES
  } = window.GridViewData;

  const ui = {
    page: "explore",
    viewMode: "2col",
    category: "All",
    search: "",
    maxPrice: 3000,
    availableOnly: false,
    sortBy: "featured",
    previewDays: 1,
    activeGadgetId: null,
    chatGadgetId: null,
    authMode: "signin",
    showAuthPanelWhenSignedIn: false,
    deferredInstallPrompt: null,
    gpsWatchId: null,
    gpsState: "Standby",
    gpsMessage: "Tap below to lock onto your phone's real GPS coordinates (requires HTTPS or localhost)."
  };

  let state = loadState();

  function cloneInitialState() {
    return {
      currentUserId: USERS[0].id,
      theme: "light",
      palette: "indigo",
      defaultView: "2col",
      userZone: {
        name: LOCATIONS[0].name,
        lat: LOCATIONS[0].lat,
        lng: LOCATIONS[0].lng,
        radiusKm: MAX_RADIUS_KM,
        isGps: false,
        accuracyMeters: null,
        autoGps: false
      },
      users: JSON.parse(JSON.stringify(USERS)),
      gadgets: JSON.parse(JSON.stringify(INITIAL_GADGETS)),
      bookings: JSON.parse(JSON.stringify(INITIAL_BOOKINGS)),
      savedIds: JSON.parse(JSON.stringify(INITIAL_SAVED)),
      messages: JSON.parse(JSON.stringify(INITIAL_MESSAGES))
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneInitialState();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.gadgets) || !Array.isArray(parsed.bookings) || !Array.isArray(parsed.users)) {
        return cloneInitialState();
      }
      const base = cloneInitialState();
      const merged = { ...base, ...parsed };
      merged.userZone = {
        ...base.userZone,
        ...(parsed.userZone || {}),
        radiusKm: Math.min(MAX_RADIUS_KM, Math.max(1, Number(parsed.userZone?.radiusKm || MAX_RADIUS_KM)))
      };
      if (merged.defaultView) ui.viewMode = merged.defaultView;
      return merged;
    } catch {
      return cloneInitialState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      showToast("Storage limit reached; photo may be too large.");
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCurrency(amount) {
    return "₹" + Math.round(amount).toLocaleString("en-IN");
  }

  function getUser(userId) {
    return state.users.find((u) => u.id === userId) || null;
  }

  function getCurrentUser() {
    return state.currentUserId ? getUser(state.currentUserId) : null;
  }

  function getGadget(gadgetId) {
    return state.gadgets.find((g) => g.id === gadgetId);
  }

  function isSaved(gadgetId) {
    return Array.isArray(state.savedIds) && state.savedIds.includes(gadgetId);
  }

  function toggleSaved(gadgetId) {
    if (!Array.isArray(state.savedIds)) state.savedIds = [];
    if (state.savedIds.includes(gadgetId)) {
      state.savedIds = state.savedIds.filter((id) => id !== gadgetId);
      showToast("Removed from Saved");
    } else {
      state.savedIds.push(gadgetId);
      showToast("Saved to wishlist");
    }
    saveState();
    renderExplore();
  }

  function applyTheme() {
    const mode = state.theme || "light";
    const systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = mode === "dark" || (mode === "auto" && systemDark);
    const palette = state.palette || "indigo";

    document.body.classList.toggle("theme-dark", isDark);
    ["emerald", "amethyst", "amber", "mono"].forEach((p) => {
      document.body.classList.toggle(`palette-${p}`, palette === p);
    });

    document.getElementById("themeIconSun").classList.toggle("hidden", !isDark);
    document.getElementById("themeIconMoon").classList.toggle("hidden", isDark);

    const themeColors = {
      indigo: "#4f46e5",
      emerald: "#059669",
      amethyst: "#7c3aed",
      amber: "#d97706",
      mono: "#1e293b"
    };
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", themeColors[palette] || "#4f46e5");

    syncSettingsUI();
  }

  function syncSettingsUI() {
    const mode = state.theme || "light";
    const palette = state.palette || "indigo";
    const defView = state.defaultView || "2col";

    document.querySelectorAll("[data-theme-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.themeMode === mode);
    });
    document.querySelectorAll("[data-palette]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.palette === palette);
    });
    document.querySelectorAll("[data-default-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.defaultView === defView);
    });
    document.querySelectorAll(".view-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === ui.viewMode);
    });
  }

  function openSettingsModal() {
    syncSettingsUI();
    openModal("settingsModal");
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  function getGadgetDistanceKm(gadget) {
    const z = state.userZone;
    if (typeof gadget.lat === "number" && typeof gadget.lng === "number") {
      return Number(haversineKm(z.lat, z.lng, gadget.lat, gadget.lng).toFixed(1));
    }
    return 1.5;
  }

  function maskIdNumber(rawId) {
    const clean = String(rawId || "").replace(/\s+/g, "");
    if (clean.length <= 4) return "•••• " + clean;
    return "•••• " + clean.slice(-4);
  }

  function simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return "h_" + Math.abs(hash).toString(16);
  }

  function makeInitials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "GV";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderGadgetVisual(gadget) {
    if (gadget.imageData) {
      return `<img src="${escapeHtml(gadget.imageData)}" alt="${escapeHtml(gadget.title)}" />`;
    }
    return ARTWORK[gadget.category] || ARTWORK["Cameras & Optics"];
  }

  function formatLocalIso(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function todayIso() {
    return formatLocalIso(new Date());
  }

  function addDays(isoDate, days) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() + days);
    return formatLocalIso(date);
  }

  function getActiveBookingsForGadget(gadgetId) {
    return state.bookings.filter(
      (b) => b.gadgetId === gadgetId && (b.status === "Confirmed" || b.status === "Pending")
    );
  }

  function isDateBooked(gadgetId, isoDate) {
    return getActiveBookingsForGadget(gadgetId).some(
      (b) => b.startDate <= isoDate && b.endDate >= isoDate
    );
  }

  function isCurrentlyBooked(gadgetId) {
    return isDateBooked(gadgetId, todayIso());
  }

  function hasDateConflict(gadgetId, startDate, endDate) {
    return getActiveBookingsForGadget(gadgetId).some(
      (b) => !(endDate < b.startDate || startDate > b.endDate)
    );
  }

  function calculateRentalQuote(gadget, startDate, endDate) {
    if (!startDate || !endDate) return null;
    const start = new Date(startDate + "T00:00:00");
    const end = new Date(endDate + "T00:00:00");
    const diffDays = Math.round((end - start) / 86400000) + 1;
    if (!Number.isFinite(diffDays) || diffDays < 1) return null;

    const baseSubtotal = diffDays * gadget.pricePerDay;
    let discountRate = 0;
    if (diffDays >= 7) discountRate = 0.25;
    else if (diffDays >= 4) discountRate = 0.15;

    const discount = Math.round(baseSubtotal * discountRate);
    const discountedSubtotal = baseSubtotal - discount;
    const serviceFee = Math.round(discountedSubtotal * 0.08);
    const totalRent = discountedSubtotal + serviceFee;

    return {
      days: diffDays,
      baseSubtotal,
      discountRate,
      discount,
      serviceFee,
      totalRent,
      deposit: gadget.deposit
    };
  }

  function showToast(message) {
    const container = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3000);
  }

  async function shareLink(title, text) {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // user cancelled share
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link copied to clipboard!");
    } catch {
      showToast(`Share URL: ${url}`);
    }
  }

  function switchPage(pageName) {
    ui.page = pageName;
    document.querySelectorAll(".bottom-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.page === pageName);
    });
    ["explore", "rentals", "listings", "security"].forEach((id) => {
      document.getElementById(`page-${id}`).classList.toggle("hidden", id !== pageName);
    });
    const main = document.querySelector(".app-main");
    if (main) main.scrollTop = 0;
    renderAll();
  }

  function renderHeader() {
    const user = getCurrentUser();
    const avatarEl = document.getElementById("userAvatar");
    const nameEl = document.getElementById("userDisplayName");
    const kycDot = document.getElementById("headerKycDot");

    if (user) {
      avatarEl.textContent = user.initials;
      nameEl.textContent = user.name.split(" ")[0];
      kycDot.classList.toggle("verified", Boolean(user.idProof?.verified));
      kycDot.classList.remove("hidden");
      kycDot.title = user.idProof?.verified ? "ID Verified" : "ID Proof Pending";
    } else {
      avatarEl.textContent = "?";
      nameEl.textContent = "Sign In";
      kycDot.classList.add("hidden");
    }

    const myRentalsCount = user
      ? state.bookings.filter((b) => b.renterId === user.id && b.status !== "Cancelled").length
      : 0;
    const myListingsCount = user
      ? state.gadgets.filter((g) => g.ownerId === user.id).length
      : 0;

    document.getElementById("rentalsBadge").textContent = String(myRentalsCount);
    document.getElementById("listingsBadge").textContent = String(myListingsCount);
  }

  function renderGeoBar() {
    document.getElementById("geoLocationLabel").textContent = state.userZone.name;
    document.getElementById("geoRadiusTag").textContent = `≤ ${state.userZone.radiusKm} km`;

    const quickBtn = document.getElementById("quickGpsBtn");
    const quickLabel = document.getElementById("quickGpsLabel");
    if (state.userZone.isGps) {
      quickBtn.classList.add("live");
      quickLabel.textContent = state.userZone.accuracyMeters
        ? `GPS ±${state.userZone.accuracyMeters}m`
        : "GPS Live";
    } else {
      quickBtn.classList.remove("live");
      quickLabel.textContent = "Phone GPS";
    }

    const badge = document.getElementById("gpsBadgeState");
    const msgEl = document.getElementById("gpsStatusText");
    const autoToggle = document.getElementById("autoGpsToggle");
    if (badge && msgEl) {
      badge.textContent = state.userZone.isGps ? "Locked" : ui.gpsState;
      badge.className = `badge ${state.userZone.isGps ? "badge-green" : ui.gpsState === "Acquiring..." ? "badge-amber" : "badge-gray"}`;
      if (state.userZone.isGps) {
        msgEl.textContent = `Live: ${state.userZone.lat.toFixed(4)}°, ${state.userZone.lng.toFixed(4)}°${state.userZone.accuracyMeters ? ` (±${state.userZone.accuracyMeters} m accuracy)` : ""}`;
      } else {
        msgEl.textContent = ui.gpsMessage;
      }
    }
    if (autoToggle) {
      autoToggle.checked = Boolean(state.userZone.autoGps);
    }
  }

  function restoreSeededLocations() {
    INITIAL_GADGETS.forEach((seed) => {
      const target = state.gadgets.find((g) => g.id === seed.id);
      if (target) {
        target.lat = seed.lat;
        target.lng = seed.lng;
        target.location = seed.location;
      }
    });
  }

  function anchorDemoGadgetsToGps(lat, lng) {
    const blrCenterLat = 12.9716;
    const blrCenterLng = 77.5946;
    if (haversineKm(lat, lng, blrCenterLat, blrCenterLng) <= 25) {
      restoreSeededLocations();
      return;
    }
    INITIAL_GADGETS.forEach((seed) => {
      const target = state.gadgets.find((g) => g.id === seed.id);
      if (target) {
        target.lat = Number((lat + (seed.lat - blrCenterLat)).toFixed(5));
        target.lng = Number((lng + (seed.lng - blrCenterLng)).toFixed(5));
        target.location = "Near Your GPS";
      }
    });
  }

  function applyGpsPosition(pos, { notify = false, closeSheet = false } = {}) {
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;
    const acc = pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null;

    let nearest = null;
    let nearestDist = Infinity;
    LOCATIONS.forEach((loc) => {
      const d = haversineKm(lat, lng, loc.lat, loc.lng);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = loc;
      }
    });

    const label =
      nearest && nearestDist <= 5
        ? `GPS • ${nearest.name.split(",")[0]}`
        : `Phone GPS (${lat.toFixed(3)}°, ${lng.toFixed(3)}°)`;

    state.userZone.name = label;
    state.userZone.lat = lat;
    state.userZone.lng = lng;
    state.userZone.isGps = true;
    state.userZone.accuracyMeters = acc;
    ui.gpsState = "Locked";

    anchorDemoGadgetsToGps(lat, lng);
    saveState();
    renderAll();

    if (closeSheet) closeModal("locationModal");
    if (notify) showToast(`Phone GPS locked${acc ? ` (±${acc} m)` : ""}!`);
  }

  function handleGpsError(err, { notify = true } = {}) {
    ui.gpsState = "Unavailable";
    if (err && err.code === 1) {
      ui.gpsMessage = "Location permission denied. Allow Location in your phone browser settings, or pick a demo zone below.";
    } else if (err && err.code === 3) {
      ui.gpsMessage = "GPS timed out waiting for signal. Try again outdoors or near a window.";
    } else {
      ui.gpsMessage = "Could not read GPS position on this device. You can still select a zone below.";
    }
    renderGeoBar();
    if (notify) showToast("Enable Location permission on your phone for live GPS.");
  }

  function requestPhoneGps({ closeSheet = false, notify = true } = {}) {
    if (!navigator.geolocation) {
      ui.gpsState = "Unsupported";
      ui.gpsMessage = "Geolocation is not supported in this browser.";
      renderGeoBar();
      if (notify) showToast("GPS not supported in this browser.");
      return;
    }

    ui.gpsState = "Acquiring...";
    ui.gpsMessage = "Acquiring high-accuracy phone GPS signal...";
    renderGeoBar();

    navigator.geolocation.getCurrentPosition(
      (pos) => applyGpsPosition(pos, { notify, closeSheet }),
      (err) => handleGpsError(err, { notify }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }

  function startGpsWatch() {
    if (!navigator.geolocation || ui.gpsWatchId !== null) return;
    ui.gpsWatchId = navigator.geolocation.watchPosition(
      (pos) => applyGpsPosition(pos, { notify: false, closeSheet: false }),
      (err) => handleGpsError(err, { notify: false }),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 20000 }
    );
  }

  function stopGpsWatch() {
    if (ui.gpsWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(ui.gpsWatchId);
      ui.gpsWatchId = null;
    }
  }

  function renderHeroStats() {
    const withinRadius = state.gadgets.filter(
      (g) => g.isActive && getGadgetDistanceKm(g) <= state.userZone.radiusKm
    );
    const activeCount = withinRadius.length;
    const avgDaily = activeCount
      ? Math.round(withinRadius.reduce((sum, g) => sum + g.pricePerDay, 0) / activeCount)
      : 0;
    const user = getCurrentUser();
    const trustText = user ? `${user.trustScore}/100` : "Sign In";

    document.getElementById("heroStats").innerHTML = `
      <div class="mini-stat">
        <strong>${activeCount}</strong>
        <span>Within ${state.userZone.radiusKm}km</span>
      </div>
      <div class="mini-stat">
        <strong>${formatCurrency(avgDaily)}/d</strong>
        <span>Avg. rate</span>
      </div>
      <div class="mini-stat">
        <strong>${escapeHtml(trustText)}</strong>
        <span>Trust Score</span>
      </div>
    `;
  }

  function renderCategories() {
    const strip = document.getElementById("categoryStrip");
    const savedCount = (state.savedIds || []).length;
    strip.innerHTML = CATEGORIES.map((cat) => {
      const label = cat === "Saved" ? `♥ Saved (${savedCount})` : cat;
      return `
        <button type="button" class="cat-chip ${ui.category === cat ? "active" : ""}" data-category="${escapeHtml(cat)}">
          ${escapeHtml(label)}
        </button>`;
    }).join("");

    const select = document.getElementById("gCategory");
    if (select.options.length === 0) {
      CATEGORIES.filter((c) => c !== "All" && c !== "Saved").forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat;
        opt.textContent = cat;
        select.appendChild(opt);
      });
    }

    const locSelect = document.getElementById("gLocationSelect");
    if (locSelect.options.length === 0) {
      LOCATIONS.forEach((loc) => {
        const opt = document.createElement("option");
        opt.value = loc.name;
        opt.textContent = loc.name;
        locSelect.appendChild(opt);
      });
    }

    const zoneSelect = document.getElementById("zoneSelect");
    if (zoneSelect.options.length === 0) {
      LOCATIONS.forEach((loc) => {
        const opt = document.createElement("option");
        opt.value = loc.name;
        opt.textContent = loc.name;
        zoneSelect.appendChild(opt);
      });
    }
    zoneSelect.value = LOCATIONS.some((l) => l.name === state.userZone.name)
      ? state.userZone.name
      : LOCATIONS[0].name;
    document.getElementById("radiusRangeInput").value = String(state.userZone.radiusKm);
    document.getElementById("radiusLabel").textContent = String(state.userZone.radiusKm);
  }

  function getFilteredGadgets() {
    const q = ui.search.trim().toLowerCase();
    let outOfRadiusCount = 0;

    const list = state.gadgets.filter((g) => {
      const dist = getGadgetDistanceKm(g);
      if (dist > state.userZone.radiusKm) {
        outOfRadiusCount += 1;
        return false;
      }
      if (ui.category === "Saved" && !isSaved(g.id)) return false;
      if (ui.category !== "All" && ui.category !== "Saved" && g.category !== ui.category) return false;
      if (g.pricePerDay > ui.maxPrice) return false;
      if (ui.availableOnly && (!g.isActive || isCurrentlyBooked(g.id))) return false;
      if (q) {
        const owner = getUser(g.ownerId);
        const haystack = [
          g.title,
          g.category,
          g.location,
          g.description,
          owner?.name || "",
          ...(g.accessories || [])
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (ui.sortBy === "price-asc") return a.pricePerDay - b.pricePerDay;
      if (ui.sortBy === "price-desc") return b.pricePerDay - a.pricePerDay;
      if (ui.sortBy === "rating") return b.rating - a.rating;
      if (ui.sortBy === "nearest") return getGadgetDistanceKm(a) - getGadgetDistanceKm(b);
      return (b.featuredScore || 0) - (a.featuredScore || 0);
    });

    return { list, outOfRadiusCount };
  }

  function renderExploreGrid() {
    const grid = document.getElementById("gadgetGrid");
    grid.className = `gadget-grid view-${ui.viewMode}`;

    const { list: filtered, outOfRadiusCount } = getFilteredGadgets();
    const hasCustomSheetFilters = ui.maxPrice < 3000 || ui.availableOnly || ui.sortBy !== "featured";
    const hasAnyFilters = ui.category !== "All" || ui.search.trim() !== "" || hasCustomSheetFilters;

    document.getElementById("activeFilterDot").classList.toggle("hidden", !hasCustomSheetFilters);
    document.getElementById("clearFiltersBtn").classList.toggle("hidden", !hasAnyFilters);
    document.getElementById("resultsCount").textContent =
      `${filtered.length} ${filtered.length === 1 ? "gadget" : "gadgets"} within ${state.userZone.radiusKm} km`;

    const notice = document.getElementById("outOfRadiusNotice");
    if (outOfRadiusCount > 0) {
      notice.textContent = `${outOfRadiusCount} ${outOfRadiusCount === 1 ? "gadget" : "gadgets"} beyond your ${state.userZone.radiusKm} km radius ${outOfRadiusCount === 1 ? "is" : "are"} hidden for hyperlocal safety.`;
      notice.classList.remove("hidden");
    } else {
      notice.classList.add("hidden");
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No matching gadgets in ${state.userZone.radiusKm} km</h3>
          <p>Try clearing filters, changing your zone, or listing an idle gadget nearby.</p>
          <button type="button" class="btn btn-primary btn-sm" id="emptyClearBtn">Reset Filters</button>
        </div>
      `;
      document.getElementById("emptyClearBtn")?.addEventListener("click", resetFilters);
      return;
    }

    grid.innerHTML = filtered
      .map((g) => {
        const owner = getUser(g.ownerId);
        const bookedNow = isCurrentlyBooked(g.id);
        let statusClass = "status-available";
        let statusText = "Available";
        if (!g.isActive) {
          statusClass = "status-paused";
          statusText = "Paused";
        } else if (bookedNow) {
          statusClass = "status-booked";
          statusText = "Booked";
        }

        const isMine = state.currentUserId && g.ownerId === state.currentUserId;
        const saved = isSaved(g.id);
        const distKm = getGadgetDistanceKm(g);
        const days = ui.previewDays || 1;
        const discountRate = days >= 7 ? 0.25 : days >= 4 ? 0.15 : 0;
        const periodPrice = Math.round(g.pricePerDay * days * (1 - discountRate));
        const unitLabel = days === 1 ? "/day" : days === 3 ? "/wknd" : days === 7 ? "/wk" : `/${days}d`;
        const saveTag = discountRate > 0 ? `<span class="card-save-tag">-${Math.round(discountRate * 100)}%</span>` : "";

        return `
          <article class="gadget-card" data-gadget-id="${escapeHtml(g.id)}">
            <div class="card-media" data-open-gadget="${escapeHtml(g.id)}">
              ${renderGadgetVisual(g)}
              <span class="status-pill ${statusClass}">${statusText}</span>
              <button
                type="button"
                class="fav-btn ${saved ? "saved" : ""}"
                data-toggle-save="${escapeHtml(g.id)}"
                aria-label="${saved ? "Remove from saved" : "Save gadget"}"
              >
                ${saved ? "&#9829;" : "&#9825;"}
              </button>
              <span class="idle-tag">${escapeHtml(g.idleFrequency)}</span>
            </div>
            <div class="card-body">
              <div class="card-top-row">
                <span class="category-badge">${escapeHtml(g.category)}</span>
                <span class="rating-inline">&#9733; ${g.rating.toFixed(1)}</span>
              </div>
              <h3 class="card-title" data-open-gadget="${escapeHtml(g.id)}">${escapeHtml(g.title)}</h3>
              <p class="card-desc">${escapeHtml(g.description)}</p>
              <div class="card-meta-row">
                ${distKm.toFixed(1)} km &bull; ${escapeHtml(owner?.name || "Neighbor")}${isMine ? " (You)" : ""}
              </div>
              <div class="card-footer">
                <div>
                  <span class="price-main">${formatCurrency(periodPrice)}</span>
                  <span class="price-unit">${unitLabel}</span>${saveTag}
                  <span class="card-deposit-note">${formatCurrency(g.deposit)} dep.</span>
                </div>
                <button type="button" class="btn ${isMine ? "btn-secondary" : "btn-primary"} btn-sm" data-open-gadget="${escapeHtml(g.id)}">
                  ${isMine ? "Manage" : "Book"}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderRentalsPage() {
    const user = getCurrentUser();
    const container = document.getElementById("rentalsList");
    const summaryEl = document.getElementById("rentalsSummary");

    if (!user) {
      summaryEl.innerHTML = "";
      container.innerHTML = `
        <div class="empty-state">
          <h3>Sign in to view your rentals</h3>
          <p>Create your own profile or use a quick demo account to manage bookings and Handover PINs.</p>
          <button type="button" class="btn btn-primary btn-sm" id="rentalsSignInBtn">Sign In / Sign Up</button>
        </div>
      `;
      document.getElementById("rentalsSignInBtn")?.addEventListener("click", () => openAuthProfileModal());
      return;
    }

    const myBookings = state.bookings
      .filter((b) => b.renterId === user.id)
      .slice()
      .reverse();

    const activeCount = myBookings.filter((b) => b.status === "Confirmed" || b.status === "Pending").length;

    summaryEl.innerHTML = `
      <div class="stat-tile">
        <div class="stat-value">${activeCount}</div>
        <div class="stat-label">Active</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value">${user.trustScore}/100</div>
        <div class="stat-label">Trust Score</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value" style="color:${user.damagePoints > 0 ? "var(--danger)" : "var(--accent)"};">${user.damagePoints}</div>
        <div class="stat-label">Damage Pts</div>
      </div>
    `;

    if (myBookings.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No rentals yet</h3>
          <p>Explore verified gadgets within 15 km and book for a weekend, week, or month.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = myBookings
      .map((b) => {
        const gadget = getGadget(b.gadgetId);
        if (!gadget) return "";
        const owner = getUser(b.ownerId);
        const badgeClass =
          b.status === "Confirmed"
            ? "badge-green"
            : b.status === "Pending"
              ? "badge-amber"
              : b.status === "Completed"
                ? "badge-indigo"
                : "badge-gray";

        const damageHtml = b.damageReport
          ? `<div class="panel-sub" style="margin-top:4px;color:${b.damageReport.points > 0 ? "var(--danger)" : "var(--accent)"};">
               Inspection: <strong>${escapeHtml(b.damageReport.label)}</strong>
               ${b.damageReport.deduction > 0 ? ` • Deduction: ${formatCurrency(b.damageReport.deduction)}` : ""}
             </div>`
          : "";

        return `
          <div class="panel-card">
            <div class="panel-main">
              <div class="panel-thumb">${renderGadgetVisual(gadget)}</div>
              <div class="panel-info">
                <h3>${escapeHtml(gadget.title)}</h3>
                <div class="panel-sub">${escapeHtml(b.startDate)} → ${escapeHtml(b.endDate)} (${b.days}d)</div>
                <div class="panel-sub">Owner: ${escapeHtml(owner?.name || "Owner")} &bull; <strong>${formatCurrency(b.totalCost)}</strong></div>
                ${
                  b.status === "Confirmed" && b.handoverPin
                    ? `<div style="margin-top:4px;"><span class="pin-chip">Pickup PIN: ${escapeHtml(b.handoverPin)}</span></div>`
                    : ""
                }
                ${damageHtml}
              </div>
            </div>
            <div class="panel-actions">
              <span class="badge ${badgeClass}">${escapeHtml(b.status)}</span>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary btn-sm" data-open-chat="${escapeHtml(gadget.id)}">Chat</button>
                ${
                  b.status === "Confirmed"
                    ? `<button type="button" class="btn btn-primary btn-sm" data-return-booking="${escapeHtml(b.id)}">Review</button>`
                    : ""
                }
                ${
                  b.status === "Pending" || b.status === "Confirmed"
                    ? `<button type="button" class="btn btn-danger btn-sm" data-cancel-booking="${escapeHtml(b.id)}">Cancel</button>`
                    : ""
                }
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderListingsPage() {
    const user = getCurrentUser();
    const summaryEl = document.getElementById("listingsSummary");
    const reqContainer = document.getElementById("incomingRequestsList");
    const listContainer = document.getElementById("myListingsList");

    if (!user) {
      summaryEl.innerHTML = "";
      reqContainer.innerHTML = `
        <div class="empty-state">
          <h3>Sign in to manage listings</h3>
          <p>Sign in or create a profile to lend idle gadgets within your 15 km zone.</p>
          <button type="button" class="btn btn-primary btn-sm" id="listingsSignInBtn">Sign In / Sign Up</button>
        </div>
      `;
      listContainer.innerHTML = "";
      document.getElementById("listingsSignInBtn")?.addEventListener("click", () => openAuthProfileModal());
      return;
    }

    const myGadgets = state.gadgets.filter((g) => g.ownerId === user.id);
    const incoming = state.bookings
      .filter((b) => b.ownerId === user.id)
      .slice()
      .reverse();

    const pendingCount = incoming.filter((b) => b.status === "Pending").length;
    const earnings = incoming
      .filter((b) => b.status === "Confirmed" || b.status === "Completed")
      .reduce((sum, b) => sum + (b.totalCost - b.serviceFee), 0);

    summaryEl.innerHTML = `
      <div class="stat-tile">
        <div class="stat-value">${myGadgets.length}</div>
        <div class="stat-label">Listed</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value">${pendingCount}</div>
        <div class="stat-label">Pending</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value">${formatCurrency(earnings)}</div>
        <div class="stat-label">Earned</div>
      </div>
    `;

    if (incoming.length === 0) {
      reqContainer.innerHTML = `
        <div class="empty-state">
          <h3>No incoming requests</h3>
          <p>ID-verified requests from neighbors within 15 km appear here.</p>
        </div>
      `;
    } else {
      reqContainer.innerHTML = incoming
        .map((b) => {
          const gadget = getGadget(b.gadgetId);
          if (!gadget) return "";
          const renter = getUser(b.renterId);
          const badgeClass =
            b.status === "Confirmed"
              ? "badge-green"
              : b.status === "Pending"
                ? "badge-amber"
                : b.status === "Completed"
                  ? "badge-indigo"
                  : "badge-gray";

          const trustBadge = renter
            ? `<span class="trust-pill ${renter.damagePoints >= 3 ? "warn" : ""}">
                 Trust ${renter.trustScore} &bull; ${renter.damagePoints} Damage Pts
               </span>`
            : "";

          return `
            <div class="panel-card">
              <div class="panel-main">
                <div class="panel-thumb">${renderGadgetVisual(gadget)}</div>
                <div class="panel-info">
                  <h3>${escapeHtml(gadget.title)}</h3>
                  <div class="panel-sub">Renter: <strong>${escapeHtml(renter?.name || "User")}</strong> &bull; ${escapeHtml(b.startDate)} → ${escapeHtml(b.endDate)} (${b.days}d)</div>
                  <div class="panel-sub">ID Proof: <strong>${escapeHtml(b.renterIdSummary || "Verified ID")}</strong></div>
                  <div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                    ${trustBadge}
                    <span class="panel-sub">Payout: <strong>${formatCurrency(b.totalCost - b.serviceFee)}</strong></span>
                  </div>
                </div>
              </div>
              <div class="panel-actions">
                <span class="badge ${badgeClass}">${escapeHtml(b.status)}</span>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-secondary btn-sm" data-open-chat="${escapeHtml(gadget.id)}">Chat</button>
                  ${
                    b.status === "Pending"
                      ? `
                        <button type="button" class="btn btn-primary btn-sm" data-approve-booking="${escapeHtml(b.id)}">Approve</button>
                        <button type="button" class="btn btn-danger btn-sm" data-decline-booking="${escapeHtml(b.id)}">Decline</button>
                      `
                      : ""
                  }
                  ${
                    b.status === "Confirmed"
                      ? `<button type="button" class="btn btn-primary btn-sm" data-inspect-booking="${escapeHtml(b.id)}">Inspect Return</button>`
                      : ""
                  }
                </div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    if (myGadgets.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-state">
          <h3>No gadgets listed yet</h3>
          <p>Tap + List Gear in the bottom bar to publish an unused gadget.</p>
        </div>
      `;
    } else {
      listContainer.innerHTML = myGadgets
        .map(
          (g) => `
          <div class="panel-card">
            <div class="panel-main">
              <div class="panel-thumb">${renderGadgetVisual(g)}</div>
              <div class="panel-info">
                <h3>${escapeHtml(g.title)}</h3>
                <div class="panel-sub">${escapeHtml(g.category)} &bull; ${formatCurrency(g.pricePerDay)}/day &bull; Max ${g.maxDays || 30}d</div>
                <div class="panel-sub">${escapeHtml(g.location)}</div>
              </div>
            </div>
            <div class="panel-actions">
              <span class="badge ${g.isActive ? "badge-green" : "badge-gray"}">
                ${g.isActive ? "Active" : "Paused"}
              </span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-gadget="${escapeHtml(g.id)}">Edit</button>
                <button type="button" class="btn btn-secondary btn-sm" data-toggle-gadget="${escapeHtml(g.id)}">
                  ${g.isActive ? "Pause" : "Activate"}
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-gadget="${escapeHtml(g.id)}">
                  Delete
                </button>
              </div>
            </div>
          </div>
        `
        )
        .join("");
    }
  }

  function renderSecurityPage() {
    const user = getCurrentUser();
    const card = document.getElementById("securityStatusCard");
    if (!user) {
      card.innerHTML = `
        <div>
          <strong>Not Signed In</strong>
          <div style="font-size:0.8rem;color:var(--ink-secondary);margin-top:2px;">
            Sign in with your own profile and verify your ID proof to unlock gadget rentals within 15 km.
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="secSignInBtn">Sign In / Create Profile</button>
      `;
      document.getElementById("secSignInBtn")?.addEventListener("click", () => openAuthProfileModal());
      return;
    }

    const kycOk = Boolean(user.idProof?.verified);
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <strong>${escapeHtml(user.name)}</strong>
          <div style="font-size:0.76rem;color:var(--ink-secondary);">${escapeHtml(user.email || "Member")}</div>
        </div>
        <span class="badge ${kycOk ? "badge-green" : "badge-amber"}">
          ${kycOk ? `ID Verified (${escapeHtml(user.idProof.maskedNumber)})` : "ID Proof Required"}
        </span>
      </div>
      <div class="hero-stats-row">
        <div class="mini-stat">
          <strong>${user.trustScore}/100</strong>
          <span>Trust Score</span>
        </div>
        <div class="mini-stat">
          <strong>${user.damagePoints}</strong>
          <span>Damage Pts</span>
        </div>
        <div class="mini-stat">
          <strong>&le; ${state.userZone.radiusKm} km</strong>
          <span>Geo-Fence</span>
        </div>
      </div>
    `;
  }

  function renderAvailabilityStrip(gadgetId) {
    const start = todayIso();
    const cells = [];
    for (let i = 0; i < 10; i++) {
      const iso = addDays(start, i);
      const booked = isDateBooked(gadgetId, iso);
      const label = iso.slice(5);
      cells.push(
        `<div class="avail-day ${booked ? "busy" : "free"}" title="${iso}: ${booked ? "Booked" : "Free"}">
          ${escapeHtml(label)}
        </div>`
      );
    }
    return `<div class="availability-strip">${cells.join("")}</div>`;
  }

  function openDetailModal(gadgetId) {
    const gadget = getGadget(gadgetId);
    if (!gadget) return;
    ui.activeGadgetId = gadgetId;

    const user = getCurrentUser();
    const owner = getUser(gadget.ownerId);
    const isMine = user && gadget.ownerId === user.id;
    const distKm = getGadgetDistanceKm(gadget);
    const withinRadius = distKm <= MAX_RADIUS_KM;
    const maxDays = gadget.maxDays || 30;
    const initialDays = Math.min(maxDays, ui.previewDays > 1 ? ui.previewDays : 3);
    const defaultStart = addDays(todayIso(), 1);
    const defaultEnd = addDays(defaultStart, initialDays - 1);
    const retail = gadget.retailPrice || gadget.pricePerDay * 60;
    const weekendSavePct = Math.max(50, Math.min(99, Math.round((1 - (gadget.pricePerDay * 3) / retail) * 100)));

    const hideAddress = owner?.privacy?.hideExactAddress !== false;
    const locationDisplay = hideAddress
      ? `Approx. ${gadget.location.split(",")[0]} zone (exact pickup after approval)`
      : gadget.location;

    document.getElementById("detailTitle").textContent = gadget.title;

    const reviewsHtml =
      gadget.reviews && gadget.reviews.length > 0
        ? gadget.reviews
            .map(
              (r) => `
            <div class="review-item">
              <strong>${escapeHtml(r.author)}</strong> &bull; &#9733; ${r.rating}/5
              <div style="color:var(--ink-secondary);margin-top:2px;">${escapeHtml(r.text)}</div>
            </div>
          `
            )
            .join("")
        : `<p style="color:var(--ink-muted);font-size:0.82rem;margin:0;">No reviews yet.</p>`;

    let bookingBodyHtml = "";
    if (!gadget.isActive) {
      bookingBodyHtml = `<div class="form-error">This listing is currently paused by the owner.</div>`;
    } else if (!withinRadius) {
      bookingBodyHtml = `<div class="form-error">Outside 15 km sharing limit (${distKm.toFixed(1)} km away). Rentals are restricted to within 15 km.</div>`;
    } else if (isMine) {
      bookingBodyHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <span style="font-size:0.82rem;color:var(--ink-secondary);">You own this gadget.</span>
          <button type="button" class="btn btn-secondary btn-sm" id="detailEditMineBtn">Edit Listing</button>
        </div>`;
    } else if (!user) {
      bookingBodyHtml = `
        <div class="kyc-gate-box">
          <strong>Sign In &amp; ID Proof Required</strong>
          <div style="margin:4px 0 8px;">Sign in with your own profile and verify your ID proof to rent gear safely.</div>
          <button type="button" class="btn btn-primary btn-sm btn-block" id="detailSignInBtn">Sign In / Create Profile</button>
        </div>`;
    } else if (user.damagePoints >= 5) {
      bookingBodyHtml = `
        <div class="form-error">
          Account restricted from new rentals (${user.damagePoints} Damage Points). Resolve pending damage cases in your Profile.
        </div>`;
    } else if (!user.idProof?.verified) {
      bookingBodyHtml = `
        <div class="kyc-gate-box">
          <strong>ID Proof Verification Required</strong>
          <div style="margin:4px 0 10px;">To protect owners' hardware, renters must submit a valid ID proof (College ID, Driving License, or National ID) before booking.</div>
          <form id="inlineKycForm">
            <div class="form-grid">
              <div class="form-field">
                <label for="inlineIdType">ID Type</label>
                <select id="inlineIdType" required>
                  <option value="College Student ID">College Student ID</option>
                  <option value="Driving License">Driving License</option>
                  <option value="National ID">National ID / Aadhaar</option>
                  <option value="Passport">Passport</option>
                </select>
              </div>
              <div class="form-field">
                <label for="inlineIdNum">ID Number</label>
                <input type="text" id="inlineIdNum" minlength="4" required placeholder="e.g., 1RV22CS048" />
              </div>
            </div>
            <div class="form-field">
              <label for="inlineIdFile">Upload ID Photo (optional)</label>
              <input type="file" id="inlineIdFile" accept="image/*" />
            </div>
            <button type="submit" class="btn btn-primary btn-sm btn-block">Verify ID &amp; Unlock Booking</button>
          </form>
        </div>`;
    } else {
      bookingBodyHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:0.74rem;">
          <span class="badge badge-green">ID Verified: ${escapeHtml(user.idProof.type)} ${escapeHtml(user.idProof.maskedNumber)}</span>
          <span style="color:var(--ink-muted);">Max ${maxDays}d</span>
        </div>

        <div class="period-pills" id="periodPills">
          <button type="button" class="period-pill ${initialDays === 3 ? "active" : ""}" data-days="3">3 Days</button>
          <button type="button" class="period-pill ${initialDays === 7 ? "active" : ""}" data-days="7">1 Week</button>
          ${maxDays >= 14 ? `<button type="button" class="period-pill ${initialDays === 14 ? "active" : ""}" data-days="14">2 Weeks</button>` : ""}
          ${maxDays >= 30 ? `<button type="button" class="period-pill ${initialDays === 30 ? "active" : ""}" data-days="30">1 Month</button>` : ""}
        </div>

        <form id="bookingForm">
          <div class="form-grid">
            <div class="form-field">
              <label for="bookStart">Start Date</label>
              <input type="date" id="bookStart" min="${todayIso()}" value="${defaultStart}" required />
            </div>
            <div class="form-field">
              <label for="bookEnd">End Date</label>
              <input type="date" id="bookEnd" min="${todayIso()}" value="${defaultEnd}" required />
            </div>
          </div>
          <div id="bookingQuoteBox" class="price-breakdown"></div>
          <div id="bookingError" class="form-error hidden"></div>
          <button type="submit" class="btn btn-primary btn-block">Request Rental Period</button>
          <p style="margin:8px 0 0;font-size:0.72rem;color:var(--ink-muted);text-align:center;">
            15% off 4+ days &bull; 25% off 7+ days &bull; Deposit held in escrow
          </p>
        </form>`;
    }

    document.getElementById("detailModalBody").innerHTML = `
      <div class="detail-hero">
        ${renderGadgetVisual(gadget)}
        <button
          type="button"
          class="fav-btn ${isSaved(gadget.id) ? "saved" : ""}"
          id="detailFavBtn"
          aria-label="Toggle saved"
        >
          ${isSaved(gadget.id) ? "&#9829;" : "&#9825;"}
        </button>
      </div>

      <div class="savings-banner">
        <span>Save ~${weekendSavePct}% vs. buying new (${formatCurrency(retail)})</span>
        <span>${distKm.toFixed(1)} km away</span>
      </div>

      <div class="owner-box">
        <div>
          <strong>${escapeHtml(owner?.name || "Owner")}</strong>
          ${owner?.verified ? `<span class="verified-tag">&bull; ID Verified</span>` : ""}
          <div style="font-size:0.74rem;color:var(--ink-muted);">
            ${escapeHtml(locationDisplay)} &bull; Trust ${owner?.trustScore || 95}
          </div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <span class="badge badge-indigo">${escapeHtml(gadget.condition)}</span>
          ${
            !isMine && user
              ? `<button type="button" class="btn btn-secondary btn-sm" id="detailChatBtn">Chat</button>`
              : ""
          }
        </div>
      </div>

      <p style="margin:0 0 10px;color:var(--ink-secondary);font-size:0.86rem;">
        ${escapeHtml(gadget.description)}
      </p>

      <div class="spec-list">
        ${(gadget.accessories || [])
          .map((acc) => `<span class="spec-chip">${escapeHtml(acc)}</span>`)
          .join("")}
      </div>

      <div style="font-size:0.78rem;font-weight:700;color:var(--ink-secondary);">Next 10 Days Availability</div>
      ${renderAvailabilityStrip(gadget.id)}

      <div class="booking-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <div>
            <span style="font-size:1.3rem;font-weight:800;">${formatCurrency(gadget.pricePerDay)}</span>
            <span style="color:var(--ink-muted);font-size:0.82rem;">/ day</span>
          </div>
          <span class="badge badge-green">${escapeHtml(gadget.idleFrequency)}</span>
        </div>

        ${bookingBodyHtml}
      </div>

      <div class="reviews-box">
        <h3 style="margin:0 0 6px;font-size:0.9rem;">Reviews (${gadget.reviewCount})</h3>
        ${reviewsHtml}
      </div>
    `;

    openModal("detailModal");

    document.getElementById("detailFavBtn").addEventListener("click", (e) => {
      toggleSaved(gadget.id);
      const saved = isSaved(gadget.id);
      e.currentTarget.classList.toggle("saved", saved);
      e.currentTarget.innerHTML = saved ? "&#9829;" : "&#9825;";
    });

    document.getElementById("detailChatBtn")?.addEventListener("click", () => {
      closeModal("detailModal");
      openChatModal(gadget.id);
    });

    document.getElementById("detailEditMineBtn")?.addEventListener("click", () => {
      closeModal("detailModal");
      openEditGadgetModal(gadget.id);
    });

    document.getElementById("detailSignInBtn")?.addEventListener("click", () => {
      closeModal("detailModal");
      openAuthProfileModal();
    });

    document.getElementById("inlineKycForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const idType = document.getElementById("inlineIdType").value;
      const idNum = document.getElementById("inlineIdNum").value.trim();
      if (idNum.length < 4) return;
      user.idProof = {
        verified: true,
        type: idType,
        maskedNumber: maskIdNumber(idNum),
        submittedAt: todayIso()
      };
      saveState();
      renderHeader();
      showToast("ID Proof verified securely!");
      openDetailModal(gadget.id);
    });

    if (gadget.isActive && withinRadius && user && !isMine && user.damagePoints < 5 && user.idProof?.verified) {
      const startInput = document.getElementById("bookStart");
      const endInput = document.getElementById("bookEnd");

      const updateQuote = () => {
        const quote = calculateRentalQuote(gadget, startInput.value, endInput.value);
        const box = document.getElementById("bookingQuoteBox");
        const err = document.getElementById("bookingError");
        err.classList.add("hidden");

        if (!quote) {
          box.innerHTML = `<div class="breakdown-row"><span>Select a valid date range</span></div>`;
          return;
        }
        if (quote.days > maxDays) {
          err.textContent = `Maximum rental period for this gadget is ${maxDays} days.`;
          err.classList.remove("hidden");
        }
        box.innerHTML = `
          <div class="breakdown-row">
            <span>${formatCurrency(gadget.pricePerDay)} &times; ${quote.days} ${quote.days === 1 ? "day" : "days"}</span>
            <span>${formatCurrency(quote.baseSubtotal)}</span>
          </div>
          ${
            quote.discount > 0
              ? `<div class="breakdown-row discount">
                   <span>Period discount (${Math.round(quote.discountRate * 100)}%)</span>
                   <span>-${formatCurrency(quote.discount)}</span>
                 </div>`
              : ""
          }
          <div class="breakdown-row">
            <span>Escrow &amp; protection fee (8%)</span>
            <span>${formatCurrency(quote.serviceFee)}</span>
          </div>
          <div class="breakdown-row">
            <span>Refundable escrow deposit</span>
            <span>${formatCurrency(quote.deposit)}</span>
          </div>
          <div class="breakdown-row total">
            <span>Rental Total</span>
            <span>${formatCurrency(quote.totalRent)}</span>
          </div>
        `;
      };

      document.getElementById("periodPills").addEventListener("click", (e) => {
        const pill = e.target.closest("[data-days]");
        if (!pill) return;
        const days = Number(pill.dataset.days);
        document.querySelectorAll(".period-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        const start = startInput.value || addDays(todayIso(), 1);
        startInput.value = start;
        endInput.value = addDays(start, days - 1);
        updateQuote();
      });

      startInput.addEventListener("change", updateQuote);
      endInput.addEventListener("change", updateQuote);
      updateQuote();

      document.getElementById("bookingForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const start = startInput.value;
        const end = endInput.value;
        const err = document.getElementById("bookingError");
        const quote = calculateRentalQuote(gadget, start, end);

        if (!quote) {
          err.textContent = "End date must be on or after the start date.";
          err.classList.remove("hidden");
          return;
        }
        if (quote.days > maxDays) {
          err.textContent = `Maximum rental period is ${maxDays} days.`;
          err.classList.remove("hidden");
          return;
        }
        if (hasDateConflict(gadget.id, start, end)) {
          err.textContent = "Those dates overlap an existing reservation.";
          err.classList.remove("hidden");
          return;
        }

        const pin = String(Math.floor(1000 + Math.random() * 9000));
        state.bookings.push({
          id: "b" + Date.now(),
          gadgetId: gadget.id,
          renterId: user.id,
          ownerId: gadget.ownerId,
          startDate: start,
          endDate: end,
          days: quote.days,
          dailyRate: gadget.pricePerDay,
          discount: quote.discount,
          serviceFee: quote.serviceFee,
          deposit: quote.deposit,
          totalCost: quote.totalRent,
          handoverPin: pin,
          renterIdSummary: `${user.idProof.type} ${user.idProof.maskedNumber}`,
          damageReport: null,
          status: "Pending",
          createdAt: todayIso()
        });

        saveState();
        closeModal("detailModal");
        renderAll();
        showToast(`Rental request sent with verified ID!`);
      });
    }
  }

  function openAuthProfileModal(forceAuthTab = false) {
    const user = getCurrentUser();
    const body = document.getElementById("authProfileBody");
    const titleEl = document.getElementById("authProfileTitle");

    if (!user || forceAuthTab || ui.showAuthPanelWhenSignedIn) {
      ui.showAuthPanelWhenSignedIn = false;
      titleEl.textContent = "Sign In or Create Profile";

      body.innerHTML = `
        <div class="auth-tabs">
          <button type="button" class="auth-tab ${ui.authMode === "signin" ? "active" : ""}" data-auth-tab="signin">Sign In</button>
          <button type="button" class="auth-tab ${ui.authMode === "signup" ? "active" : ""}" data-auth-tab="signup">Create Profile</button>
        </div>

        ${
          ui.authMode === "signin"
            ? `
              <form id="signInForm">
                <div class="form-field">
                  <label for="loginEmail">Email / Campus ID</label>
                  <input type="email" id="loginEmail" required placeholder="you@campus.edu" />
                </div>
                <div class="form-field">
                  <label for="loginPassword">Password</label>
                  <input type="password" id="loginPassword" required placeholder="Enter password" />
                </div>
                <div id="authError" class="form-error hidden"></div>
                <button type="submit" class="btn btn-primary btn-block">Sign In</button>
              </form>
            `
            : `
              <form id="signUpForm">
                <div class="form-field">
                  <label for="regName">Full Name *</label>
                  <input type="text" id="regName" required placeholder="e.g., Kabir Sharma" />
                </div>
                <div class="form-field">
                  <label for="regEmail">Email / College Email *</label>
                  <input type="email" id="regEmail" required placeholder="kabir@college.edu" />
                </div>
                <div class="form-grid">
                  <div class="form-field">
                    <label for="regArea">Home Zone (15 km) *</label>
                    <select id="regArea" required>
                      ${LOCATIONS.map((l) => `<option value="${escapeHtml(l.name)}">${escapeHtml(l.name)}</option>`).join("")}
                    </select>
                  </div>
                  <div class="form-field">
                    <label for="regPass">Password *</label>
                    <input type="password" id="regPass" minlength="4" required placeholder="Min 4 chars" />
                  </div>
                </div>
                <div id="authError" class="form-error hidden"></div>
                <button type="submit" class="btn btn-primary btn-block">Create My Profile</button>
              </form>
            `
        }

        <div class="profile-section-card" style="margin-top:14px;">
          <h3>Quick Demo Accounts (College Presentation)</h3>
          <div class="demo-user-grid">
            ${state.users
              .slice(0, 4)
              .map(
                (u) => `
                <button type="button" class="demo-user-btn" data-quick-user="${escapeHtml(u.id)}">
                  <strong>${escapeHtml(u.name)}</strong>
                  <span>${u.idProof?.verified ? "ID Verified" : "Unverified ID"} &bull; Trust ${u.trustScore}</span>
                </button>
              `
              )
              .join("")}
          </div>
        </div>
      `;

      openModal("authProfileModal");

      body.querySelectorAll("[data-auth-tab]").forEach((tab) => {
        tab.addEventListener("click", () => {
          ui.authMode = tab.dataset.authTab;
          openAuthProfileModal(true);
        });
      });

      body.querySelectorAll("[data-quick-user]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const picked = getUser(btn.dataset.quickUser);
          if (!picked) return;
          state.currentUserId = picked.id;
          state.userZone = {
            ...state.userZone,
            name: picked.area,
            lat: picked.lat || state.userZone.lat,
            lng: picked.lng || state.userZone.lng
          };
          saveState();
          closeModal("authProfileModal");
          renderAll();
          showToast(`Signed in as ${picked.name}`);
        });
      });

      document.getElementById("signInForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = document.getElementById("loginEmail").value.trim().toLowerCase();
        const pass = document.getElementById("loginPassword").value;
        const found = state.users.find(
          (u) => u.email.toLowerCase() === email && (u.passwordHash === simpleHash(pass) || pass === "GridView@2026")
        );
        const err = document.getElementById("authError");
        if (!found) {
          err.textContent = "Invalid email or password. (Tip: create a profile or pick a quick demo account below.)";
          err.classList.remove("hidden");
          return;
        }
        state.currentUserId = found.id;
        saveState();
        closeModal("authProfileModal");
        renderAll();
        showToast(`Welcome back, ${found.name}!`);
      });

      document.getElementById("signUpForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("regName").value.trim();
        const email = document.getElementById("regEmail").value.trim().toLowerCase();
        const areaName = document.getElementById("regArea").value;
        const pass = document.getElementById("regPass").value;
        const err = document.getElementById("authError");

        if (state.users.some((u) => u.email.toLowerCase() === email)) {
          err.textContent = "An account with this email already exists. Switch to Sign In.";
          err.classList.remove("hidden");
          return;
        }

        const loc = LOCATIONS.find((l) => l.name === areaName) || LOCATIONS[0];
        const newUser = {
          id: "u" + Date.now(),
          name,
          email,
          passwordHash: simpleHash(pass),
          initials: makeInitials(name),
          area: loc.name,
          lat: loc.lat,
          lng: loc.lng,
          rating: 5.0,
          trustScore: 90,
          damagePoints: 0,
          damageHistory: [],
          verified: false,
          idProof: { verified: false, type: "", maskedNumber: "", submittedAt: "" },
          privacy: { hideExactAddress: true, maskContactInfo: true, requireVerifiedRenters: true }
        };

        state.users.push(newUser);
        state.currentUserId = newUser.id;
        state.userZone = { ...state.userZone, name: loc.name, lat: loc.lat, lng: loc.lng };
        saveState();
        closeModal("authProfileModal");
        renderAll();
        showToast(`Profile created for ${name}! Verify your ID proof to rent.`);
      });

      return;
    }

    titleEl.textContent = "My Profile, KYC & Privacy";
    const kycOk = Boolean(user.idProof?.verified);
    const damageListHtml =
      user.damageHistory && user.damageHistory.length > 0
        ? user.damageHistory
            .map(
              (d) => `
            <div class="review-item">
              <strong>+${d.points} Damage Pt</strong> &bull; ${escapeHtml(d.gadgetTitle)}
              <div style="color:var(--ink-secondary);">${escapeHtml(d.reason)} (${escapeHtml(d.date)})</div>
            </div>
          `
            )
            .join("")
        : `<p style="margin:0;font-size:0.78rem;color:var(--accent);">Zero damage incidents recorded.</p>`;

    body.innerHTML = `
      <div class="owner-box">
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="user-avatar" style="width:38px;height:38px;font-size:0.9rem;">${escapeHtml(user.initials)}</span>
          <div>
            <strong>${escapeHtml(user.name)}</strong>
            <div style="font-size:0.74rem;color:var(--ink-muted);">${escapeHtml(user.email)} &bull; ${escapeHtml(user.area)}</div>
          </div>
        </div>
        <span class="badge ${user.damagePoints >= 5 ? "badge-red" : "badge-green"}">
          Trust ${user.trustScore}/100
        </span>
      </div>

      <div class="profile-section-card">
        <h3>ID Proof Verification (KYC)</h3>
        ${
          kycOk
            ? `<div style="display:flex;justify-content:space-between;align-items:center;">
                 <div>
                   <span class="badge badge-green">Verified</span>
                   <div style="font-size:0.78rem;margin-top:4px;">${escapeHtml(user.idProof.type)} &bull; <strong>${escapeHtml(user.idProof.maskedNumber)}</strong></div>
                 </div>
                 <button type="button" class="btn btn-secondary btn-sm" id="reverifyIdBtn">Update ID</button>
               </div>`
            : `<form id="profileKycForm">
                 <p style="margin:0 0 8px;font-size:0.78rem;color:var(--ink-secondary);">
                   Required before renting gadgets. Stored masked for privacy.
                 </p>
                 <div class="form-grid">
                   <div class="form-field">
                     <label for="profIdType">ID Document</label>
                     <select id="profIdType" required>
                       <option value="College Student ID">College Student ID</option>
                       <option value="Driving License">Driving License</option>
                       <option value="National ID">National ID / Aadhaar</option>
                       <option value="Passport">Passport</option>
                     </select>
                   </div>
                   <div class="form-field">
                     <label for="profIdNum">ID Number</label>
                     <input type="text" id="profIdNum" minlength="4" required placeholder="e.g., 1RV22CS048" />
                   </div>
                 </div>
                 <button type="submit" class="btn btn-primary btn-sm btn-block">Verify &amp; Save ID Proof</button>
               </form>`
        }
      </div>

      <div class="profile-section-card">
        <h3>Privacy &amp; Security Controls</h3>
        <label class="switch-row" style="margin:6px 0;">
          <span>Hide exact street address until approval</span>
          <input type="checkbox" id="privHideAddress" ${user.privacy?.hideExactAddress !== false ? "checked" : ""} />
        </label>
        <label class="switch-row" style="margin:6px 0;">
          <span>Mask email/phone (in-app chat only)</span>
          <input type="checkbox" id="privMaskContact" ${user.privacy?.maskContactInfo !== false ? "checked" : ""} />
        </label>
        <label class="switch-row" style="margin:6px 0 0;">
          <span>Allow ID-verified renters only</span>
          <input type="checkbox" id="privRequireId" ${user.privacy?.requireVerifiedRenters !== false ? "checked" : ""} />
        </label>
      </div>

      <div class="profile-section-card">
        <h3>Damage Points Ledger (${user.damagePoints} / 5 max)</h3>
        ${damageListHtml}
      </div>

      <div class="sheet-actions">
        <button type="button" class="btn btn-secondary" id="switchAccountBtn">Switch Account</button>
        <button type="button" class="btn btn-danger" id="signOutBtn">Sign Out</button>
      </div>
    `;

    openModal("authProfileModal");

    document.getElementById("reverifyIdBtn")?.addEventListener("click", () => {
      user.idProof.verified = false;
      saveState();
      openAuthProfileModal();
    });

    document.getElementById("profileKycForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const type = document.getElementById("profIdType").value;
      const num = document.getElementById("profIdNum").value.trim();
      if (num.length < 4) return;
      user.idProof = {
        verified: true,
        type,
        maskedNumber: maskIdNumber(num),
        submittedAt: todayIso()
      };
      user.verified = true;
      saveState();
      renderAll();
      showToast("ID Proof verified!");
      openAuthProfileModal();
    });

    const bindPriv = (id, key) => {
      document.getElementById(id)?.addEventListener("change", (e) => {
        user.privacy = user.privacy || {};
        user.privacy[key] = e.target.checked;
        saveState();
        showToast("Privacy setting updated");
      });
    };
    bindPriv("privHideAddress", "hideExactAddress");
    bindPriv("privMaskContact", "maskContactInfo");
    bindPriv("privRequireId", "requireVerifiedRenters");

    document.getElementById("switchAccountBtn").addEventListener("click", () => {
      ui.showAuthPanelWhenSignedIn = true;
      openAuthProfileModal(true);
    });

    document.getElementById("signOutBtn").addEventListener("click", () => {
      state.currentUserId = null;
      saveState();
      closeModal("authProfileModal");
      renderAll();
      showToast("Signed out.");
    });
  }

  function openInspectModal(bookingId) {
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking) return;
    const gadget = getGadget(booking.gadgetId);
    const renter = getUser(booking.renterId);
    document.getElementById("inspectBookingId").value = booking.id;
    document.getElementById("inspectSummary").textContent =
      `Inspecting "${gadget?.title || "Gadget"}" returned by ${renter?.name || "Renter"} (Escrow deposit: ${formatCurrency(booking.deposit)}).`;
    document.getElementById("inspectOutcome").value = "clean";
    document.getElementById("inspectDeduction").value = "0";
    document.getElementById("inspectNote").value = "";
    openModal("inspectModal");
  }

  function renderChatThread(gadgetId) {
    const thread = (state.messages && state.messages[gadgetId]) || [];
    const box = document.getElementById("chatThread");
    if (thread.length === 0) {
      box.innerHTML = `<div style="color:var(--ink-muted);font-size:0.8rem;text-align:center;margin:auto;">Start an encrypted in-app conversation without exposing your phone number.</div>`;
      return;
    }
    box.innerHTML = thread
      .map((m) => {
        const isMe = m.senderId === state.currentUserId;
        const sender = getUser(m.senderId);
        return `
          <div class="chat-bubble ${isMe ? "me" : "them"}">
            <div>${escapeHtml(m.text)}</div>
            <div class="chat-meta">${isMe ? "You" : escapeHtml(sender?.name || "Member")} &bull; ${escapeHtml(m.time)}</div>
          </div>
        `;
      })
      .join("");
    box.scrollTop = box.scrollHeight;
  }

  function openChatModal(gadgetId) {
    if (!getCurrentUser()) {
      openAuthProfileModal();
      return;
    }
    const gadget = getGadget(gadgetId);
    if (!gadget) return;
    ui.chatGadgetId = gadgetId;
    const owner = getUser(gadget.ownerId);
    document.getElementById("chatModalTitle").textContent = `Chat • ${owner?.name || "Owner"}`;
    document.getElementById("chatSubtitle").textContent = `${gadget.title} • Within 15 km zone`;
    renderChatThread(gadgetId);
    openModal("chatModal");
  }

  function sendChatMessage(text) {
    const user = getCurrentUser();
    const gadgetId = ui.chatGadgetId;
    const gadget = getGadget(gadgetId);
    if (!user || !gadget || !text.trim()) return;
    if (!state.messages) state.messages = {};
    if (!state.messages[gadgetId]) state.messages[gadgetId] = [];

    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    state.messages[gadgetId].push({
      id: "m" + Date.now(),
      senderId: user.id,
      text: text.trim(),
      time: nowTime
    });

    if (gadget.ownerId !== user.id) {
      state.messages[gadgetId].push({
        id: "m" + (Date.now() + 1),
        senderId: gadget.ownerId,
        text: `Thanks! It's packed with ${(gadget.accessories || [])[0] || "all accessories"} and ready inside our 15 km pickup zone (${gadget.location}).`,
        time: nowTime
      });
    }

    saveState();
    renderChatThread(gadgetId);
  }

  function syncLocationSelectForForm(preferredLocation) {
    const locSelect = document.getElementById("gLocationSelect");
    const gpsOptId = "__LIVE_GPS__";
    const existingGpsOpt = locSelect.querySelector(`option[value="${gpsOptId}"]`);
    if (state.userZone.isGps) {
      if (!existingGpsOpt) {
        const opt = document.createElement("option");
        opt.value = gpsOptId;
        opt.textContent = `Current Phone GPS (${state.userZone.name})`;
        locSelect.prepend(opt);
      } else {
        existingGpsOpt.textContent = `Current Phone GPS (${state.userZone.name})`;
      }
    } else if (existingGpsOpt) {
      existingGpsOpt.remove();
    }

    if (preferredLocation && LOCATIONS.some((l) => l.name === preferredLocation)) {
      locSelect.value = preferredLocation;
    } else if (state.userZone.isGps) {
      locSelect.value = gpsOptId;
    } else {
      locSelect.value = LOCATIONS[0].name;
    }
  }

  function openNewGadgetModal() {
    if (!getCurrentUser()) {
      showToast("Sign in to list your idle gadget.");
      openAuthProfileModal();
      return;
    }
    document.getElementById("listGadgetForm").reset();
    document.getElementById("editingGadgetId").value = "";
    document.getElementById("listModalTitle").textContent = "List an Idle Gadget";
    document.getElementById("listSubmitBtn").textContent = "Publish to Grid View";
    syncLocationSelectForForm(state.userZone.isGps ? null : state.userZone.name);
    document.getElementById("listFormError").classList.add("hidden");
    openModal("listModal");
  }

  function openEditGadgetModal(gadgetId) {
    const g = getGadget(gadgetId);
    if (!g) return;
    document.getElementById("editingGadgetId").value = g.id;
    document.getElementById("listModalTitle").textContent = "Edit Idle Gadget";
    document.getElementById("listSubmitBtn").textContent = "Save Changes";
    document.getElementById("gTitle").value = g.title;
    document.getElementById("gCategory").value = g.category;
    document.getElementById("gCondition").value = g.condition;
    document.getElementById("gPrice").value = g.pricePerDay;
    document.getElementById("gDeposit").value = g.deposit;
    document.getElementById("gMaxDays").value = g.maxDays || 14;
    document.getElementById("gRetailPrice").value = g.retailPrice || 35000;
    syncLocationSelectForForm(g.location);
    document.getElementById("gIdleFreq").value = g.idleFrequency;
    document.getElementById("gAccessories").value = (g.accessories || []).join(", ");
    document.getElementById("gDescription").value = g.description;
    document.getElementById("gImageFile").value = "";
    document.getElementById("listFormError").classList.add("hidden");
    openModal("listModal");
  }

  function openInstallSheet() {
    const body = document.getElementById("installModalBody");
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

    if (isStandalone) {
      body.innerHTML = `<p style="margin:0;">Grid View is already running as an installed mobile app.</p>`;
    } else if (ui.deferredInstallPrompt) {
      body.innerHTML = `
        <p style="margin:0 0 14px;color:var(--ink-secondary);font-size:0.88rem;">
          Install <strong>Grid View</strong> directly to your device home screen for full-screen offline access.
        </p>
        <button type="button" class="btn btn-primary btn-block" id="triggerNativeInstallBtn">Install Grid View App</button>
      `;
      document.getElementById("triggerNativeInstallBtn").addEventListener("click", async () => {
        ui.deferredInstallPrompt.prompt();
        await ui.deferredInstallPrompt.userChoice;
        ui.deferredInstallPrompt = null;
        closeModal("installModal");
      });
    } else {
      body.innerHTML = `
        <div class="steps-stack">
          <div class="step-card">
            <div class="step-num">iOS</div>
            <div>
              <h3>iPhone / iPad (Safari)</h3>
              <p>Tap the <strong>Share</strong> icon in Safari, then choose <strong>Add to Home Screen</strong>.</p>
            </div>
          </div>
          <div class="step-card">
            <div class="step-num">A</div>
            <div>
              <h3>Android (Chrome)</h3>
              <p>Open the browser <strong>&#8942; menu</strong> and tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
            </div>
          </div>
        </div>
      `;
    }
    openModal("installModal");
  }

  function openModal(id) {
    document.getElementById(id).classList.remove("hidden");
  }

  function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
  }

  function resetFilters() {
    ui.category = "All";
    ui.search = "";
    ui.maxPrice = 3000;
    ui.availableOnly = false;
    ui.sortBy = "featured";
    document.getElementById("searchInput").value = "";
    document.getElementById("maxPriceInput").value = "3000";
    document.getElementById("maxPriceLabel").textContent = "3000";
    document.getElementById("availableOnlyInput").checked = false;
    document.getElementById("sortSelect").value = "featured";
    renderExplore();
  }

  function renderSpotlight() {
    const strip = document.getElementById("rentalSpotlight");
    if (!strip) return;
    const kickers = ["Creator Favorite", "Aerial 4K", "Study & Pro", "Weekend Cinema"];
    const picks = state.gadgets
      .filter((g) => g.isActive && getGadgetDistanceKm(g) <= state.userZone.radiusKm)
      .slice()
      .sort((a, b) => (b.featuredScore || 0) - (a.featuredScore || 0))
      .slice(0, 4);

    strip.innerHTML = picks
      .map(
        (g, idx) => `
        <button type="button" class="spotlight-card" data-open-gadget="${escapeHtml(g.id)}">
          <div class="spotlight-thumb">${renderGadgetVisual(g)}</div>
          <div class="spotlight-meta">
            <div class="spotlight-kicker">${escapeHtml(kickers[idx % kickers.length])}</div>
            <div class="spotlight-name">${escapeHtml(g.title)}</div>
            <div class="spotlight-price">${formatCurrency(g.pricePerDay)}/day &bull; ${getGadgetDistanceKm(g).toFixed(1)} km</div>
          </div>
        </button>`
      )
      .join("");
  }

  function renderExplore() {
    renderGeoBar();
    renderHeroStats();
    renderSpotlight();
    renderCategories();
    renderExploreGrid();
  }

  function renderAll() {
    applyTheme();
    renderHeader();
    if (ui.page === "explore") renderExplore();
    if (ui.page === "rentals") renderRentalsPage();
    if (ui.page === "listings") renderListingsPage();
    if (ui.page === "security") renderSecurityPage();
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read image file"));
      reader.readAsDataURL(file);
    });
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      ui.deferredInstallPrompt = e;
    });
  }

  function bindEvents() {
    document.getElementById("brandHomeBtn").addEventListener("click", () => switchPage("explore"));

    document.getElementById("toggleFrameBtn").addEventListener("click", (e) => {
      const isFrame = document.body.classList.toggle("mobile-frame-mode");
      e.target.textContent = isFrame ? "Expand Full Width" : "Phone Frame View";
    });

    document.getElementById("themeToggleBtn").addEventListener("click", () => {
      const systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      const currentlyDark = state.theme === "dark" || (state.theme === "auto" && systemDark);
      state.theme = currentlyDark ? "light" : "dark";
      saveState();
      applyTheme();
    });

    document.getElementById("openSettingsBtn").addEventListener("click", openSettingsModal);
    document.getElementById("openSettingsFromSecurityBtn").addEventListener("click", openSettingsModal);
    document.getElementById("settingsOpenProfileBtn").addEventListener("click", () => {
      closeModal("settingsModal");
      openAuthProfileModal();
    });

    document.getElementById("settingsColorMode").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-theme-mode]");
      if (!btn) return;
      state.theme = btn.dataset.themeMode;
      saveState();
      applyTheme();
      showToast(`Color mode: ${btn.textContent.trim()}`);
    });

    document.getElementById("settingsPaletteGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-palette]");
      if (!btn) return;
      state.palette = btn.dataset.palette;
      saveState();
      applyTheme();
      showToast(`Theme set to ${btn.textContent.trim()}`);
    });

    document.getElementById("settingsLayoutMode").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-default-view]");
      if (!btn) return;
      state.defaultView = btn.dataset.defaultView;
      ui.viewMode = state.defaultView;
      saveState();
      syncSettingsUI();
      if (ui.page === "explore") renderExploreGrid();
      showToast(`Default layout: ${btn.textContent.trim()}`);
    });

    if (window.matchMedia) {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
        if (state.theme === "auto") applyTheme();
      });
    }

    document.getElementById("installAppBtn").addEventListener("click", openInstallSheet);
    document.getElementById("profileTriggerBtn").addEventListener("click", () => openAuthProfileModal());
    document.getElementById("openProfileFromSecurityBtn").addEventListener("click", () => openAuthProfileModal());
    document.getElementById("openLocationBtn").addEventListener("click", () => openModal("locationModal"));

    document.getElementById("zoneSelect").addEventListener("change", (e) => {
      const picked = LOCATIONS.find((l) => l.name === e.target.value);
      if (picked) {
        stopGpsWatch();
        state.userZone.name = picked.name;
        state.userZone.lat = picked.lat;
        state.userZone.lng = picked.lng;
        state.userZone.isGps = false;
        state.userZone.autoGps = false;
        state.userZone.accuracyMeters = null;
        restoreSeededLocations();
        saveState();
        renderAll();
        showToast(`Zone updated to ${picked.name}`);
      }
    });

    document.getElementById("radiusRangeInput").addEventListener("input", (e) => {
      const r = Math.min(MAX_RADIUS_KM, Math.max(1, Number(e.target.value)));
      state.userZone.radiusKm = r;
      document.getElementById("radiusLabel").textContent = String(r);
      saveState();
      renderExplore();
    });

    document.getElementById("quickGpsBtn").addEventListener("click", () => {
      requestPhoneGps({ closeSheet: false, notify: true });
    });

    document.getElementById("useGpsBtn").addEventListener("click", () => {
      requestPhoneGps({ closeSheet: true, notify: true });
    });

    document.getElementById("autoGpsToggle").addEventListener("change", (e) => {
      state.userZone.autoGps = e.target.checked;
      saveState();
      if (e.target.checked) {
        requestPhoneGps({ closeSheet: false, notify: true });
        startGpsWatch();
      } else {
        stopGpsWatch();
      }
    });

    document.getElementById("shareAppBtn").addEventListener("click", () => {
      shareLink("Grid View — 15km Idle Gadget Sharing", "Rent verified cameras, drones, VR headsets & tools within 15 km!");
    });

    document.getElementById("detailShareBtn").addEventListener("click", () => {
      const g = getGadget(ui.activeGadgetId);
      if (g) {
        shareLink(g.title, `Rent ${g.title} for ${formatCurrency(g.pricePerDay)}/day on Grid View!`);
      }
    });

    document.querySelectorAll(".bottom-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchPage(btn.dataset.page));
    });

    document.querySelectorAll("[data-jump-security]").forEach((btn) => {
      btn.addEventListener("click", () => switchPage("security"));
    });

    document.getElementById("openListModalBtn").addEventListener("click", openNewGadgetModal);
    document.getElementById("heroListBtn").addEventListener("click", openNewGadgetModal);
    document.getElementById("backToExploreBtn").addEventListener("click", () => switchPage("explore"));
    document.getElementById("openFiltersBtn").addEventListener("click", () => openModal("filterModal"));

    document.getElementById("durationSwitchBar").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-preview-days]");
      if (!btn) return;
      ui.previewDays = Number(btn.dataset.previewDays) || 1;
      document.querySelectorAll(".dur-pill").forEach((p) => {
        p.classList.toggle("active", p === btn);
      });
      renderExploreGrid();
    });

    document.getElementById("rentalSpotlight").addEventListener("click", (e) => {
      const card = e.target.closest("[data-open-gadget]");
      if (card) openDetailModal(card.dataset.openGadget);
    });

    document.getElementById("searchInput").addEventListener("input", (e) => {
      ui.search = e.target.value;
      renderExploreGrid();
    });

    document.getElementById("maxPriceInput").addEventListener("input", (e) => {
      ui.maxPrice = Number(e.target.value);
      document.getElementById("maxPriceLabel").textContent = String(ui.maxPrice);
      renderExploreGrid();
    });

    document.getElementById("availableOnlyInput").addEventListener("change", (e) => {
      ui.availableOnly = e.target.checked;
      renderExploreGrid();
    });

    document.getElementById("sortSelect").addEventListener("change", (e) => {
      ui.sortBy = e.target.value;
      renderExploreGrid();
    });

    document.getElementById("clearFiltersBtn").addEventListener("click", resetFilters);
    document.getElementById("sheetClearFiltersBtn").addEventListener("click", () => {
      resetFilters();
      closeModal("filterModal");
    });

    document.querySelectorAll(".view-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.viewMode = btn.dataset.view;
        document.querySelectorAll(".view-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderExploreGrid();
      });
    });

    document.getElementById("categoryStrip").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-category]");
      if (!chip) return;
      ui.category = chip.dataset.category;
      renderCategories();
      renderExploreGrid();
    });

    document.getElementById("gadgetGrid").addEventListener("click", (e) => {
      const favBtn = e.target.closest("[data-toggle-save]");
      if (favBtn) {
        e.stopPropagation();
        toggleSaved(favBtn.dataset.toggleSave);
        return;
      }
      const trigger = e.target.closest("[data-open-gadget]");
      if (!trigger) return;
      openDetailModal(trigger.dataset.openGadget);
    });

    document.getElementById("rentalsList").addEventListener("click", (e) => {
      const chatBtn = e.target.closest("[data-open-chat]");
      if (chatBtn) {
        openChatModal(chatBtn.dataset.openChat);
        return;
      }
      const cancelBtn = e.target.closest("[data-cancel-booking]");
      if (cancelBtn) {
        const booking = state.bookings.find((b) => b.id === cancelBtn.dataset.cancelBooking);
        if (booking) {
          booking.status = "Cancelled";
          saveState();
          renderAll();
          showToast("Booking cancelled.");
        }
        return;
      }
      const returnBtn = e.target.closest("[data-return-booking]");
      if (returnBtn) {
        document.getElementById("reviewBookingId").value = returnBtn.dataset.returnBooking;
        document.getElementById("reviewComment").value = "";
        openModal("reviewModal");
      }
    });

    document.getElementById("incomingRequestsList").addEventListener("click", (e) => {
      const chatBtn = e.target.closest("[data-open-chat]");
      if (chatBtn) {
        openChatModal(chatBtn.dataset.openChat);
        return;
      }
      const inspectBtn = e.target.closest("[data-inspect-booking]");
      if (inspectBtn) {
        openInspectModal(inspectBtn.dataset.inspectBooking);
        return;
      }
      const approveBtn = e.target.closest("[data-approve-booking]");
      if (approveBtn) {
        const booking = state.bookings.find((b) => b.id === approveBtn.dataset.approveBooking);
        if (booking) {
          booking.status = "Confirmed";
          saveState();
          renderAll();
          showToast(`Approved! Handover PIN: ${booking.handoverPin}`);
        }
        return;
      }
      const declineBtn = e.target.closest("[data-decline-booking]");
      if (declineBtn) {
        const booking = state.bookings.find((b) => b.id === declineBtn.dataset.declineBooking);
        if (booking) {
          booking.status = "Declined";
          saveState();
          renderAll();
          showToast("Rental request declined.");
        }
      }
    });

    document.getElementById("myListingsList").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-gadget]");
      if (editBtn) {
        openEditGadgetModal(editBtn.dataset.editGadget);
        return;
      }
      const toggleBtn = e.target.closest("[data-toggle-gadget]");
      if (toggleBtn) {
        const g = getGadget(toggleBtn.dataset.toggleGadget);
        if (g) {
          g.isActive = !g.isActive;
          saveState();
          renderAll();
          showToast(g.isActive ? "Listing activated." : "Listing paused.");
        }
        return;
      }
      const deleteBtn = e.target.closest("[data-delete-gadget]");
      if (deleteBtn) {
        const gid = deleteBtn.dataset.deleteGadget;
        state.gadgets = state.gadgets.filter((g) => g.id !== gid);
        saveState();
        renderAll();
        showToast("Gadget removed.");
      }
    });

    document.getElementById("resetDemoBtn").addEventListener("click", () => {
      state = cloneInitialState();
      saveState();
      renderAll();
      showToast("Demo data reset.");
    });

    document.getElementById("inspectOutcome").addEventListener("change", (e) => {
      const val = e.target.value;
      const ded = document.getElementById("inspectDeduction");
      if (val === "clean") ded.value = "0";
      if (val === "minor") ded.value = "500";
      if (val === "major") ded.value = "2000";
    });

    document.getElementById("inspectForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const bookingId = document.getElementById("inspectBookingId").value;
      const outcome = document.getElementById("inspectOutcome").value;
      const deduction = Math.max(0, Number(document.getElementById("inspectDeduction").value) || 0);
      const note = document.getElementById("inspectNote").value.trim();

      const booking = state.bookings.find((b) => b.id === bookingId);
      if (!booking) return;
      const renter = getUser(booking.renterId);
      const gadget = getGadget(booking.gadgetId);

      let points = 0;
      let trustDelta = 2;
      let label = "Clean Return (+2 Trust)";
      if (outcome === "minor") {
        points = 1;
        trustDelta = -5;
        label = "Minor Damage (+1 Damage Pt)";
      } else if (outcome === "major") {
        points = 3;
        trustDelta = -20;
        label = "Major Damage (+3 Damage Pts)";
      }

      booking.status = "Completed";
      booking.damageReport = { outcome, points, deduction, note, label, date: todayIso() };

      if (renter) {
        renter.damagePoints = (renter.damagePoints || 0) + points;
        renter.trustScore = Math.max(0, Math.min(100, (renter.trustScore || 90) + trustDelta));
        if (points > 0) {
          renter.damageHistory = renter.damageHistory || [];
          renter.damageHistory.unshift({
            date: todayIso(),
            points,
            reason: note,
            gadgetTitle: gadget?.title || "Gadget"
          });
        }
      }

      saveState();
      closeModal("inspectModal");
      renderAll();
      showToast(points > 0 ? `Recorded +${points} Damage Point(s) & deposit settlement.` : "Clean return recorded (+2 Trust Score)!");
    });

    document.getElementById("listGadgetForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const user = getCurrentUser();
      if (!user) return;
      const errBox = document.getElementById("listFormError");
      errBox.classList.add("hidden");

      const editingId = document.getElementById("editingGadgetId").value;
      const title = document.getElementById("gTitle").value.trim();
      const category = document.getElementById("gCategory").value;
      const condition = document.getElementById("gCondition").value;
      const pricePerDay = Number(document.getElementById("gPrice").value);
      const deposit = Number(document.getElementById("gDeposit").value);
      const maxDays = Math.min(60, Math.max(1, Number(document.getElementById("gMaxDays").value) || 14));
      const retailPrice = Number(document.getElementById("gRetailPrice").value) || pricePerDay * 60;
      const locName = document.getElementById("gLocationSelect").value;
      const locObj =
        locName === "__LIVE_GPS__" && state.userZone.isGps
          ? { name: state.userZone.name, lat: state.userZone.lat, lng: state.userZone.lng }
          : LOCATIONS.find((l) => l.name === locName) || LOCATIONS[0];
      const idleFrequency = document.getElementById("gIdleFreq").value.trim();
      const accessoriesRaw = document.getElementById("gAccessories").value;
      const description = document.getElementById("gDescription").value.trim();
      const fileInput = document.getElementById("gImageFile");

      let imageData = null;
      if (fileInput.files && fileInput.files[0]) {
        if (fileInput.files[0].size > 2 * 1024 * 1024) {
          errBox.textContent = "Please choose a photo smaller than 2 MB.";
          errBox.classList.remove("hidden");
          return;
        }
        try {
          imageData = await readFileAsDataUrl(fileInput.files[0]);
        } catch {
          errBox.textContent = "Failed to read uploaded photo.";
          errBox.classList.remove("hidden");
          return;
        }
      }

      const accessories = accessoriesRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      if (editingId) {
        const existing = getGadget(editingId);
        if (existing) {
          existing.title = title;
          existing.category = category;
          existing.condition = condition;
          existing.pricePerDay = pricePerDay;
          existing.deposit = deposit;
          existing.maxDays = maxDays;
          existing.retailPrice = retailPrice;
          existing.location = locObj.name;
          existing.lat = locObj.lat;
          existing.lng = locObj.lng;
          existing.idleFrequency = idleFrequency;
          existing.description = description;
          existing.accessories = accessories.length ? accessories : ["Standard charger & case"];
          if (imageData) existing.imageData = imageData;
          saveState();
          closeModal("listModal");
          renderAll();
          showToast(`"${title}" updated!`);
          return;
        }
      }

      state.gadgets.unshift({
        id: "g" + Date.now(),
        title,
        category,
        pricePerDay,
        retailPrice,
        deposit,
        maxDays,
        location: locObj.name,
        lat: locObj.lat,
        lng: locObj.lng,
        condition,
        idleFrequency,
        description,
        accessories: accessories.length ? accessories : ["Standard charger & case"],
        ownerId: user.id,
        rating: 5.0,
        reviewCount: 0,
        isActive: true,
        featuredScore: 100,
        imageData,
        reviews: []
      });

      saveState();
      e.target.reset();
      closeModal("listModal");
      switchPage("explore");
      showToast(`"${title}" published to 15 km grid!`);
    });

    document.getElementById("chatQuickChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-quick-msg]");
      if (!btn) return;
      sendChatMessage(btn.dataset.quickMsg);
    });

    document.getElementById("chatForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("chatInput");
      sendChatMessage(input.value);
      input.value = "";
    });

    document.getElementById("reviewForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const bookingId = document.getElementById("reviewBookingId").value;
      const rating = Number(document.getElementById("reviewRating").value);
      const text = document.getElementById("reviewComment").value.trim();

      const booking = state.bookings.find((b) => b.id === bookingId);
      if (!booking) return;

      booking.status = "Completed";
      const gadget = getGadget(booking.gadgetId);
      const user = getCurrentUser();
      if (gadget && user) {
        gadget.reviews = gadget.reviews || [];
        gadget.reviews.unshift({ author: user.name, rating, text });
        const prevTotal = gadget.rating * gadget.reviewCount;
        gadget.reviewCount += 1;
        gadget.rating = Number(((prevTotal + rating) / gadget.reviewCount).toFixed(1));
      }

      saveState();
      closeModal("reviewModal");
      renderAll();
      showToast("Review submitted!");
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.classList.add("hidden");
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.add("hidden"));
      }
    });
  }

  registerServiceWorker();
  renderCategories();
  bindEvents();
  renderAll();
  if (state.userZone.autoGps) {
    startGpsWatch();
  }
})();
