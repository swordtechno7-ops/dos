import Foundation

/// A copy of the page's saved progress, because iOS may clear web storage.
final class SavedProgress {
    private(set) var values: [String: String]
    private let file: URL
    private var waiting: DispatchWorkItem?

    init(folder: URL? = nil) {
        let place = folder ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        file = place.appendingPathComponent("progress.json")
        values = (try? JSONDecoder().decode([String: String].self, from: Data(contentsOf: file))) ?? [:]
    }

    /// An empty value removes the entry.
    func keep(_ key: String, _ value: String) {
        values[key] = value.isEmpty ? nil : value
        waiting?.cancel()
        let work = DispatchWorkItem { [weak self] in self?.write() }
        waiting = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5, execute: work)
    }

    func write() {
        waiting?.cancel()
        try? FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? JSONEncoder().encode(values).write(to: file, options: .atomic)
    }
}
