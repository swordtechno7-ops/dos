import Foundation

struct Fact: Codable, Identifiable, Equatable { var id = UUID(); var text: String }

struct Settings: Codable {
    var name = ""
    var persona = ""
    var city = "თბილისი"
    var facts: [Fact] = []
    var codes: [String: [String]] = [:]
    var speak = true
    var strict = false
    var background = true
    var videoSound = true
    var web = true
    var useClaude = false
    var pitch = 0.88
    var speed = 1.0

    func phrases(_ a: Act) -> [String] { codes[a.rawValue] ?? a.phrases }
    var allCodes: [Act: [String]] { Dictionary(uniqueKeysWithValues: Act.allCases.map { ($0, phrases($0)) }) }

    static let file = Files.support.appendingPathComponent("settings.json")
    static func load() -> Settings {
        guard let d = try? Data(contentsOf: file), let s = try? JSONDecoder().decode(Settings.self, from: d) else { return Settings() }
        return s
    }
    func save() { if let d = try? JSONEncoder().encode(self) { try? d.write(to: Self.file, options: .atomic) } }
}

enum Files {
    static let support: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Jiko")
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()
}
