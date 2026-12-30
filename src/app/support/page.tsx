import { LegalShell } from "@/components/LegalShell";

export default function SupportPage() {
  return (
    <LegalShell title="Support & FAQ">
      <p>Need a hand with your shelf? These answers cover the most common questions.</p>
      <h2 className="serif">Account help</h2>
      <p>Sign in with the email or username and password you used at signup. If you only want to look around, use Continue as Guest / Demo.</p>
      <h2 className="serif">Importing a library</h2>
      <p>Use Import on the TBR or library screen. Goodreads and StoryGraph upload a CSV. Fable uploads a ShelfBridge or Fable Xport CSV. Kobo uploads a CSV or the KoboReader.sqlite file from the e-reader. Kindle uploads My Clippings, a notebook export, or the Amazon library CSV. Imports are not capped by the free plan.</p>
      <h2 className="serif">Free plan</h2>
      <p>The free plan holds as many books as you want. Bookdrift+ adds unlimited rooms, every seasonal decor pack, deeper stats, more For You reasons, and extra Focus themes. Fandom packs stay $2.99 on their own, and Bookdrift+ includes them.</p>
      <h2 className="serif">Restoring purchases</h2>
      <p>In the iOS or Android app, open Bookdrift+ or the You tab and tap Restore Purchases. On the web, sign in with the same account that bought Bookdrift+ or a decor pack.</p>
      <h2 className="serif">Deleting your account</h2>
      <p>Open You, go to Account & Privacy, and choose Delete Account. Type DELETE to confirm. This permanently removes your shelves, books, rooms, quotes, notes, follows, buddy reads, and sessions.</p>
      <h2 className="serif">Reporting or blocking</h2>
      <p>On Explore, a public room, or a buddy-read note, tap ··· to Report or Block User. Manage blocked readers from You → Account & Privacy.</p>
      <h2 className="serif">Contact</h2>
      <p>Email <a href="mailto:support@bookdrift.app">support@bookdrift.app</a> and include the email on your account if you have one.</p>
    </LegalShell>
  );
}
