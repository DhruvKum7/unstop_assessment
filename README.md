# 🏨 Hotel Room Reservation System (React + Vite)

<div align="center">

```
      ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
      ┃   🏨  HOTEL BOOKING ENGINE 3D   ┃
      ┃   Floors • Rooms • Time Logic    ┃
      ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
            ◢◤◢◤◢◤◢◤◢◤◢◤◢◤
           ◢  Lift/Stairs  |  Rooms ◣
          ◢   Smart Pick   |  Grid  ◣
         ◢◤◢◤◢◤◢◤◢◤◢◤◢◤◢◤◢
```

**A smart room-allocation system that books up to 5 rooms by minimizing “walking time”**
Built for the assessment constraints: **97 rooms, 10 floors, time-based selection, random occupancy, reset & booking UI**.

</div>

---

## ✨ Features

* ✅ **Book 1–5 rooms** in one click
* ✅ **Priority: same-floor booking** whenever possible
* ✅ **Otherwise: minimum travel-time booking** across floors
* ✅ **Travel Time shown** after booking
* ✅ **Visual grid UI** (Free / Occupied / Booked)
* ✅ **Random occupancy generator**
* ✅ **Reset button** (clears all bookings/occupancy)

---

## 🧠 Problem Rules Implemented

### Hotel Layout

* Floors **1–9** → **10 rooms** each
* Floor **10** → **7 rooms**
* Lift/Stairs are on the **left side** (used for movement calculation)

### Travel Time

* Horizontal movement: **1 minute per room**
* Vertical movement: **2 minutes per floor**

---

## 🔥 Approach Used (Algorithm)

### ✅ Strategy: “Same Floor First, Else Min Travel Span”

#### 1) Same-floor Priority

If any floor has at least **k** available rooms:

* choose **k rooms on the same floor**
* with **minimum horizontal span**

  * i.e. minimize `(maxPos - minPos)`

This matches the real-world idea: group guests on the same floor if possible.

#### 2) Otherwise, Minimize Total Travel Time

If same-floor allocation isn’t possible:

* allow rooms across floors
* minimize:

**TotalTime = (maxFloor - minFloor) * 2 + (maxPos - minPos)**

Implementation detail:

* Enumerate floor intervals `[f1..f2]`
* Collect available rooms within the interval
* Sort by room position and use a sliding window of size `k`
* Pick the window that yields the smallest total time

✅ This gives consistent and optimal/near-optimal selection under constraints (97 rooms, k ≤ 5) and stays fast in the browser.

---

## 🧩 System Design (How We Built It)

### Room Model

Each room is stored as:

* `floor`
* `pos`
* `status`: `free | blocked | booked`

### UI Behavior

* `Random` → marks ~35% rooms as **Occupied**
* `Book` → runs selection logic → books those rooms → shows time + room numbers
* `Reset` → restores the full hotel to free state

---

## 🚀 Deploy on Vercel

### ✅ Steps

1. Push to GitHub
2. Go to Vercel → **New Project**
3. Import your repo
4. Set:

   * **Build Command:** `npm run build`
   * **Output Directory:** `dist`
   * **Install Command:** `npm install`
5. Deploy 🎉

---

## 🛠️ Run Locally

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```

Preview build:

```bash
npm run preview
```

---

## 📁 Tech Stack

* **React** (UI)
* **Vite** (fast dev/build tooling)
* **JavaScript** (logic + algorithm)
* **Vercel** (deployment)

---

## 📌 Notes

* This project emphasizes **product-style implementation**: deterministic booking, clear rules, and an interactive UI.
* The algorithm is designed for **correctness + simplicity + maintainability** under the given constraints.

---

<div align="center">

### ⭐ If this helped you, consider starring the repo!

`Built with logic, shipped with intent.`

</div>
