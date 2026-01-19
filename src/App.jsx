import React, { useMemo, useState } from "react";

/**
 * Hotel:
 * Floors 1-9: 10 rooms each (pos 1..10) -> ids like 101..110, 201..210 ...
 * Floor 10: 7 rooms (pos 1..7) -> ids 1001..1007
 */

const FLOORS = Array.from({ length: 10 }, (_, i) => i + 1);

function roomsOnFloor(floor) {
  return floor === 10 ? 7 : 10;
}

function roomId(floor, pos) {
  return floor === 10 ? 1000 + pos : floor * 100 + pos;
}

function buildInitialMap() {
  // status: "free" | "blocked" | "booked"
  const map = new Map();
  for (const f of FLOORS) {
    const n = roomsOnFloor(f);
    for (let p = 1; p <= n; p++) {
      map.set(roomId(f, p), { floor: f, pos: p, status: "free" });
    }
  }
  return map;
}

function computeBookingTime(selected) {
  if (selected.length === 0) return 0;
  let minF = Infinity,
    maxF = -Infinity,
    minP = Infinity,
    maxP = -Infinity;
  for (const r of selected) {
    minF = Math.min(minF, r.floor);
    maxF = Math.max(maxF, r.floor);
    minP = Math.min(minP, r.pos);
    maxP = Math.max(maxP, r.pos);
  }
  return (maxF - minF) * 2 + (maxP - minP);
}

function pickBestSameFloor(availableByFloor, k) {
  // Returns { chosenRooms, time }
  let best = null;

  for (const [floor, rooms] of availableByFloor.entries()) {
    if (rooms.length < k) continue;
    // sort by pos
    const sorted = [...rooms].sort((a, b) => a.pos - b.pos);
    // sliding window size k
    for (let i = 0; i + k - 1 < sorted.length; i++) {
      const window = sorted.slice(i, i + k);
      const span = window[window.length - 1].pos - window[0].pos;
      const total = span; // vertical = 0
      const key = { total, vertical: 0, span, floor, leftPos: window[0].pos };

      if (
        !best ||
        total < best.key.total ||
        (total === best.key.total && floor < best.key.floor) ||
        (total === best.key.total &&
          floor === best.key.floor &&
          window[0].pos < best.key.leftPos)
      ) {
        best = { window, key };
      }
    }
  }

  if (!best) return null;
  return { chosenRooms: best.window, time: computeBookingTime(best.window) };
}

function pickBestAcrossFloors(allAvailable, k) {
  // Enumerate floor intervals [f1..f2], collect rooms, then slide over sorted-by-pos list.
  // Objective: (f2-f1)*2 + (maxPos-minPos) for k selected.
  let best = null;

  // Pre-bucket by floor for faster interval building
  const bucket = new Map();
  for (const r of allAvailable) {
    if (!bucket.has(r.floor)) bucket.set(r.floor, []);
    bucket.get(r.floor).push(r);
  }
  for (const f of FLOORS) {
    if (!bucket.has(f)) bucket.set(f, []);
  }

  for (let f1 = 1; f1 <= 10; f1++) {
    let intervalRooms = [];
    for (let f2 = f1; f2 <= 10; f2++) {
      intervalRooms = intervalRooms.concat(bucket.get(f2) || []);
      if (intervalRooms.length < k) continue;

      const vertical = (f2 - f1) * 2;
      const sorted = [...intervalRooms].sort((a, b) => {
        if (a.pos !== b.pos) return a.pos - b.pos;
        return a.floor - b.floor;
      });

      for (let i = 0; i + k - 1 < sorted.length; i++) {
        const window = sorted.slice(i, i + k);
        const span = window[window.length - 1].pos - window[0].pos;
        const total = vertical + span;

        const minFloorInWindow = Math.min(...window.map((x) => x.floor));
        const leftPos = window[0].pos;

        const key = {
          total,
          vertical,
          span,
          f1,
          f2,
          minFloorInWindow,
          leftPos,
        };

        const better =
          !best ||
          key.total < best.key.total ||
          (key.total === best.key.total && key.vertical < best.key.vertical) ||
          (key.total === best.key.total &&
            key.vertical === best.key.vertical &&
            key.span < best.key.span) ||
          (key.total === best.key.total &&
            key.vertical === best.key.vertical &&
            key.span === best.key.span &&
            key.minFloorInWindow < best.key.minFloorInWindow) ||
          (key.total === best.key.total &&
            key.vertical === best.key.vertical &&
            key.span === best.key.span &&
            key.minFloorInWindow === best.key.minFloorInWindow &&
            key.leftPos < best.key.leftPos);

        if (better) best = { window, key };
      }
    }
  }

  if (!best) return null;
  return { chosenRooms: best.window, time: computeBookingTime(best.window) };
}

function chooseRoomsToBook(roomMap, k) {
  // Build available rooms
  const allAvailable = [];
  const availableByFloor = new Map();

  for (const r of roomMap.values()) {
    if (r.status !== "free") continue;
    allAvailable.push(r);
    if (!availableByFloor.has(r.floor)) availableByFloor.set(r.floor, []);
    availableByFloor.get(r.floor).push(r);
  }

  // 1) Same-floor priority
  const sameFloorPick = pickBestSameFloor(availableByFloor, k);
  if (sameFloorPick) return sameFloorPick;

  // 2) Across floors
  const crossPick = pickBestAcrossFloors(allAvailable, k);
  return crossPick;
}

