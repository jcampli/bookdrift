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
  copy(path.join(root, "native-src/ios/App/App/FocusSessionPlugin.swift"), path.join(appDir, "FocusSessionPlugin.swift"));
  copy(path.join(root, "native-src/ios/FocusActivity/FocusActivityAttributes.swift"), path.join(appDir, "FocusActivityAttributes.swift"));
  const plistPath = path.join(appDir, "Info.plist");
  if (existsSync(plistPath)) {
    let plist = readFileSync(plistPath, "utf8");
    if (!plist.includes("NSSupportsLiveActivities")) {
      plist = plist.replace("</dict>", "\t<key>NSSupportsLiveActivities</key>\n\t<true/>\n</dict>");
      writeFileSync(plistPath, plist);
    }
  }
  console.log("wire-native: copied Focus plugin sources. Add the FocusActivity widget extension in Xcode.");
}

function wireAndroid() {
  const javaDir = path.join(root, "android", "app", "src", "main", "java", "app", "bookdrift");
  if (!existsSync(path.join(root, "android"))) {
    console.log("wire-native: android project missing, skip Android");
    return;
  }
  copy(
    path.join(root, "native-src/android/app/src/main/java/app/bookdrift/FocusSessionPlugin.java"),
    path.join(javaDir, "FocusSessionPlugin.java"),
  );
  const mainPath = path.join(javaDir, "MainActivity.java");
  if (existsSync(mainPath)) {
    let main = readFileSync(mainPath, "utf8");
    if (!main.includes("FocusSessionPlugin")) {
      if (!main.includes("import android.os.Bundle;")) {
        main = main.replace("import com.getcapacitor.BridgeActivity;", "import android.os.Bundle;\nimport com.getcapacitor.BridgeActivity;");
      }
      if (!main.includes("onCreate")) {
        main = main.replace(
          "public class MainActivity extends BridgeActivity {",
          `public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FocusSessionPlugin.class);
        super.onCreate(savedInstanceState);
    }`,
        );
      }
      writeFileSync(mainPath, main);
    }
  }
  const manifestPath = path.join(root, "android", "app", "src", "main", "AndroidManifest.xml");
  if (existsSync(manifestPath)) {
    let manifest = readFileSync(manifestPath, "utf8");
    if (!manifest.includes("POST_NOTIFICATIONS")) {
      manifest = manifest.replace("<application", '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <application');
      writeFileSync(manifestPath, manifest);
    }
  }
  console.log("wire-native: copied Android Focus plugin.");
}

wireIos();
wireAndroid();
