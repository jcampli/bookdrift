"use client";

import Link from "next/link";

export type PlacementNotice = {
  message: string;
  placed: boolean;
};

export function PlacementToast({ notice, onClose }: { notice: PlacementNotice; onClose: () => void }) {
  return (
    <div className="toast placement-toast" role="status">
      <span>{notice.message}</span>
      <div className="placement-toast-actions">
        <Link href="/" className="chip" onClick={onClose}>View on Shelf</Link>
        <button className="chip" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
