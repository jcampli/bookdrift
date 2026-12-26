"use client";

import { useEffect, useRef, useState } from "react";
import { decodeBarcodeFromPhoto, decodeBarcodeFromVideo } from "@/lib/barcode-decode";

export function IsbnScanner({
  isbn,
  setIsbn,
  onLookup,
  onClose,
  embedded = false,
}: {
  isbn: string;
  setIsbn: (value: string) => void;
  onLookup: (value?: string) => void;
  onClose: () => void;
  embedded?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimer = useRef<number | null>(null);
  const foundRef = useRef(false);
  const [status, setStatus] = useState("Take a photo of the ISBN barcode, start the live camera, or choose a photo you already took.");
  const [preview, setPreview] = useState("");
  const [scanning, setScanning] = useState(false);
  const [live, setLive] = useState(false);
  const [cameraError, setCameraError] = useState("");

  function stopLive() {
    if (scanTimer.current) window.clearInterval(scanTimer.current);
    scanTimer.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setLive(false);
  }

  useEffect(() => () => stopLive(), []);

  async function applyCode(code: string) {
    if (foundRef.current) return;
    foundRef.current = true;
    setIsbn(code);
    setStatus(`Found ${code}`);
    stopLive();
    onLookup(code);
  }

  async function scanPhoto(file: File) {
    foundRef.current = false;
    setScanning(true);
    setCameraError("");
    setStatus("Scanning barcode…");
    const url = URL.createObjectURL(file);
    setPreview(url);
    try {
      const code = await decodeBarcodeFromPhoto(file);
      if (!code) {
        setStatus("No ISBN barcode found in that photo. Try a closer, sharper shot, or type the ISBN.");
        return;
      }
      await applyCode(code);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not read that photo.");
    } finally {
      setScanning(false);
    }
  }

  async function startLive() {
    setCameraError("");
    foundRef.current = false;
    setStatus("Point the camera at the ISBN barcode, or tap Snap & Scan Photo.");
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" } },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      }
      streamRef.current = stream;
      setLive(true);
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;
        await video.play();
      }
      scanTimer.current = window.setInterval(() => {
        const current = videoRef.current;
        if (!current || foundRef.current) return;
        const code = decodeBarcodeFromVideo(current, false);
        if (code) void applyCode(code);
      }, 450);
    } catch {
      stopLive();
      setCameraError("Live camera is unavailable. Take a photo of the barcode or choose one from your library.");
      setStatus("Take a photo of the ISBN barcode, or choose one from your library.");
    }
  }

  function snapAndScan() {
    const video = videoRef.current;
    if (!video) return;
    setScanning(true);
    setStatus("Scanning barcode…");
    window.setTimeout(() => {
      try {
        const code = decodeBarcodeFromVideo(video, true);
        if (!code) {
          setStatus("No ISBN barcode found in that frame. Hold steady and tap Snap & Scan Photo again.");
          return;
        }
        void applyCode(code);
      } finally {
        setScanning(false);
      }
    }, 30);
  }

  const body = (
    <div className="isbn-scan">
      <p className="muted">{status}</p>
      {preview && <img className="isbn-scan-preview" src={preview} alt="Barcode photo preview" />}
      {scanning && <p className="isbn-scan-indicator">Scanning barcode…</p>}
      {cameraError && <p className="muted">{cameraError}</p>}

      <div className="isbn-scan-actions">
        <label className="btn isbn-file-btn">
          Take Photo of Barcode
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void scanPhoto(file);
            }}
          />
        </label>
        {!live ? (
          <button className="btn secondary" type="button" onClick={() => void startLive()}>Start Live Camera</button>
        ) : (
          <button className="btn secondary" type="button" onClick={stopLive}>Stop Live Camera</button>
        )}
        <label className="quiet-btn isbn-file-btn">
          Choose from Photo Library
          <input
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void scanPhoto(file);
            }}
          />
        </label>
      </div>

      <div className={`isbn-live ${live ? "on" : ""}`}>
        <video ref={videoRef} playsInline muted autoPlay />
        {live && (
          <button className="btn isbn-shutter" type="button" onClick={snapAndScan} disabled={scanning}>
            Snap & Scan Photo
          </button>
        )}
      </div>

      <input
        className="field"
        value={isbn}
        onChange={(event) => setIsbn(event.target.value)}
        placeholder="Or type an ISBN"
        inputMode="numeric"
        autoComplete="off"
      />
      <div className="isbn-scan-lookup">
        <button className="btn" type="button" onClick={() => onLookup(isbn)}>Look up ISBN</button>
        <button className="chip" type="button" onClick={() => { stopLive(); onClose(); }}>Cancel scan</button>
      </div>
    </div>
  );

  if (embedded) return body;

  return (
    <>
      <div className="backdrop" onClick={() => { stopLive(); onClose(); }} />
      <div className="sheet">
        <div className="sheet-head">
          <h2 className="serif">Scan ISBN</h2>
          <button className="chip" type="button" onClick={() => { stopLive(); onClose(); }}>Close</button>
        </div>
        {body}
      </div>
    </>
  );
}
