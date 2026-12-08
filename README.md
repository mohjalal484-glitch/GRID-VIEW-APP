# Grid View — Hyperlocal Peer-to-Peer Hardware Sharing Platform

**Grid View** is a mobile-first, installable Progressive Web App (PWA) built for hyperlocal sharing of rarely used consumer electronics (DSLR cameras, drones, VR headsets, iPads, portable projectors, studio audio gear, and power tools) within a **strict 15 km radius**.

---

## Core Platform Systems

### 1. User Profiles & Authentication
- Create a personal profile (**Sign Up**) with name, email/campus ID, home zone, and password, or **Sign In** to an existing account.
- Includes one-tap **Quick Demo Accounts** for live academic/project demonstrations.

### 2. Mandatory ID Proof Verification (KYC Gate)
- Renters must submit a valid ID proof (**College Student ID**, **Driving License**, **National ID**, or **Passport**) before any booking request can be placed.
- **Privacy Protection:** Raw ID numbers are never stored or displayed publicly; only masked identifiers (e.g., `•••• 4821`) and verification status are shown to gadget owners on incoming requests.

### 3. Strict 15 km Hyperlocal Geo-Fencing
- Uses the **Haversine great-circle distance formula** (`js/app.js`) between the user's selected neighborhood or live device GPS coordinates and each gadget's coordinates.
- Listings outside the `<= 15 km` sharing boundary are automatically filtered out and blocked from booking, with a live indicator showing hidden out-of-range hardware.

### 4. Flexible Rental Periods & Availability Calendar
- Renters can choose quick rental periods (**3 Days**, **1 Week**, **2 Weeks**, **1 Month**) or custom start/end dates up to each item's maximum rental limit.
- Automatic multi-day pricing discounts (15% off 4+ days, 25% off 7+ days), 10-day visual availability strip, and conflict prevention against overlapping reservations.

### 5. Damage Points & Trust Score Ledger
- Every account maintains a **Trust Score (0–100)** and **Damage Points** counter.
- Upon return, owners run a structured **Return Inspection**:
  - **Clean Return:** `+2` Trust Score to renter, full deposit released.
  - **Minor Damage:** `+1` Damage Point, `-5` Trust Score, configurable repair deduction from escrow deposit.
  - **Major Damage:** `+3` Damage Points, `-20` Trust Score, repair deduction from escrow deposit.
- Accounts reaching **5 Damage Points** are automatically restricted from new bookings.

### 6. Privacy & Security Controls
- **Address Masking:** Hides exact pickup locations (showing only approximate neighborhood & distance) until a booking is approved.
- **In-App Encrypted-Style Chat:** Coordinates pickup without exposing personal phone numbers or emails.
- **4-Digit Handover PIN & Escrow Deposit:** Confirmed rentals generate a unique pickup verification PIN and lock a refundable security deposit.

---

## Project Architecture

```text
grid-view/
├── index.html            # Mobile app shell, bottom navigation, and security/booking sheets
├── styles.css            # Light/Dark themes, mobile-first Grid View, and bottom sheets
├── manifest.webmanifest  # PWA installation manifest
├── sw.js                 # Service worker for offline app-shell caching
├── icons/
│   ├── icon-192.png
│   └── icon-512.png
├── js/
│   ├── data.js           # Seeded users, coordinates, gadgets, bookings, and SVG artwork
│   └── app.js            # Auth, Haversine 15km geo-fence, KYC, periods, and damage ledger
└── README.md
```

---

## Running & Deploying
- **Local Preview:** Serve over HTTP (e.g., `ruby -run -e httpd -- --port=8090 .`) and open `http://localhost:8090`.
- **Android / iOS Install:** Host on HTTPS (such as Netlify Drop / GitHub Pages), open in mobile Chrome or Safari, and tap **Install** / **Add to Home Screen**.
