"use client";

import { useMemo, useRef, useState } from "react";
import { RoomScene } from "./RoomScene";
import { api, ApiError } from "./api";
import { LIGHTING, SHELVES, WINDOWS } from "@/lib/rooms";
import type { RoomView } from "@/lib/shelves";

const VIBES = [
  { id: "midnight", name: "Midnight Library", lighting: "night", shelfStyle: "walnut", windowView: "starry-meadow", fairyLights: true, wall: "ink" },
  { id: "nook", name: "Cozy Reading Nook", lighting: "golden", shelfStyle: "oak", windowView: "rainy-twilight", fairyLights: true, wall: "plaster" },
  { id: "vault", name: "Fantasy Vault", lighting: "night", shelfStyle: "espresso", windowView: "starry-meadow", fairyLights: true, wall: "ink" },
  { id: "study", name: "Sunlit Study", lighting: "day", shelfStyle: "birch", windowView: "morning-garden", fairyLights: false, wall: "linen" },
] as const;

const FREE_WINDOWS = WINDOWS.filter((item) => !("pack" in item && item.pack) && item.id !== "none");

function previewRoom(input: {
  name: string;
  wall: string;
  windowView: string;
  lighting: string;
  shelfStyle: string;
  fairyLights: boolean;
}): RoomView {
  return {
    id: "onboardpreview",
    name: input.name,
    templateId: "sunlit-loft",
    wall: input.wall,
    windowView: input.windowView,
    lighting: input.lighting,
    shelfStyle: input.shelfStyle,
    shelfShape: "classic",
    rug: "wool",
    lamp: "brass",
    plants: "monstera",
    art: "library",
    gallery: [{ id: "art", art: "library" }],
    fairyLights: input.fairyLights,
    trinkets: ["stack", "mug", "candle", "bookends"],
    decorLayout: {},
    ereaderCase: "black",
    ereaderStickers: [],
    shelves: [
      { id: "ledge", name: "Display ledge", kind: "ledge", slotCount: 4, sortOrder: 0 },
      { id: "row0", name: "Upper row", kind: "row", slotCount: 8, sortOrder: 1 },
      { id: "row1", name: "Lower row", kind: "row", slotCount: 8, sortOrder: 2 },
    ],
  };
}

export function FirstRoomOnboarding({
  displayName,
  onDone,
}: {
  displayName: string;
  onDone: () => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState(displayName);
  const [roomName, setRoomName] = useState("Midnight Library");
  const [vibe, setVibe] = useState<(typeof VIBES)[number]["id"]>("midnight");
  const [shelfStyle, setShelfStyle] = useState("walnut");
  const [lighting, setLighting] = useState("night");
  const [windowView, setWindowView] = useState("starry-meadow");
  const [fairyLights, setFairyLights] = useState(true);
  const [wall, setWall] = useState("ink");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);

  const room = useMemo(
    () => previewRoom({ name: roomName, wall, windowView, lighting, shelfStyle, fairyLights }),
    [roomName, wall, windowView, lighting, shelfStyle, fairyLights],
  );

  function applyVibe(id: (typeof VIBES)[number]["id"]) {
    const next = VIBES.find((item) => item.id === id);
    if (!next) return;
    setVibe(id);
    setRoomName(next.name);
    setLighting(next.lighting);
    setShelfStyle(next.shelfStyle);
    setWindowView(next.windowView);
    setFairyLights(next.fairyLights);
    setWall(next.wall);
  }

  async function enterRoom() {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      await api("/api/onboarding", {
        method: "POST",
        body: JSON.stringify({
          displayName: name,
          roomName,
          shelfStyle,
          lighting,
          windowView,
          fairyLights,
        }),
      });
      onDone();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not save your first room.";
      if (err instanceof ApiError && (err.status === 409 || message.includes("already set up"))) {
        onDone();
        return;
      }
      setError(message);
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="onboard-shell">
      <div className="onboard-card onboard-rise">
        <p className="welcome-kicker">First room</p>
        {step === 1 ? (
          <>
            <h1 className="serif">Name yourself and your first room.</h1>
            <p className="muted">This is how your shelf will greet you.</p>
            <label className="onboard-label" htmlFor="onboard-name">Display name</label>
            <input id="onboard-name" className="field" value={name} autoComplete="name" onChange={(event) => setName(event.target.value)} />
            <label className="onboard-label" htmlFor="onboard-room">First room name</label>
            <input id="onboard-room" className="field" value={roomName} onChange={(event) => setRoomName(event.target.value)} />
            <div className="chip-row onboard-pills">
              {VIBES.map((item) => (
                <button key={item.id} className={`chip ${vibe === item.id ? "on" : ""}`} onClick={() => applyVibe(item.id)}>{item.name}</button>
              ))}
            </div>
            <button
              className="btn"
              style={{ width: "100%", marginTop: 16 }}
              onClick={() => {
                if (!name.trim() || !roomName.trim()) {
                  setError("Add your name and a name for your first room.");
                  return;
                }
                setError("");
                setStep(2);
              }}
            >
              Continue
            </button>
          </>
        ) : (
          <>
            <h1 className="serif">Build your first room.</h1>
            <p className="muted">Tap a choice and the preview updates immediately.</p>
            <div className="onboard-preview room-preview">
              <RoomScene room={room} books={[]} interactive={false} zoomable={false} />
            </div>
            <p className="onboard-label">Bookshelf</p>
            <div className="chip-row onboard-pills">
              {SHELVES.map((item) => (
                <button key={item.id} className={`chip ${shelfStyle === item.id ? "on" : ""}`} onClick={() => setShelfStyle(item.id)}>{item.name}</button>
              ))}
            </div>
            <p className="onboard-label">Lighting</p>
            <div className="chip-row onboard-pills">
              {LIGHTING.map((item) => (
                <button key={item.id} className={`chip ${lighting === item.id ? "on" : ""}`} onClick={() => setLighting(item.id)}>{item.name}</button>
              ))}
            </div>
            <p className="onboard-label">Window view</p>
            <div className="chip-row onboard-pills">
              {FREE_WINDOWS.map((item) => (
                <button key={item.id} className={`chip ${windowView === item.id ? "on" : ""}`} onClick={() => setWindowView(item.id)}>{item.name}</button>
              ))}
            </div>
            <p className="onboard-label">Fairy lights</p>
            <div className="chip-row onboard-pills">
              <button className={`chip ${fairyLights ? "on" : ""}`} onClick={() => setFairyLights(true)}>On</button>
              <button className={`chip ${!fairyLights ? "on" : ""}`} onClick={() => setFairyLights(false)}>Off</button>
            </div>
            <div className="onboard-actions">
              <button className="btn secondary" onClick={() => setStep(1)} disabled={saving}>Back</button>
              <button className="btn" onClick={() => void enterRoom()} disabled={saving}>{saving ? "Saving…" : "Enter My Room"}</button>
            </div>
          </>
        )}
        {error && <p className="onboard-error">{error}</p>}
      </div>
    </div>
  );
}
