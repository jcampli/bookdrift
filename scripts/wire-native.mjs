import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();

function copy(from, to) {
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(from, to);
}

function wireIos() {
  const appDir = path.join(root, "ios", "App", "App");
  if (!existsSync(appDir)) {
    console.log("wire-native: ios project missing, skip iOS");
    return;
  }
  copy(path.join(root, "iphone-native/App/FocusSessionPlugin.swift"), path.join(appDir, "FocusSessionPlugin.swift"));
  copy(path.join(root, "iphone-native/FocusActivity/FocusActivityAttributes.swift"), path.join(appDir, "FocusActivityAttributes.swift"));
  const widgetBridge = path.join(root, "iphone-native/App/WidgetBridgePlugin.swift");
  if (existsSync(widgetBridge)) copy(widgetBridge, path.join(appDir, "WidgetBridgePlugin.swift"));
  const plistPath = path.join(appDir, "Info.plist");
  if (existsSync(plistPath)) {
    let plist = readFileSync(plistPath, "utf8");
    if (!plist.includes("NSSupportsLiveActivities")) {
      plist = plist.replace("</dict>", "\t<key>NSSupportsLiveActivities</key>\n\t<true/>\n</dict>");
    }
    if (!plist.includes("bookdrift")) {
      plist = plist.replace(
        "</dict>",
        `\t<key>CFBundleURLTypes</key>
\t<array>
\t\t<dict>
\t\t\t<key>CFBundleURLName</key>
\t\t\t<string>app.bookdrift</string>
\t\t\t<key>CFBundleURLSchemes</key>
\t\t\t<array>
\t\t\t\t<string>bookdrift</string>
\t\t\t</array>
\t\t</dict>
\t</array>
</dict>`,
      );
    }
    writeFileSync(plistPath, plist);
  }
  console.log("wire-native: copied iPhone Focus and widget bridge sources. Add the widget extension, app group, and entitlements in Xcode.");
}

wireIos();
