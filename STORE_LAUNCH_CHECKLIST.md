# Bookdrift store launch checklist

This repo is a Next.js web app. The iOS and Android store builds are Capacitor wrappers around the hosted Bookdrift site. The Next.js and Docker builds do not run Capacitor.

Default hosted URL: `https://bookdrift.onrender.com`

Override it with `CAPACITOR_SERVER_URL` when you need a staging wrapper.

Paid Bookdrift+ subscriptions, Holiday Decor Packs, and Fandom & Fantasy Packs are live in v1. Native apps bill through Apple and Google Play via RevenueCat. The website keeps Preview Mode so the same flows can be tested in a browser. The free plan holds unlimited books. Bookdrift+ adds unlimited rooms, every seasonal decor pack, deeper stats, more For You reasons, and extra Focus themes. Fandom packs stay $2.99 unless the reader already has Bookdrift+.

## 1. Prerequisites

- Node.js 22+
- Xcode 16+ and an Apple Developer account for iOS
- Android Studio and a Google Play Console account for Android
- App Store Connect and Play Console listings for **Bookdrift** (`app.bookdrift`)
- A RevenueCat project linked to both store apps

## 2. Wrap the hosted app

```bash
npm install
export CAPACITOR_SERVER_URL=https://bookdrift.onrender.com
npx cap add ios
npx cap add android
npx cap sync ios
npx cap sync android
```

Useful scripts:

- `npm run cap:sync` — copy the latest Capacitor config and plugins into the native projects
- `npx cap sync ios` — sync the iOS project after installing `@revenuecat/purchases-capacitor`
- `npx cap sync android` — sync the Android project after installing `@revenuecat/purchases-capacitor`
- `npm run cap:ios` — sync and open Xcode
- `npm run cap:android` — sync and open Android Studio

The native projects are generated locally and are gitignored. Re-run `npx cap add` on a fresh machine, then sync again.

In Xcode, enable the **In-App Purchase** capability and set the Swift language version to 5.0 or later.

In Android Studio, set the launcher activity `launchMode` to `standard` or `singleTop` so a Play purchase verification screen does not cancel the purchase.

## 3. Native settings already in `capacitor.config.ts`

- App id: `app.bookdrift`
- App name: Bookdrift
- Warm cream splash and status bar (`#faf7f2`)
- Keyboard resize mode: `body`
- Server URL from `CAPACITOR_SERVER_URL`, defaulting to the Render host

In Xcode, set the iOS deployment target, signing team, and camera / photo library usage strings for barcode and shelf scan.

In Android Studio, set the application id, version code, and camera permission copy.

## 4. Store product IDs

Create these exact product IDs in **App Store Connect** and **Google Play Console**.

Subscriptions and lifetime, entitlement `bookdrift_plus`:

| Product ID | Plan | Fallback price |
| --- | --- | --- |
| `bookdrift_plus_monthly` | Bookdrift+ Monthly | $3.99/mo |
| `bookdrift_plus_annual` | Bookdrift+ Annual | $34.99/yr |
| `bookdrift_plus_lifetime` | Bookdrift+ Lifetime | $89.99 |

Non-consumable Holiday Decor Packs:

| Product ID | Pack | Fallback price |
| --- | --- | --- |
| `bookdrift_pack_winter` | Winter & Christmas Cozy Pack (`winter`) | $1.99 |
| `bookdrift_pack_halloween` | Spooky Halloween Pack (`halloween`) | $1.99 |
| `bookdrift_pack_autumn` | Autumn Harvest Pack (`autumn`) | $1.99 |
| `bookdrift_pack_spring` | Spring Bloom Pack (`spring`) | $1.99 |

Non-consumable Fandom & Fantasy Packs:

| Product ID | Pack | Fallback price |
| --- | --- | --- |
| `bookdrift_pack_iron_wolf` | Iron Wolf (`pack_iron_wolf`) | $2.99 |
| `bookdrift_pack_starlit_court` | Starlit Court (`pack_starlit_court`) | $2.99 |
| `bookdrift_pack_storm_scales` | Storm & Scales (`pack_storm_scales`) | $2.99 |
| `bookdrift_pack_ember_stag` | Ember & Stag (`pack_ember_stag`) | $2.99 |
| `bookdrift_pack_shire_hearth` | Shire & Hearth (`pack_shire_hearth`) | $2.99 |
| `bookdrift_pack_candlelit_academy` | Candlelit Academy (`pack_candlelit_academy`) | $2.99 |
| `bookdrift_pack_sands_moons` | Sands & Twin Moons (`pack_sands_moons`) | $2.99 |
| `bookdrift_pack_crescent_city` | Crescent Metropolis (`pack_crescent_city`) | $2.99 |
| `bookdrift_pack_gilded_masquerade` | Gilded Masquerade (`pack_gilded_masquerade`) | $2.99 |
| `bookdrift_pack_dungeon_loot` | Dungeon Loot & Crown (`pack_dungeon_loot`) | $2.99 |
| `bookdrift_pack_wolf_buck` | Wolf & Buck Keep (`pack_wolf_buck`) | $2.99 |

