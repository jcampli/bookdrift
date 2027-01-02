import Foundation
import Capacitor
import WidgetKit

@objc(WidgetBridgePlugin)
public class WidgetBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WidgetBridgePlugin"
    public let jsName = "WidgetBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "saveSnapshot", returnType: CAPPluginReturnPromise)
    ]

    private let suiteName = "group.app.bookdrift"
    private let snapshotKey = "bookdrift.widget.snapshot"

    @objc func saveSnapshot(_ call: CAPPluginCall) {
        guard let snapshot = call.getString("snapshot") else {
            call.reject("Missing widget snapshot")
            return
        }
        let defaults = UserDefaults(suiteName: suiteName)
        defaults?.set(snapshot, forKey: snapshotKey)
        if let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: suiteName) {
            let covers = call.getArray("covers", JSObject.self) ?? []
            for cover in covers {
                guard let itemId = cover["itemId"] as? String,
                      let base64 = cover["base64"] as? String,
                      let data = Data(base64Encoded: base64) else { continue }
                let file = container.appendingPathComponent("cover-\(itemId).jpg")
                try? data.write(to: file, options: .atomic)
            }
        }
        if #available(iOS 14.0, *) {
            WidgetCenter.shared.reloadAllTimelines()
        }
        call.resolve()
    }
}
