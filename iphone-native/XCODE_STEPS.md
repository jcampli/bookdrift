# iPhone native steps for James

Cloud builds no longer need these Xcode clicks. GitHub Actions runs `scripts/prepare-ios.sh`, which copies these sources and creates the widget target, App Group entitlements, Live Activities flag, and `bookdrift` URL scheme. Owner setup is in `docs/IOS_CLOUD_BUILD.md`.

The Swift sources live in `iphone-native/`. After `npx cap add ios`, run `npx cap sync ios` so `scripts/wire-native.mjs` copies the app-target files. The steps below are the same work the configure script performs, kept here as a reference.

## Focus Live Activity

1. Open `ios/App/App.xcworkspace` or `ios/App/App.xcodeproj`.
2. Confirm `FocusSessionPlugin.swift`, `FocusActivityAttributes.swift`, and `WidgetBridgePlugin.swift` are in the **App** target.
3. Confirm Info.plist contains `NSSupportsLiveActivities` = YES and the `bookdrift` URL scheme. The wire script adds both.
4. File → New → Target → Widget Extension. Name it `BookdriftWidget`.
5. Replace the generated widget files with `iphone-native/Widget/BookdriftWidget.swift` and `BookdriftWidgetBundle.swift`.
6. Add `iphone-native/FocusActivity/FocusLiveActivity.swift` to that same extension.
7. Add `FocusActivityAttributes.swift` to **both** the App target and the widget extension.
8. Do not also compile `FocusActivityBundle.swift` in that extension. `BookdriftWidgetBundle.swift` is the `@main` entry and already includes the Live Activity.
9. Set the extension deployment target to iOS 16.2 or later.
10. Embed the extension in the App target if Xcode did not do that automatically.

## App Group and signing

1. Signing & Capabilities → App Groups on **both** the App target and the widget extension.
2. Create the group `group.app.bookdrift`.
3. Confirm the entitlements contain `com.apple.security.application-groups` with that group. Templates are `iphone-native/App.entitlements` and `iphone-native/Widget.entitlements`.
4. Select your development team on both targets.
5. Build to a physical iPhone.

## Check the result

1. Start Focus, lock the phone, and confirm the countdown on the Lock Screen and Dynamic Island.
2. Open Now while signed in so the app writes the Currently Reading snapshot.
3. Add the Bookdrift widget in small, medium, and large sizes.
4. Tap the cover and confirm the app opens that book.

The Focus timer and the widget preview at `/widget` work in the browser. The Lock Screen countdown, Dynamic Island, and Home Screen widget appear only after this Xcode build.
