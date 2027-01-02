import Foundation
import Capacitor

@objc(ShortcutBridgePlugin)
public class ShortcutBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ShortcutBridgePlugin"
    public let jsName = "ShortcutBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "consume", returnType: CAPPluginReturnPromise)
    ]

    private let suiteName = "group.app.bookdrift"
    private let pendingKey = "bookdrift.pendingShortcut"

    @objc func consume(_ call: CAPPluginCall) {
        let defaults = UserDefaults(suiteName: suiteName)
        guard let raw = defaults?.string(forKey: pendingKey),
              let data = raw.data(using: .utf8),
              let payload = try? JSONSerialization.jsonObject(with: data) as? [String: String] else {
            call.resolve([:])
            return
        }
        defaults?.removeObject(forKey: pendingKey)
        call.resolve(payload)
    }
}
