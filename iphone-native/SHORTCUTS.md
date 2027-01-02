# Siri and Shortcuts

The App Intents live in `iphone-native/App/`. `scripts/wire-native.mjs` copies `BookdriftIntents.swift` and `ShortcutBridgePlugin.swift` into the App target, and `scripts/configure-ios.rb` adds them to the Xcode project. Cloud builds run both scripts, so the shortcuts compile without a manual Xcode step.

## Add the intents

1. Open the iOS App target from pull request #2, or run `npx cap add ios` and `npx cap sync ios`.
2. Add `iphone-native/App/BookdriftIntents.swift` and `iphone-native/App/ShortcutBridgePlugin.swift` to the **App** target only. Do not add them to the widget extension.
3. Confirm the App target has the App Group `group.app.bookdrift`. The intents write the pending action there, and `ShortcutBridgePlugin` reads it when the web app opens.
4. Confirm the `bookdrift` URL scheme is present. The web app also accepts `?shortcut=focus`, `?shortcut=scan`, and `?shortcut=log`.
5. Build to a physical iPhone. In Shortcuts, the phrases are:
   - "Start a reading session in Bookdrift"
   - "Open the scanner in Bookdrift"
   - "Log pages in Bookdrift"
6. Start reading session opens the Focus timer for the current book and uses the existing Live Activity. Open scanner opens the TBR scanner. Log pages asks for a book and a page count, then opens the log sheet.

Keep both files on the App target only. The widget extension does not compile them. The App Group `group.app.bookdrift` is already on the App target.
