import AVFoundation
import SherpaOnnxShared

/// Owns the microphone, the Georgian speech model and the Georgian voice.
final class Speech: NSObject, AVSpeechSynthesizerDelegate {
    var onHeard: ((String) -> Void)?
    var onUnclear: (() -> Void)?
    var onHearing: ((Bool) -> Void)?
    var onMic: ((AVAudioPCMBuffer, AVAudioTime) -> Void)?

    private let q = DispatchQueue(label: "jiko.ears", qos: .userInitiated)
    private let vq = DispatchQueue(label: "jiko.voice", qos: .userInitiated)
    private let engine = AVAudioEngine()
    private let player = AVAudioPlayerNode()
    private let english = AVSpeechSynthesizer()
    private var englishDone: CheckedContinuation<Void, Never>?
    private var asr: SherpaOnnxOfflineRecognizer?
    private var vad: SherpaOnnxVoiceActivityDetectorWrapper?
    private var tts: SherpaOnnxOfflineTtsWrapper?
    private var converter: AVAudioConverter?
    private var pending: [Float] = []
    private var muted = false, hearing = false
    private var wanted = false
    private var token = 0
    private let mono = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: 16000, channels: 1, interleaved: false)!

    private func res(_ n: String) -> String { Bundle.main.resourceURL!.appendingPathComponent("models/" + n).path }

    func loadModels() async {
        await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
            q.async {
                let ok = FileManager.default.fileExists(atPath: self.res("asr.onnx"))
                if ok {
                    let m = sherpaOnnxOfflineModelConfig(tokens: self.res("asr-tokens.txt"), nemoCtc: sherpaOnnxOfflineNemoEncDecCtcModelConfig(model: self.res("asr.onnx")), numThreads: 2)
                    var cfg = sherpaOnnxOfflineRecognizerConfig(featConfig: sherpaOnnxFeatureConfig(sampleRate: 16000, featureDim: 80), modelConfig: m)
                    self.asr = SherpaOnnxOfflineRecognizer(config: &cfg)
                    var v = sherpaOnnxVadModelConfig(sileroVad: sherpaOnnxSileroVadModelConfig(model: self.res("vad.onnx"), threshold: 0.5, minSilenceDuration: 0.6, minSpeechDuration: 0.2, windowSize: 512, maxSpeechDuration: 14))
                    self.vad = SherpaOnnxVoiceActivityDetectorWrapper(config: &v, buffer_size_in_seconds: 30)
                    let vits = sherpaOnnxOfflineTtsVitsModelConfig(model: self.res("voice/voice.onnx"), tokens: self.res("voice/tokens.txt"), dataDir: self.res("voice/espeak-ng-data"))
                    var tc = sherpaOnnxOfflineTtsConfig(model: sherpaOnnxOfflineTtsModelConfig(vits: vits, numThreads: 2))
                    self.tts = SherpaOnnxOfflineTtsWrapper(config: &tc)
                }
                c.resume()
            }
        }
    }
    var ready: Bool { asr != nil }

    /// Says something to itself and returns what it heard. Used to check a build.
    func echo(_ t: String) async -> String {
        await withCheckedContinuation { c in
            q.async {
                guard let a = self.tts?.generate(text: sayable(t)), a.n > 0 else { c.resume(returning: "no voice"); return }
                let pad = [Float](repeating: 0, count: 8000)
                c.resume(returning: self.asr?.decode(samples: pad + a.samples + pad, sampleRate: Int(a.sampleRate)).text ?? "no ears")
            }
        }
    }

    // MARK: microphone

    func start() throws {
        wanted = true
        let s = AVAudioSession.sharedInstance()
        try s.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetooth, .mixWithOthers])
        try s.setActive(true)
        guard !engine.isRunning else { return }
        let input = engine.inputNode
        input.removeTap(onBus: 0)
        let f = input.outputFormat(forBus: 0)
        guard f.sampleRate > 0, f.channelCount > 0 else { throw NSError(domain: "mic", code: 1) }
        converter = AVAudioConverter(from: f, to: mono)
        input.installTap(onBus: 0, bufferSize: 2048, format: f) { [weak self] b, t in
            guard let self else { return }
            self.onMic?(b, t)
            self.q.async { self.feed(b) }
        }
        if player.engine == nil {
            engine.attach(player)
            engine.connect(player, to: engine.mainMixerNode, format: AVAudioFormat(standardFormatWithSampleRate: 22050, channels: 1))
        }
        engine.prepare()
        try engine.start()
    }

    func stop() {
        wanted = false
        engine.inputNode.removeTap(onBus: 0)
        engine.stop()
        q.async { self.vad?.reset(); self.pending = [] }
    }

    func watch() {
        let n = NotificationCenter.default
        n.addObserver(forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main) { [weak self] _ in self?.recover() }
        n.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] note in
            if (note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt) == AVAudioSession.InterruptionType.ended.rawValue { self?.recover() }
        }
        n.addObserver(forName: AVAudioSession.mediaServicesWereResetNotification, object: nil, queue: .main) { [weak self] _ in self?.recover() }
    }
    private func recover() {
        guard wanted else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { if self.wanted { self.engine.stop(); try? self.start() } }
    }
    func ensure() { if wanted, !engine.isRunning { try? start() } }

    private func feed(_ b: AVAudioPCMBuffer) {
        guard !muted, let vad, let converter else { return }
        let cap = AVAudioFrameCount(Double(b.frameLength) * 16000 / b.format.sampleRate) + 32
        guard let out = AVAudioPCMBuffer(pcmFormat: mono, frameCapacity: cap) else { return }
        var given = false
        converter.convert(to: out, error: nil) { _, st in
            if given { st.pointee = .noDataNow; return nil }
            given = true; st.pointee = .haveData; return b
        }
        guard let p = out.floatChannelData?[0] else { return }
        pending.append(contentsOf: UnsafeBufferPointer(start: p, count: Int(out.frameLength)))
        while pending.count >= 512 {
            vad.acceptWaveform(samples: Array(pending[0..<512]))
            pending.removeFirst(512)
        }
        let now = vad.isSpeechDetected()
        if now != hearing { hearing = now; DispatchQueue.main.async { self.onHearing?(now) } }
        while !vad.isEmpty() {
            let seg = vad.front().samples
            vad.pop()
            guard let asr else { continue }
            let pad = [Float](repeating: 0, count: 4800)
            let text = asr.decode(samples: pad + seg + pad).text.trimmingCharacters(in: .whitespacesAndNewlines)
            DispatchQueue.main.async {
                if norm(text).count >= 2 { self.onHeard?(text) } else if seg.count > 9000 { self.onUnclear?() }
            }
        }
    }

    // MARK: voice

    private func mute(_ m: Bool) { q.async { self.muted = m; self.pending = []; self.vad?.reset(); self.hearing = false } }

    /// Speaks and returns when finished or stopped.
    func say(_ text: String, pitch: Double, speed: Double) async {
        hush()
        let me = token
        mute(true)
        defer { if me == token { DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { if me == self.token { self.mute(false) } } } }
        ensure()
        let t = sayable(text)
        if isGeorgian(t), tts != nil, engine.isRunning {
            let rate = 22050 * pitch
            for s in sentences(t) {
                guard me == token else { return }
                let buf: AVAudioPCMBuffer? = await withCheckedContinuation { c in
                    vq.async { c.resume(returning: self.render(s, rate: rate, speed: Float(speed / pitch))) }
                }
                guard let buf, me == token else { return }
                player.play()
                await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
                    player.scheduleBuffer(buf, completionCallbackType: .dataPlayedBack) { _ in c.resume() }
                }
            }
        } else if !isGeorgian(t) {
            await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
                english.delegate = self
                englishDone = c
                let u = AVSpeechUtterance(string: t)
                u.voice = AVSpeechSynthesisVoice(language: "en-US")
                english.speak(u)
            }
        }
    }

    /// The voice is made at one speed and played at another, which makes it deeper without making it slower.
    private func render(_ s: String, rate: Double, speed: Float) -> AVAudioPCMBuffer? {
        guard let a = tts?.generate(text: s, speed: speed), a.n > 0 else { return nil }
        let src = a.samples, step = rate / 22050
        let n = Int(Double(src.count) / step)
        guard n > 1, let f = AVAudioFormat(standardFormatWithSampleRate: 22050, channels: 1),
              let b = AVAudioPCMBuffer(pcmFormat: f, frameCapacity: AVAudioFrameCount(n + 2600)), let p = b.floatChannelData?[0] else { return nil }
        for i in 0..<n {
            let x = Double(i) * step, k = Int(x), r = Float(x - Double(k))
            p[i] = src[min(k, src.count - 1)] * (1 - r) + src[min(k + 1, src.count - 1)] * r
        }
        for i in n..<(n + 2600) { p[i] = 0 }
        b.frameLength = AVAudioFrameCount(n + 2600)
        return b
    }

    func hush() {
        token += 1
        if player.engine != nil { player.stop() }
        english.stopSpeaking(at: .immediate)
        englishDone?.resume(); englishDone = nil
        mute(false)
    }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) {
        DispatchQueue.main.async { self.englishDone?.resume(); self.englishDone = nil }
    }
}
