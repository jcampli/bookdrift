# Bookdrift iOS cloud build

This is the one-time setup that lets the Bookdrift owner build, sign, and upload the iPhone app from GitHub Actions. A Mac is not required after these steps.

The app name stays **Bookdrift**. The bundle ID stays `app.bookdrift`. The widget extension uses `app.bookdrift.BookdriftWidget`. Both targets share App Group `group.app.bookdrift`.

GitHub Actions runs an unsigned Simulator compile on every pull request and on pushes to `main`. Signed TestFlight uploads run only when you start the **iOS** workflow yourself, or when you push a `v*` tag.

## What the pipeline already does

After you finish the checklist below, you do not open Xcode. CI will:

1. Install npm and Ruby gems.
2. Run `npx cap sync ios`, copy the Swift sources from `iphone-native/`, and run `scripts/configure-ios.rb`.
3. Create the **BookdriftWidget** extension, compile `FocusActivityAttributes.swift` in both targets, attach App Group entitlements, set `NSSupportsLiveActivities`, and register the `bookdrift` URL scheme.
4. Compile without signing on pull requests.
5. On a manual **beta** run: fetch certificates with fastlane match, bump the build number from TestFlight, archive, and upload.

## One-time owner checklist

Do these in order. Keep every secret out of git.

### 1. Enroll in the Apple Developer Program

1. Open [https://developer.apple.com/programs/enroll/](https://developer.apple.com/programs/enroll/).
2. Enroll as an individual or organization. Wait until Apple marks the membership active.
3. Note the **Team ID**: [https://developer.apple.com/account](https://developer.apple.com/account) → Membership details. That 10-character value is `APPLE_TEAM_ID`.

### 2. Create the App Store Connect app record

Apple still requires a human to create the store listing the first time.

1. Open [https://appstoreconnect.apple.com](https://appstoreconnect.apple.com) → Apps → **+**.
2. Platform: iOS. Name: **Bookdrift**. Primary language: English. Bundle ID: `app.bookdrift` (create it here if the dropdown is empty). SKU: `bookdrift`. User access: Full Access.
3. Fill in the privacy policy URL, support URL, and the rest of the listing when you are ready to submit. The cloud build can upload binaries before the listing is complete.

If the bundle ID does not exist yet, the **bootstrap** lane can create `app.bookdrift` and `app.bookdrift.BookdriftWidget`. Creating the App Store Connect app record itself is still a console step.

### 3. Create an App Store Connect API key

1. App Store Connect → Users and Access → Integrations → App Store Connect API.
2. Click **Generate API Key** (or the + button). Name: `Bookdrift GitHub Actions`. Access: **Admin** (needed for certificates, bundle IDs, and TestFlight).
3. Copy the **Issuer ID**. That is `ASC_ISSUER_ID`.
4. Copy the **Key ID**. That is `ASC_KEY_ID`.
5. Download the `.p8` file. Apple lets you download it once. Then run:

```bash
base64 -w 0 AuthKey_XXXXXXXXXX.p8
```

On macOS use `base64 -i AuthKey_XXXXXXXXXX.p8 | tr -d '\n'`. The single-line output is `ASC_KEY_P8_BASE64`.

### 4. Create the private certificates repository

fastlane match stores encrypted certificates and provisioning profiles in a private git repo.

1. On GitHub, create a **private** repository, for example `jcampli/bookdrift-ios-certs`. Leave it empty.
2. `MATCH_GIT_URL` is the HTTPS clone URL, for example `https://github.com/jcampli/bookdrift-ios-certs.git`.
3. Create a GitHub personal access token that can read and write that private repo (classic token with `repo` scope, or a fine-grained token with Contents read/write on the certs repo only).
4. Encode `x-access-token:TOKEN` as base64:

```bash
printf 'x-access-token:YOUR_GITHUB_TOKEN' | base64 -w 0
```

That value is `MATCH_GIT_BASIC_AUTHORIZATION`.
5. Choose a long random passphrase for the encrypted files. That is `MATCH_PASSWORD`. Store it in a password manager. If you lose it, match cannot decrypt the certificates.

### 5. Add GitHub Actions secrets

In the Bookdrift GitHub repo: Settings → Secrets and variables → Actions → New repository secret.

| Secret name | What to paste |
| --- | --- |
| `ASC_KEY_ID` | App Store Connect API Key ID |
| `ASC_ISSUER_ID` | App Store Connect Issuer ID |
| `ASC_KEY_P8_BASE64` | Base64 of the `.p8` file, one line |
| `APPLE_TEAM_ID` | 10-character Apple Team ID |
| `MATCH_PASSWORD` | Passphrase that encrypts the certs repo |
| `MATCH_GIT_URL` | HTTPS URL of the private certs repo |
| `MATCH_GIT_BASIC_AUTHORIZATION` | Base64 of `x-access-token:TOKEN` for the certs repo |

Optional: `APPLE_ID` is not required. Signing uses the API key.

### 6. Create App IDs, the App Group, and certificates

The **bootstrap** lane tries to do this with the API key:

- App ID `app.bookdrift` with App Groups and In-App Purchase
- App ID `app.bookdrift.BookdriftWidget` with App Groups
- App Store distribution certificate and profiles for both IDs, stored in the certs repo

Run it once from GitHub: Actions → **iOS** → Run workflow → lane **bootstrap**.

If Apple rejects App Group association through the API, finish these portal steps and re-run bootstrap:

1. [https://developer.apple.com/account/resources/identifiers/list](https://developer.apple.com/account/resources/identifiers/list)
2. Identifiers → **+** → App Groups → description `Bookdrift` → identifier `group.app.bookdrift`.
3. Open App ID `app.bookdrift` → enable App Groups and In-App Purchase → Configure App Groups → select `group.app.bookdrift`.
4. Open App ID `app.bookdrift.BookdriftWidget` → enable App Groups → select `group.app.bookdrift`.
5. Re-run **bootstrap**.

### 7. Upload a TestFlight build

1. GitHub → Actions → **iOS** → Run workflow → lane **beta**.
2. When the job is green, open App Store Connect → Bookdrift → TestFlight. Processing can take several minutes after the upload.
3. Add internal testers and install the build from the TestFlight app.

Lane **release** uploads the same kind of signed build to App Store Connect and does not submit it for review.

## Day-to-day use

- Open a pull request that touches iOS, native Swift, or Capacitor config. The unsigned compile check must pass.
- When you want testers to get a new binary, run **beta**.
- The Next.js site on Render is what the iOS shell loads. Ship web changes there as usual. Rebuild the iOS app when native code, Capacitor plugins, or `capacitor.config.ts` change.

## Local commands (optional, needs a Mac with Xcode 26+)

```bash
npm ci
bundle install
bash scripts/prepare-ios.sh
bundle exec fastlane ios build
```

`bundle exec fastlane ios beta` needs the same environment variables as the GitHub secrets.