export default function App() {
  const [roomMap, setRoomMap] = useState(() => buildInitialMap());
  const [roomsCount, setRoomsCount] = useState("1");
  const [lastBooking, setLastBooking] = useState({ ids: [], time: 0, msg: "" });

  const floorsDesc = useMemo(() => [...FLOORS].sort((a, b) => b - a), []);

  function resetAll() {
    const fresh = buildInitialMap();
    setRoomMap(fresh);
    setLastBooking({ ids: [], time: 0, msg: "Reset done." });
  }

  function randomOccupancy() {
    // Randomly block ~35% rooms, clear previous bookings
    const next = new Map(roomMap);
    for (const [id, r] of next.entries()) {
      const roll = Math.random();
      const blocked = roll < 0.35;
      next.set(id, { ...r, status: blocked ? "blocked" : "free" });
    }
    setRoomMap(next);
    setLastBooking({ ids: [], time: 0, msg: "Random occupancy generated." });
  }

  function bookNow() {
    const k = Number(roomsCount);
    if (!Number.isFinite(k) || k < 1 || k > 5) {
      setLastBooking({ ids: [], time: 0, msg: "Enter rooms between 1 and 5." });
      return;
    }

    const pick = chooseRoomsToBook(roomMap, k);
    if (!pick || pick.chosenRooms.length !== k) {
      setLastBooking({ ids: [], time: 0, msg: "Not enough rooms available." });
      return;
    }

    const ids = pick.chosenRooms.map((r) => roomId(r.floor, r.pos));
    const next = new Map(roomMap);
    for (const id of ids) {
      const r = next.get(id);
      next.set(id, { ...r, status: "booked" });
    }

    setRoomMap(next);
    setLastBooking({
      ids,
      time: pick.time,
      msg: `Booked ${k} room(s).`,
    });
  }

  function cellStyle(status) {
    const base = {
      width: 30,
      height: 30,
      borderRadius: 8,
      border: "1px solid #cfcfcf",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 11,
      userSelect: "none",
      marginRight: 8,
      marginBottom: 8,
    };
    if (status === "blocked") return { ...base, background: "#f1f1f1" };
    if (status === "booked") return { ...base, background: "#d9f7d9" };
    return { ...base, background: "#ffffff" };
  }

  return (
    <div style={{ padding: 18, fontFamily: "system-ui, Arial" }}>
      <h2 style={{ margin: 0 }}>Hotel Room Reservation System</h2>
      <div style={{ color: "#555", marginTop: 6 }}>
        Floors 1–9: 10 rooms each, Floor 10: 7 rooms. Horizontal: 1 min/room,
        Vertical: 2 min/floor.
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
        <input
          value={roomsCount}
          onChange={(e) => setRoomsCount(e.target.value)}
          placeholder="No of Rooms"
          style={{
            padding: "10px 12px",
            borderRadius: 10,
            border: "1px solid #d0d0d0",
            width: 140,
          }}
        />
        <button
          onClick={bookNow}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #d0d0d0",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Book
        </button>
        <button
          onClick={resetAll}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #d0d0d0",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Reset
        </button>
        <button
          onClick={randomOccupancy}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #d0d0d0",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Random
        </button>
      </div>

      <div style={{ marginTop: 12, color: "#333" }}>
        <b>Status:</b> {lastBooking.msg}{" "}
        {lastBooking.ids.length > 0 && (
          <>
            <span style={{ marginLeft: 8 }}>
              <b>Rooms:</b> {lastBooking.ids.join(", ")}
            </span>
            <span style={{ marginLeft: 8 }}>
              <b>Travel Time:</b> {lastBooking.time} min
            </span>
          </>
        )}
      </div>

      <div style={{ marginTop: 14, display: "flex", gap: 16 }}>
        {/* Lift/Stairs block */}
        <div
          style={{
            width: 70,
            border: "2px solid #d8d8d8",
            borderRadius: 14,
            minHeight: 420,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#666",
          }}
        >
          Lift
        </div>

        {/* Rooms grid */}
        <div>
          {floorsDesc.map((floor) => {
            const n = roomsOnFloor(floor);
            const maxCols = 10;
            return (
              <div key={floor} style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 12, color: "#555", marginBottom: 6 }}>
                  Floor {floor}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", width: 10 * 38 }}>
                  {Array.from({ length: maxCols }, (_, i) => i + 1).map((pos) => {
                    if (pos > n) {
                      return (
                        <div
                          key={pos}
                          style={{
                            width: 30,
                            height: 30,
                            marginRight: 8,
                            marginBottom: 8,
                            opacity: 0,
                          }}
                        />
                      );
                    }
                    const id = roomId(floor, pos);
                    const r = roomMap.get(id);
                    return (
                      <div key={id} style={cellStyle(r.status)} title={`Room ${id}`}>
                        {String(id).slice(-2)}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div style={{ marginTop: 8, fontSize: 12, color: "#555" }}>
            Legend: <span style={{ padding: "2px 8px", border: "1px solid #cfcfcf", borderRadius: 8, background: "#fff" }}>Free</span>{" "}
            <span style={{ padding: "2px 8px", border: "1px solid #cfcfcf", borderRadius: 8, background: "#f1f1f1" }}>Occupied</span>{" "}
            <span style={{ padding: "2px 8px", border: "1px solid #cfcfcf", borderRadius: 8, background: "#d9f7d9" }}>Booked</span>
          </div>
        </div>
      </div>
    </div>
  );
}
