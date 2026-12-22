import { LegalShell } from "@/components/LegalShell";

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy">
      <p>Last updated: December 22, 2026</p>
      <p>Bookdrift is a reading shelf app. This policy explains what we collect, why we collect it, and how you can delete it.</p>
      <h2 className="serif">Account data</h2>
      <p>When you create an account we store your email, display name, username, password hash, profile details, and session cookies. Guest / Demo access uses a shared demo shelf so you can explore without creating an account.</p>
      <h2 className="serif">Reading logs</h2>
      <p>We store the books you add, reading status, progress, ratings, quotes, notes, playlists, bingo progress, rooms, shelves, and decor so your library stays in sync.</p>
      <h2 className="serif">Camera and photos</h2>
      <p>If you scan a barcode or snap a shelf photo, Bookdrift uses the camera or photo library only to identify books you choose to add. Images are processed to suggest matches and are not sold.</p>
      <h2 className="serif">Social features</h2>
      <p>Public rooms, follows, likes, buddy-read notes, reports, and blocks are stored so Explore can show other readers and hide people you block.</p>
      <h2 className="serif">Purchases</h2>
      <p>On the web, checkout may be handled by Stripe. In the iOS and Android apps, purchases go through Apple or Google. We store whether Bookdrift+ or a decor pack is unlocked on your account.</p>
      <h2 className="serif">Account deletion</h2>
      <p>You can delete your account in the You tab under Account & Privacy. Deletion removes your account, shelves, books, rooms, quotes, notes, follows, buddy reads, and sessions.</p>
      <h2 className="serif">Contact</h2>
      <p>Questions about privacy: <a href="mailto:support@bookdrift.app">support@bookdrift.app</a>.</p>
    </LegalShell>
  );
}