Pack ownership is stored in `users.decor_packs` on both SQLite and PostgreSQL. No extra migration is required beyond the existing `decor_packs` column.

App Store Connect:

1. Open the Bookdrift app → Subscriptions and create a subscription group named Bookdrift+.
2. Add `bookdrift_plus_monthly` and `bookdrift_plus_annual` to that group, with the prices above.
3. Open In-App Purchases and create `bookdrift_plus_lifetime` plus the four seasonal pack IDs and the eleven fantasy pack IDs as **Non-Consumable**.
4. Submit the products with the app build. Add a sandbox tester under Users and Access.

Google Play Console:

1. Open Monetize → Subscriptions and create `bookdrift_plus_monthly` and `bookdrift_plus_annual`.
2. Open Monetize → In-app products and create `bookdrift_plus_lifetime`, the four seasonal pack IDs, and the eleven fantasy pack IDs as one-time products.
3. Activate each product and add license testers.

The native shell never opens Stripe or any other web checkout. If the RevenueCat public keys are missing from a native build, Bookdrift shows “In-app purchases are being configured for this build” and does not crash.

## 5. RevenueCat setup

1. Create a RevenueCat project named Bookdrift.
2. Add the iOS app (`app.bookdrift`) and the Android app (`app.bookdrift`). Upload the App Store Connect shared secret / in-app purchase key and the Google Play service credentials RevenueCat asks for.
3. Create entitlement `bookdrift_plus`. Attach `bookdrift_plus_monthly`, `bookdrift_plus_annual`, and `bookdrift_plus_lifetime` to it.
4. Create an Offering, usually `default`, with packages for monthly, annual, lifetime, and each decor pack. The app can also purchase by product ID if a package is missing.
5. Copy the public SDK keys:
   - Apple public key → `NEXT_PUBLIC_REVENUECAT_IOS_KEY`
   - Google public key → `NEXT_PUBLIC_REVENUECAT_ANDROID_KEY`
6. Copy the secret API key → `REVENUECAT_SECRET_API_KEY`.
7. Create a webhook:
   - URL: `https://bookdrift.onrender.com/api/webhooks/revenuecat`
   - Authorization header value: `Bearer <REVENUECAT_WEBHOOK_SECRET>`
   - Send `INITIAL_PURCHASE`, `RENEWAL`, `NON_RENEWING_PURCHASE`, `UNCANCELLATION`, `EXPIRATION`, and `CANCELLATION`
8. Add these environment variables on Render, then rebuild the web service so the `NEXT_PUBLIC_` keys are baked into the client bundle:
   - `NEXT_PUBLIC_REVENUECAT_IOS_KEY`
   - `NEXT_PUBLIC_REVENUECAT_ANDROID_KEY`
   - `REVENUECAT_SECRET_API_KEY`
   - `REVENUECAT_WEBHOOK_SECRET`
   - `DATABASE_URL` for the Render PostgreSQL database
9. After the Render deploy is live, run `npx cap sync ios` and `npx cap sync android`, then archive the store builds. The native apps load the hosted site, so the public keys must be present in that Render build.

The signed-in Bookdrift user id is the RevenueCat app user id. After a purchase or restore, the app calls `POST /api/billing/sync`, and RevenueCat calls the webhook when the store confirms the transaction.

## 6. Web Preview Mode

On `https://bookdrift.onrender.com`, leave Stripe unset to keep Preview Mode. Bookdrift+, the Decor Shop, and Restore Purchases stay usable in the browser without a store account. Native iOS and Android builds never use that web checkout.

## 7. Reviewer access

Sign-in includes **Continue as Guest / Demo**. Reviewers can also create a real email + password account. Account deletion lives in **You → Account & Privacy**.

Legal pages:

- `/privacy`
- `/terms`
- `/support`

## 8. Apple App Store Connect

1. Create the app with bundle id `app.bookdrift`.
2. Archive a signed build from Xcode (`Product → Archive`).
3. Upload with Organizer or Transporter.
4. Fill in privacy nutrition labels: account data, reading history, photos/camera, purchases.
5. Provide the privacy policy URL, support URL, and a demo account or Guest / Demo note.
6. Confirm Restore Purchases, account deletion, and report/block are reachable.
7. Submit for review.

## 9. Google Play Console

1. Create the app with package name `app.bookdrift`.
2. Generate a signed Android App Bundle from Android Studio.
3. Complete the Data safety form, content rating, and target audience.
4. Add the privacy policy URL and support email (`support@bookdrift.app`).
5. Upload the AAB to internal testing, then production.
6. Confirm UGC report/block, account deletion, and Play Billing products.

## 10. After release

- Keep the Render web deploy healthy; the store apps load that host.
- Re-run `npx cap sync ios` and `npx cap sync android` after changing `capacitor.config.ts` or native plugins.
- Do not add `npx cap sync` to the Docker or Next.js production build.
