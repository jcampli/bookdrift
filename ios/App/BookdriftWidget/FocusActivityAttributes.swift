import ActivityKit
import Foundation

public struct FocusActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        public var endsAt: Date
        public var remainingSeconds: Int
        public var paused: Bool

        public init(endsAt: Date, remainingSeconds: Int, paused: Bool) {
            self.endsAt = endsAt
            self.remainingSeconds = remainingSeconds
            self.paused = paused
        }
    }

    public var title: String
    public var author: String
    public var itemId: String

    public init(title: String, author: String, itemId: String) {
        self.title = title
        self.author = author
        self.itemId = itemId
    }
}
