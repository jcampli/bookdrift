# iPhone native steps for James

This Linux environment cannot open Xcode, sign an app, or run a Live Activity. The Swift sources live in `iphone-native/`. After `npx cap add ios`, run `npx cap sync ios` so `scripts/wire-native.mjs` copies the app-target files.

## Focus Live Activity

1. Open `ios/App/App.xcworkspace` or `ios/App/App.xcodeproj`.
2. Confirm `FocusSessionPlugin.swift` and `FocusActivityAttributes.swift` are in the **App** target.
3. Confirm Info.plist contains `NSSupportsLiveActivities` = YES. The wire script adds this.
4. File → New → Target → Widget Extension. Name it `FocusActivity`.
5. Add `iphone-native/FocusActivity/FocusLiveActivity.swift` and `FocusActivityBundle.swift` to the extension.
6. Add `FocusActivityAttributes.swift` to **both** the App target and the FocusActivity extension.
7. Set the extension deployment target to iOS 16.2 or later.
8. Embed the extension in the App target if Xcode did not do that automatically.
9. Build to a physical iPhone. Start Focus, lock the phone, and confirm the countdown on the Lock Screen and Dynamic Island.

The Focus timer itself works in the browser. The Lock Screen and Dynamic Island countdown appear only after this Xcode build.
