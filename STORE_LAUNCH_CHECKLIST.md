# Bookdrift store launch checklist

This repo is a Next.js web app. The iOS and Android store builds are Capacitor wrappers around the hosted Bookdrift site. The Next.js and Docker builds do not run Capacitor.

Default hosted URL: `https://bookdrift.onrender.com`

Override it with `CAPACITOR_SERVER_URL` when you need a staging wrapper.

## 1. Prerequisites

- Node.js 22+
- Xcode 16+ and an Apple Developer account for iOS
- Android Studio and a Google Play Console account for Android
- App Store Connect and Play Console listings for **Bookdrift** (`app.bookdrift`)

## 2. Wrap the hosted app

```bash
npm install
export CAPACITOR_SERVER_URL=https://bookdrift.onrender.com
npx cap add ios
npx cap add android
npm run cap:sync
```

Useful scripts:

- `npm run cap:sync` — copy the latest Capacitor config into the native projects
- `npm run cap:ios` — sync and open Xcode
- `npm run cap:android` — sync and open Android Studio

The native projects are generated locally and are gitignored. Re-run `npx cap add` on a fresh machine.

## 3. Native settings already in `capacitor.config.ts`

- App id: `app.bookdrift`
- App name: Bookdrift
- Warm cream splash and status bar (`#faf7f2`)
- Keyboard resize mode: `body`
- Server URL from `CAPACITOR_SERVER_URL`, defaulting to the Render host

In Xcode, set the iOS deployment target, signing team, and camera / photo library usage strings for barcode and shelf scan.

In Android Studio, set the application id, version code, and camera permission copy.

## 4. In-app purchases (Apple 3.1.1)

Create these product IDs in App Store Connect and Play Console:

- `bookdrift_plus_monthly`
- `bookdrift_plus_annual`
- `decor_pack_winter`
- `decor_pack_halloween`
- `decor_pack_autumn`
- `decor_pack_spring`

The native shell must never open Stripe or any other web checkout. Bookdrift already hides web checkout inside iOS and Android and shows Restore Purchases. Link a store billing adapter to `window.BookdriftBilling` (`purchase` and `restore`) before submitting a paid build.

## 5. Reviewer access

Sign-in includes **Continue as Guest / Demo**. Reviewers can also create a real email + password account. Account deletion lives in **You → Account & Privacy**.

Legal pages:

- `/privacy`
- `/terms`
- `/support`

## 6. Apple App Store Connect

1. Create the app with bundle id `app.bookdrift`.
2. Archive a signed build from Xcode (`Product → Archive`).
3. Upload with Organizer or Transporter.
4. Fill in privacy nutrition labels: account data, reading history, photos/camera, purchases.
5. Provide the privacy policy URL, support URL, and a demo account or Guest / Demo note.
6. Confirm Restore Purchases, account deletion, and report/block are reachable.
7. Submit for review.

## 7. Google Play Console

1. Create the app with package name `app.bookdrift`.
2. Generate a signed Android App Bundle from Android Studio.
3. Complete the Data safety form, content rating, and target audience.
4. Add the privacy policy URL and support email (`support@bookdrift.app`).
5. Upload the AAB to internal testing, then production.
6. Confirm UGC report/block, account deletion, and Play Billing products.

## 8. After release

- Keep the Render web deploy healthy; the store apps load that host.
- Re-run `npm run cap:sync` after changing `capacitor.config.ts` or native plugins.
- Do not add `npx cap sync` to the Docker or Next.js production build.
