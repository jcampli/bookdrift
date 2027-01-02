# Siri and Shortcuts

The App Intents live in `iphone-native/App/`. The Xcode project is not on `main` yet. It is on open pull request #2, branch `cursor/ios-cloud-build-76b3`. Do not copy these files into that branch's generated `ios/` tree by hand if the cloud build is about to regenerate the project. Add them to the App target after that project exists.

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

`scripts/wire-native.mjs` on `main` does not copy these two files, so this change does not edit the iOS cloud-build scripts on pull request #2. After that pull request merges, copy both Swift files into the App target, or extend the wire script in a follow-up.
