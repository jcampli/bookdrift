import { listReleasesForUser } from "./releases";

export type Digest = {
  subject: string;
  html: string;
  text: string;
  configured: boolean;
  provider: "resend" | "smtp" | "preview";
};

export async function buildDigest(userId: string, displayName: string): Promise<Digest> {
  const releases = await listReleasesForUser(userId);
  const watched = releases.filter((release) => release.watched && release.daysUntil >= 0);
  const upcoming = (watched.length ? watched : releases.filter((release) => release.daysUntil >= 0)).slice(0, 8);
  const lines = upcoming.map(
    (release) => `${release.title} — ${release.authors.join(", ")} — ${release.effectiveDate} (${release.daysUntil} days)`,
  );
  const text = [`Hello ${displayName},`, "", "Your Bookdrift release digest:", "", ...(lines.length ? lines : ["No watched releases are coming up."]), "", "Open Bookdrift to move a released book onto a shelf."].join("\n");
  const html = `<div style="font-family:Georgia,serif;background:#f4f0e8;padding:24px;color:#1f1a17">
    <h1 style="font-weight:500">Bookdrift digest</h1>
    <p>Hello ${escapeHtml(displayName)},</p>
    <ul>${upcoming.map((release) => `<li><strong>${escapeHtml(release.title)}</strong> · ${escapeHtml(release.authors.join(", "))} · ${escapeHtml(release.effectiveDate)}</li>`).join("") || "<li>No watched releases are coming up.</li>"}</ul>
  </div>`;
  const provider = process.env.RESEND_API_KEY ? "resend" : process.env.SMTP_URL ? "smtp" : "preview";
  return {
    subject: "Your Bookdrift release digest",
    html,
    text,
    configured: provider !== "preview",
    provider,
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

export async function sendDigest(to: string, digest: Digest): Promise<{ sent: boolean; detail: string }> {
  if (process.env.RESEND_API_KEY) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || "Bookdrift <alerts@localhost>",
        to: [to],
        subject: digest.subject,
        html: digest.html,
        text: digest.text,
      }),
    });
    if (!response.ok) return { sent: false, detail: "Resend rejected the message" };
    return { sent: true, detail: "Sent with Resend" };
  }
  if (process.env.SMTP_URL) {
    return { sent: false, detail: "SMTP_URL is set. Add a mail relay in your host, or use Resend for one-step sending. The digest preview is ready either way." };
  }
  return { sent: false, detail: "No mail provider configured. Preview only." };
}
