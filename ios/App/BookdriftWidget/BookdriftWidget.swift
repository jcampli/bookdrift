import SwiftUI
import WidgetKit

struct WidgetBook: Codable, Hashable {
    var itemId: String
    var title: String
    var author: String
    var coverUrl: String
    var progress: Int
}

struct WidgetSnapshot: Codable {
    var updatedAt: String
    var current: WidgetBook?
    var shelf: [WidgetBook]
}

struct ShelfEntry: TimelineEntry {
    let date: Date
    let snapshot: WidgetSnapshot
}

struct ShelfProvider: TimelineProvider {
    func placeholder(in context: Context) -> ShelfEntry {
        ShelfEntry(date: Date(), snapshot: WidgetSnapshot(updatedAt: "", current: nil, shelf: []))
    }

    func getSnapshot(in context: Context, completion: @escaping (ShelfEntry) -> Void) {
        completion(ShelfEntry(date: Date(), snapshot: loadSnapshot()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<ShelfEntry>) -> Void) {
        let entry = ShelfEntry(date: Date(), snapshot: loadSnapshot())
        completion(Timeline(entries: [entry], policy: .after(Date().addingTimeInterval(30 * 60))))
    }

    private func loadSnapshot() -> WidgetSnapshot {
        let defaults = UserDefaults(suiteName: "group.app.bookdrift")
        guard let raw = defaults?.string(forKey: "bookdrift.widget.snapshot"),
              let data = raw.data(using: .utf8),
              let snapshot = try? JSONDecoder().decode(WidgetSnapshot.self, from: data) else {
            return WidgetSnapshot(updatedAt: "", current: nil, shelf: [])
        }
        return snapshot
    }
}

struct BookdriftWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "BookdriftShelf", provider: ShelfProvider()) { entry in
            BookdriftWidgetView(entry: entry)
        }
        .configurationDisplayName("Currently Reading")
        .description("Your open book, its progress, and a mini shelf.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

struct BookdriftWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: ShelfEntry

    var body: some View {
        Group {
            if let current = entry.snapshot.current {
                switch family {
                case .systemSmall:
                    small(current)
                case .systemLarge:
                    large(current)
                default:
                    medium(current)
                }
            } else {
                VStack(alignment: .leading, spacing: 6) {
                    Text("Bookdrift").font(.caption).foregroundStyle(.secondary)
                    Text("Nothing is open right now.").font(.headline)
                }
                .padding(12)
            }
        }
        .widgetURL(deepLink(entry.snapshot.current?.itemId))
        .containerBackground(for: .widget) {
            Color(red: 0.98, green: 0.97, blue: 0.95)
        }
    }

    private func small(_ book: WidgetBook) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            cover(book, width: 54, height: 80)
            Text(book.title).font(.caption.weight(.semibold)).lineLimit(2)
            ProgressView(value: Double(book.progress), total: 100)
            Text("\(book.progress)%").font(.caption2).foregroundStyle(.secondary)
        }
        .padding(10)
    }

    private func medium(_ book: WidgetBook) -> some View {
        HStack(alignment: .top, spacing: 12) {
            cover(book, width: 72, height: 108)
            VStack(alignment: .leading, spacing: 6) {
                Text("Currently Reading").font(.caption).foregroundStyle(.secondary)
                Text(book.title).font(.headline).lineLimit(2)
                Text(book.author).font(.caption).foregroundStyle(.secondary).lineLimit(1)
                ProgressView(value: Double(book.progress), total: 100)
                Text("\(book.progress)% read").font(.caption2)
                shelfRow
            }
        }
        .padding(12)
    }

    private func large(_ book: WidgetBook) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            medium(book)
            Text("On the table").font(.caption).foregroundStyle(.secondary)
            shelfRow
        }
        .padding(.bottom, 8)
    }

    private var shelfRow: some View {
        HStack(spacing: 6) {
            ForEach(entry.snapshot.shelf.prefix(4), id: \.itemId) { book in
                Link(destination: deepLink(book.itemId) ?? URL(string: "bookdrift://reading")!) {
                    cover(book, width: 28, height: 42)
                }
            }
        }
    }

    private func cover(_ book: WidgetBook, width: CGFloat, height: CGFloat) -> some View {
        Group {
            if let image = localCover(book.itemId) {
                Image(uiImage: image).resizable().scaledToFill()
            } else {
                Color(red: 0.55, green: 0.29, blue: 0.20)
            }
        }
        .frame(width: width, height: height)
        .clipShape(RoundedRectangle(cornerRadius: 3))
    }

    private func localCover(_ itemId: String) -> UIImage? {
        guard let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.app.bookdrift") else { return nil }
        let file = container.appendingPathComponent("cover-\(itemId).jpg")
        guard let data = try? Data(contentsOf: file) else { return nil }
        return UIImage(data: data)
    }

    private func deepLink(_ itemId: String?) -> URL? {
        guard let itemId, !itemId.isEmpty else { return URL(string: "https://bookdrift.onrender.com/reading") }
        return URL(string: "https://bookdrift.onrender.com/reading?item=\(itemId)")
    }
}
