import AppIntents
import Foundation

private let suiteName = "group.app.bookdrift"
private let pendingKey = "bookdrift.pendingShortcut"

private func rememberShortcut(action: String, book: String? = nil, pages: Int? = nil) {
    let defaults = UserDefaults(suiteName: suiteName)
    var payload: [String: String] = ["action": action]
    if let book, !book.isEmpty { payload["book"] = book }
    if let pages { payload["pages"] = String(pages) }
    if let data = try? JSONSerialization.data(withJSONObject: payload),
       let text = String(data: data, encoding: .utf8) {
        defaults?.set(text, forKey: pendingKey)
    }
}

struct StartReadingSessionIntent: AppIntent {
    static var title: LocalizedStringResource = "Start reading session"
    static var description = IntentDescription("Start the Focus timer on the book you are reading now.")
    static var openAppWhenRun = true

    func perform() async throws -> some IntentResult {
        rememberShortcut(action: "focus")
        return .result()
    }
}

struct OpenScannerIntent: AppIntent {
    static var title: LocalizedStringResource = "Open scanner"
    static var description = IntentDescription("Open the Bookdrift barcode scanner.")
    static var openAppWhenRun = true

    func perform() async throws -> some IntentResult {
        rememberShortcut(action: "scan")
        return .result()
    }
}

struct LogPagesIntent: AppIntent {
    static var title: LocalizedStringResource = "Log pages"
    static var description = IntentDescription("Log pages read for a book.")
    static var openAppWhenRun = true

    @Parameter(title: "Book")
    var book: String

    @Parameter(title: "Pages")
    var pages: Int

    static var parameterSummary: some ParameterSummary {
        Summary("Log \(\.$pages) pages of \(\.$book)")
    }

    func perform() async throws -> some IntentResult {
        rememberShortcut(action: "log", book: book, pages: max(1, pages))
        return .result()
    }
}

struct BookdriftShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: StartReadingSessionIntent(),
            phrases: [
                "Start a reading session in \(.applicationName)",
                "Start reading in \(.applicationName)",
            ],
            shortTitle: "Start reading",
            systemImageName: "book"
        )
        AppShortcut(
            intent: OpenScannerIntent(),
            phrases: [
                "Open the scanner in \(.applicationName)",
                "Scan a book in \(.applicationName)",
            ],
            shortTitle: "Open scanner",
            systemImageName: "barcode.viewfinder"
        )
        AppShortcut(
            intent: LogPagesIntent(),
            phrases: [
                "Log pages in \(.applicationName)",
                "Log reading in \(.applicationName)",
            ],
            shortTitle: "Log pages",
            systemImageName: "text.book.closed"
        )
    }
}
