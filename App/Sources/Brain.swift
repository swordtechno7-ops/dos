import Foundation
import LiteRTLM

/// Optional offline brain. It is weaker than Claude, mostly in Georgian grammar.
actor OfflineBrain {
    private var engine: Engine?
    private var chat: Conversation?
    private var key = ""

    func load(_ path: String) async throws {
        guard engine == nil else { return }
        let cache = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].path
        // the processor, not the graphics chip: iPhones don't allow graphics work with the screen off
        let e = Engine(engineConfig: try EngineConfig(modelPath: path, backend: .cpu(), visionBackend: .cpu(), maxNumTokens: 2048, cacheDir: cache))
        try await e.initialize()
        engine = e
    }
    func unload() { chat = nil; engine = nil }

    func ask(_ text: String, system: String, image: Data?, onText: @escaping @Sendable (String) -> Void) async throws -> String {
        guard let engine else { throw NSError(domain: "brain", code: 1) }
        if chat == nil || key != system || ((try? chat?.getTokenCount()) ?? 0) ?? 0 > 1200 {
            chat = nil
            chat = try await engine.createConversation(with: ConversationConfig(systemMessage: Message(system, role: .system), samplerConfig: try SamplerConfig(topK: 20, topP: 0.9, temperature: 0.4)))
            key = system
        }
        var c: [LiteRTLM.Content] = []
        if let image { c.append(.imageData(image)) }
        c.append(.text(text))
        var out = ""
        for try await m in chat!.sendMessageStream(Message(contents: c), maxOutputTokens: 220) {
            for p in m.contents { if case .text(let t) = p { out += t } }
            onText(out)
        }
        return out.trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
