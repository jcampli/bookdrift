"use client";

import { useState } from "react";
import { api } from "./api";

const REASONS = [
  { id: "spam", label: "Spam" },
  { id: "inappropriate", label: "Inappropriate content" },
  { id: "harassment", label: "Harassment" },
  { id: "other", label: "Other" },
] as const;

export function SafetyMenu({
  username,
  userId,
  targetType,
  targetId,
  onBlocked,
  onMessage,
}: {
  username?: string;
  userId?: string;
  targetType: "room" | "profile" | "buddy_note" | "community_photo";
  targetId?: string;
  onBlocked?: () => void;
  onMessage?: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState<(typeof REASONS)[number]["id"]>("spam");
  const [busy, setBusy] = useState(false);

  async function report() {
    setBusy(true);
    try {
      await api("/api/moderation", {
        method: "POST",
        body: JSON.stringify({ action: "report", username, userId, targetType, targetId, reason }),
      });
      setReporting(false);
      setOpen(false);
      onMessage?.("Report sent. Thank you for helping keep Bookdrift kind.");
    } catch (error) {
      onMessage?.(error instanceof Error ? error.message : "Sign in to report this.");
    } finally {
      setBusy(false);
    }
  }

  async function block() {
    if (!username) {
      onMessage?.("This reader cannot be blocked from here.");
      return;
    }
    setBusy(true);
    try {
      await api("/api/moderation", { method: "POST", body: JSON.stringify({ action: "block", username }) });
      setOpen(false);
      onMessage?.("Reader blocked. Their rooms and notes are hidden from you.");
      onBlocked?.();
    } catch (error) {
      onMessage?.(error instanceof Error ? error.message : "Sign in to block this reader.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="safety-menu">
      <button className="icon-btn" aria-label="Report or block" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        ···
      </button>
      {open && (
        <div className="safety-pop card">
          {!reporting ? (
            <>
              <button className="more-row" onClick={() => setReporting(true)}>Report</button>
              <button className="more-row" onClick={block} disabled={busy}>Block User</button>
            </>
          ) : (
            <>
              <strong className="serif">Why are you reporting this?</strong>
              <div className="safety-reasons">
                {REASONS.map((item) => (
                  <button key={item.id} className={`chip ${reason === item.id ? "on" : ""}`} onClick={() => setReason(item.id)}>
                    {item.label}
                  </button>
                ))}
              </div>
              <button className="btn" disabled={busy} onClick={report}>Send report</button>
              <button className="quiet-btn" onClick={() => setReporting(false)}>Cancel</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
