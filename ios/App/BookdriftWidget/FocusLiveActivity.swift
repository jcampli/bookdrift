import ActivityKit
import SwiftUI
import WidgetKit

@available(iOS 16.2, *)
struct FocusLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: FocusActivityAttributes.self) { context in
            FocusLockScreenView(context: context)
                .activityBackgroundTint(Color(red: 0.11, green: 0.09, blue: 0.07))
                .activitySystemActionForegroundColor(Color(red: 0.97, green: 0.95, blue: 0.90))
                .widgetURL(URL(string: "bookdrift://reading/\(context.attributes.itemId)"))
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text("Focus")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    countdown(context)
                        .font(.title3.monospacedDigit())
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(context.attributes.title).font(.headline).lineLimit(1)
                        Text(context.attributes.author).font(.caption).foregroundStyle(.secondary).lineLimit(1)
                    }
                }
            } compactLeading: {
                Image(systemName: "book.fill")
            } compactTrailing: {
                countdown(context)
                    .font(.caption.monospacedDigit())
                    .frame(minWidth: 44)
            } minimal: {
                countdown(context)
                    .font(.caption2.monospacedDigit())
            }
            .widgetURL(URL(string: "bookdrift://reading/\(context.attributes.itemId)"))
        }
    }

    @ViewBuilder
    private func countdown(_ context: ActivityViewContext<FocusActivityAttributes>) -> some View {
        if context.state.paused {
            Text(clock(context.state.remainingSeconds))
        } else {
            Text(timerInterval: Date.now...max(Date.now, context.state.endsAt), countsDown: true)
                .monospacedDigit()
        }
    }

    private func clock(_ seconds: Int) -> String {
        let safe = max(0, seconds)
        return String(format: "%02d:%02d", safe / 60, safe % 60)
    }
}

@available(iOS 16.2, *)
private struct FocusLockScreenView: View {
    let context: ActivityViewContext<FocusActivityAttributes>

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text("Bookdrift Focus")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                Text(context.attributes.title)
                    .font(.headline)
                    .lineLimit(2)
                Text(context.state.paused ? "Paused" : "Reading")
                    .font(.caption)
            }
            Spacer()
            if context.state.paused {
                Text(String(format: "%02d:%02d", max(0, context.state.remainingSeconds) / 60, max(0, context.state.remainingSeconds) % 60))
                    .font(.title.monospacedDigit())
            } else {
                Text(timerInterval: Date.now...max(Date.now, context.state.endsAt), countsDown: true)
                    .font(.title.monospacedDigit())
                    .multilineTextAlignment(.trailing)
            }
        }
        .padding(16)
    }
}
