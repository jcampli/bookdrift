"use client";

import { Component, type ReactNode } from "react";

export class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="app-shell">
        <main className="main" style={{ paddingTop: "calc(48px + env(safe-area-inset-top))" }}>
          <div className="brand">Bookdrift</div>
          <h1 className="serif page-title">The shelf needs a moment</h1>
          <p className="muted">Something went wrong while opening this page. Your books are still saved.</p>
          <button className="btn" onClick={() => window.location.reload()}>Try again</button>
        </main>
      </div>
    );
  }
}
