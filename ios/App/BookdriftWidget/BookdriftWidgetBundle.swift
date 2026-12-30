import SwiftUI
import WidgetKit

@main
struct BookdriftWidgetBundle: WidgetBundle {
    var body: some Widget {
        BookdriftWidget()
        if #available(iOS 16.2, *) {
            FocusLiveActivity()
        }
    }
}
