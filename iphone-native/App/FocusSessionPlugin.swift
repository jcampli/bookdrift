import Foundation
import Capacitor
import ActivityKit

@objc(FocusSessionPlugin)
public class FocusSessionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FocusSessionPlugin"
    public let jsName = "FocusSession"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "end", returnType: CAPPluginReturnPromise)
    ]

    @objc func start(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve(["supported": false])
            return
        }
        guard ActivityAuthorizationInfo().areActivitiesEnabled else {
            call.resolve(["supported": false])
            return
        }
        let state = contentState(from: call)
        let attributes = FocusActivityAttributes(
            title: call.getString("title") ?? "Focus",
            author: call.getString("author") ?? "",
            itemId: call.getString("itemId") ?? ""
        )
        do {
            endExisting()
            let content = ActivityContent(state: state, staleDate: state.endsAt.addingTimeInterval(60))
            _ = try Activity.request(attributes: attributes, content: content, pushType: nil)
            call.resolve(["supported": true])
        } catch {
            call.resolve(["supported": false])
        }
    }

    @objc func update(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve()
            return
        }
        let state = contentState(from: call)
        Task {
            for activity in Activity<FocusActivityAttributes>.activities {
                let content = ActivityContent(state: state, staleDate: state.endsAt.addingTimeInterval(60))
                await activity.update(content)
            }
            call.resolve()
        }
    }

    @objc func end(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve()
            return
        }
        Task {
            for activity in Activity<FocusActivityAttributes>.activities {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
            call.resolve()
        }
    }

    @available(iOS 16.2, *)
    private func contentState(from call: CAPPluginCall) -> FocusActivityAttributes.ContentState {
        let endsAtMs = call.getDouble("endsAt") ?? (Date().timeIntervalSince1970 * 1000)
        return FocusActivityAttributes.ContentState(
            endsAt: Date(timeIntervalSince1970: endsAtMs / 1000),
            remainingSeconds: call.getInt("remainingSeconds") ?? 0,
            paused: call.getBool("paused") ?? false
        )
    }

    @available(iOS 16.2, *)
    private func endExisting() {
        Task {
            for activity in Activity<FocusActivityAttributes>.activities {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
        }
    }
}
