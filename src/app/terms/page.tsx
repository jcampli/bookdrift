import { LegalShell } from "@/components/LegalShell";

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service">
      <p>Last updated: December 22, 2026</p>
      <p>By using Bookdrift you agree to these terms. If you do not agree, do not create an account.</p>
      <h2 className="serif">Your account</h2>
      <p>You are responsible for your login details and for the books, rooms, and notes you add. Guest / Demo access is for trying the app and is not a personal archive.</p>
      <h2 className="serif">User-generated content</h2>
      <p>Public rooms, bios, quotes, and buddy-read notes must not include spam, harassment, hate, sexual content involving minors, or illegal material. You can report or block other readers. We may hide or remove content and accounts that break these rules.</p>
      <h2 className="serif">Subscriptions and packs</h2>
      <p>Bookdrift+ and seasonal decor packs are optional paid features. On the web they may be billed through Stripe. In the iOS app they are billed through Apple. In the Android app they are billed through Google Play. Subscriptions renew until you cancel in the store or billing portal you used. Restore Purchases is available in the app.</p>
      <h2 className="serif">Acceptable use</h2>
      <p>Do not scrape the service, attack other readers, or try to access accounts that are not yours.</p>
      <h2 className="serif">Account deletion</h2>
      <p>You may delete your account at any time from You → Account & Privacy. Deletion is permanent.</p>
      <h2 className="serif">Contact</h2>
      <p><a href="mailto:support@bookdrift.app">support@bookdrift.app</a></p>
    </LegalShell>
  );
}
