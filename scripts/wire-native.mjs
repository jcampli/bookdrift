import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();

function copy(from, to) {
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(from, to);
}

function insertBeforeRootClose(plist, insertion) {
  const idx = plist.lastIndexOf("</dict>");
  if (idx === -1) {
    throw new Error("wire-native: Info.plist is missing a closing </dict>");
  }
  return `${plist.slice(0, idx)}${insertion}${plist.slice(idx)}`;
}

function ensurePlistKey(plist, key, insertion) {
  if (plist.includes(`<key>${key}</key>`)) return plist;
  return insertBeforeRootClose(plist, insertion);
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
  copy(path.join(root, "iphone-native/App/BookdriftIntents.swift"), path.join(appDir, "BookdriftIntents.swift"));
  copy(path.join(root, "iphone-native/App/ShortcutBridgePlugin.swift"), path.join(appDir, "ShortcutBridgePlugin.swift"));
  copy(path.join(root, "iphone-native/App.entitlements"), path.join(appDir, "App.entitlements"));

  const widgetDir = path.join(root, "ios", "App", "BookdriftWidget");
  mkdirSync(widgetDir, { recursive: true });
  copy(path.join(root, "iphone-native/Widget/BookdriftWidget.swift"), path.join(widgetDir, "BookdriftWidget.swift"));
  copy(path.join(root, "iphone-native/Widget/BookdriftWidgetBundle.swift"), path.join(widgetDir, "BookdriftWidgetBundle.swift"));
  copy(path.join(root, "iphone-native/FocusActivity/FocusLiveActivity.swift"), path.join(widgetDir, "FocusLiveActivity.swift"));
  copy(path.join(root, "iphone-native/FocusActivity/FocusActivityAttributes.swift"), path.join(widgetDir, "FocusActivityAttributes.swift"));
  copy(path.join(root, "iphone-native/Widget.entitlements"), path.join(widgetDir, "BookdriftWidget.entitlements"));
  copy(path.join(root, "iphone-native/BookdriftWidget-Info.plist"), path.join(widgetDir, "Info.plist"));

  const plistPath = path.join(appDir, "Info.plist");
  if (existsSync(plistPath)) {
    let plist = readFileSync(plistPath, "utf8");
    plist = ensurePlistKey(
      plist,
      "NSSupportsLiveActivities",
      "\t<key>NSSupportsLiveActivities</key>\n\t<true/>\n",
    );
    plist = ensurePlistKey(
      plist,
      "CFBundleURLTypes",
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
`,
    );
    plist = ensurePlistKey(
      plist,
      "NSCameraUsageDescription",
      "\t<key>NSCameraUsageDescription</key>\n\t<string>Bookdrift uses the camera to scan ISBN barcodes and photograph shelves.</string>\n",
    );
    plist = ensurePlistKey(
      plist,
      "NSPhotoLibraryUsageDescription",
      "\t<key>NSPhotoLibraryUsageDescription</key>\n\t<string>Bookdrift uses your photo library so you can add a barcode or shelf photo you already took.</string>\n",
    );
    plist = ensurePlistKey(
      plist,
      "ITSAppUsesNonExemptEncryption",
      "\t<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>\n",
    );
    writeFileSync(plistPath, plist);
  }

  const configure = path.join(root, "scripts", "configure-ios.rb");
  if (existsSync(configure)) {
    const ruby = spawnSync("bundle", ["exec", "ruby", configure], { stdio: "inherit" });
    if (ruby.error || ruby.status !== 0) {
      const fallback = spawnSync("ruby", [configure], { stdio: "inherit" });
      if (fallback.error || fallback.status !== 0) {
        console.log("wire-native: copied iPhone sources. Run `bundle exec ruby scripts/configure-ios.rb` to create the widget target.");
        return;
      }
    }
  }

  console.log("wire-native: copied iPhone Focus, widget, Live Activity, Siri shortcuts, entitlements, and URL scheme.");
}

wireIos();
