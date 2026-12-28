import AVFoundation
import Photos
import UIKit
import Vision

struct Spot: Identifiable { let id = UUID(); var label: String; var box: CGRect }  // 0...1, from the top left

final class Camera: NSObject, ObservableObject, AVCaptureVideoDataOutputSampleBufferDelegate, AVCapturePhotoCaptureDelegate {
    @Published var on = false
    @Published var denied = false
    @Published var recordingSince: Date?
    @Published var light = 0
    @Published var motion = 0
    @Published var spots: [Spot] = []
    @Published var last: UIImage?
    @Published var aspect: CGFloat = 9.0 / 16
    let session = AVCaptureSession()
    private let q = DispatchQueue(label: "jiko.camera")
    private let eyes = DispatchQueue(label: "jiko.eyes", qos: .utility)
    private let video = AVCaptureVideoDataOutput()
    private let photo = AVCapturePhotoOutput()
    private var front = false
    private var frame: CVPixelBuffer?
    private var grid: [Int] = []
    private var tick = 0, looking = false
    private var photoDone: ((Bool) -> Void)?
    // recording
    private var writer: AVAssetWriter?, vIn: AVAssetWriterInput?, aIn: AVAssetWriterInput?
    private var began = false, wantSound = true

    func start() {
        AVCaptureDevice.requestAccess(for: .video) { ok in
            DispatchQueue.main.async { self.denied = !ok }
            if ok { self.q.async { self.setup(); if !self.session.isRunning { self.session.startRunning() }; self.report() } }
        }
    }
    func stop() { q.async { if self.session.isRunning { self.session.stopRunning() }; self.report() } }
    private func report() { let r = session.isRunning && !session.inputs.isEmpty; DispatchQueue.main.async { self.on = r; if !r { self.spots = [] } } }

    private func setup() {
        guard session.inputs.isEmpty else { return }
        session.beginConfiguration()
        session.automaticallyConfiguresApplicationAudioSession = false
        session.sessionPreset = .hd1920x1080
        addInput()
        video.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarFullRange]
        video.alwaysDiscardsLateVideoFrames = true
        video.setSampleBufferDelegate(self, queue: q)
        if session.canAddOutput(video) { session.addOutput(video) }
        if session.canAddOutput(photo) { session.addOutput(photo) }
        orient()
        session.commitConfiguration()
    }
    private func addInput() {
        guard let d = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: front ? .front : .back), let i = try? AVCaptureDeviceInput(device: d), session.canAddInput(i) else { return }
        session.addInput(i)
    }
    private func orient() {
        for o in [video, photo] as [AVCaptureOutput] {
            guard let c = o.connection(with: .video) else { continue }
            if c.isVideoRotationAngleSupported(90) { c.videoRotationAngle = 90 }
            if c.isVideoMirroringSupported { c.automaticallyAdjustsVideoMirroring = false; c.isVideoMirrored = front }
        }
    }
    func flip() {
        q.async {
            guard self.writer == nil else { return }
            self.front.toggle()
            self.session.beginConfiguration()
            self.session.inputs.forEach { self.session.removeInput($0) }
            self.addInput(); self.orient()
            self.session.commitConfiguration()
        }
    }

    func captureOutput(_ o: AVCaptureOutput, didOutput sb: CMSampleBuffer, from c: AVCaptureConnection) {
        guard let pb = CMSampleBufferGetImageBuffer(sb) else { return }
        frame = pb
        if let w = writer {
            if !began, w.status == .writing { w.startSession(atSourceTime: CMSampleBufferGetPresentationTimeStamp(sb)); began = true }
            if began, let v = vIn, v.isReadyForMoreMediaData { v.append(sb) }
        }
        tick += 1
        if tick % 5 == 0 { measure(pb) }
        if tick % 15 == 0, !looking { looking = true; eyes.async { self.detect(pb); self.q.async { self.looking = false } } }
    }

    private func measure(_ pb: CVPixelBuffer) {
        CVPixelBufferLockBaseAddress(pb, .readOnly); defer { CVPixelBufferUnlockBaseAddress(pb, .readOnly) }
        guard let p = CVPixelBufferGetBaseAddressOfPlane(pb, 0)?.assumingMemoryBound(to: UInt8.self) else { return }
        let w = CVPixelBufferGetWidthOfPlane(pb, 0), h = CVPixelBufferGetHeightOfPlane(pb, 0), row = CVPixelBufferGetBytesPerRowOfPlane(pb, 0)
        var g: [Int] = []; g.reserveCapacity(1024)
        for y in 0..<32 { for x in 0..<32 { g.append(Int(p[(y * h / 32 + h / 64) * row + x * w / 32 + w / 64])) } }
        let l = g.reduce(0, +) / 1024 * 100 / 255
        let m = grid.count == 1024 ? zip(g, grid).filter { abs($0 - $1) > 18 }.count * 100 / 1024 : 0
        grid = g
        let a = CGFloat(w) / CGFloat(h)
        DispatchQueue.main.async { self.light = l; self.motion = m; if self.aspect != a { self.aspect = a } }
    }

    private func detect(_ pb: CVPixelBuffer) {
        let people = VNDetectHumanRectanglesRequest(); people.upperBodyOnly = false
        let things = VNGenerateObjectnessBasedSaliencyImageRequest()
        try? VNImageRequestHandler(cvPixelBuffer: pb, orientation: .up).perform([people, things])
        let up = { (r: CGRect) in CGRect(x: r.minX, y: 1 - r.maxY, width: r.width, height: r.height) }
        var out = (people.results ?? []).filter { $0.confidence > 0.5 }.prefix(4).map { Spot(label: "ადამიანი", box: up($0.boundingBox)) }
        for o in (things.results?.first?.salientObjects ?? []).prefix(3) {
            let b = up(o.boundingBox)
            if !out.contains(where: { $0.box.intersection(b).width * $0.box.intersection(b).height > 0.5 * b.width * b.height }) { out.append(Spot(label: "", box: b)) }
        }
        DispatchQueue.main.async { if self.on { self.spots = out } }
    }

    /// Plain facts about the current frame: people, labels and any text in it. It never says who somebody is.
    func describe() async -> (people: Int, labels: [String], text: String)? {
        guard let pb = q.sync(execute: { frame }) else { return nil }
        return await withCheckedContinuation { c in
            eyes.async {
                let p = VNDetectHumanRectanglesRequest(); p.upperBodyOnly = false
                let l = VNClassifyImageRequest(), t = VNRecognizeTextRequest()
                let h = VNImageRequestHandler(cvPixelBuffer: pb, orientation: .up)
                for r in [p, l, t] as [VNRequest] { try? h.perform([r]) }
                c.resume(returning: ((p.results ?? []).filter { $0.confidence > 0.5 }.count,
                                     (l.results ?? []).filter { $0.confidence > 0.25 }.prefix(8).map { $0.identifier.replacingOccurrences(of: "_", with: " ") },
                                     (t.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: " ").prefix(240).description))
            }
        }
    }
    func jpeg(max side: CGFloat = 768) async -> Data? {
        guard let pb = q.sync(execute: { frame }) else { return nil }
        let i = CIImage(cvPixelBuffer: pb), k = min(1, side / max(i.extent.width, i.extent.height))
        guard let cg = CIContext().createCGImage(i.transformed(by: .init(scaleX: k, y: k)), from: CGRect(x: 0, y: 0, width: i.extent.width * k, height: i.extent.height * k)) else { return nil }
        return UIImage(cgImage: cg).jpegData(compressionQuality: 0.8)
    }

    // MARK: photo and video

    func takePhoto(_ done: @escaping (Bool) -> Void) {
        q.async {
            guard self.session.isRunning, self.photo.connection(with: .video)?.isActive == true else { DispatchQueue.main.async { done(false) }; return }
            self.photoDone = done
            self.photo.capturePhoto(with: AVCapturePhotoSettings(), delegate: self)
        }
    }
    func photoOutput(_ o: AVCapturePhotoOutput, didFinishProcessingPhoto p: AVCapturePhoto, error: Error?) {
        let done = photoDone; photoDone = nil
        guard let d = p.fileDataRepresentation() else { DispatchQueue.main.async { done?(false) }; return }
        let im = UIImage(data: d)
        save({ $0.addResource(with: .photo, data: d, options: nil) }) { ok in if ok { self.last = im }; done?(ok) }
    }
    private func save(_ add: @escaping (PHAssetCreationRequest) -> Void, _ done: @escaping (Bool) -> Void) {
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { st in
            guard st == .authorized || st == .limited else { DispatchQueue.main.async { done(false) }; return }
            PHPhotoLibrary.shared().performChanges({ add(PHAssetCreationRequest.forAsset()) }) { ok, _ in DispatchQueue.main.async { done(ok) } }
        }
    }

    func startVideo(sound: Bool, _ done: @escaping (Bool) -> Void) {
        q.async {
            guard self.writer == nil, self.session.isRunning, let pb = self.frame else { DispatchQueue.main.async { done(false) }; return }
            let u = FileManager.default.temporaryDirectory.appendingPathComponent("jiko-\(Int(Date().timeIntervalSince1970)).mp4")
            guard let w = try? AVAssetWriter(outputURL: u, fileType: .mp4) else { DispatchQueue.main.async { done(false) }; return }
            let v = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: CVPixelBufferGetWidth(pb), AVVideoHeightKey: CVPixelBufferGetHeight(pb)])
            v.expectsMediaDataInRealTime = true
            w.add(v)
            if sound {
                let a = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44100, AVNumberOfChannelsKey: 1, AVEncoderBitRateKey: 96000])
                a.expectsMediaDataInRealTime = true
                if w.canAdd(a) { w.add(a); self.aIn = a }
            }
            guard w.startWriting() else { self.aIn = nil; DispatchQueue.main.async { done(false) }; return }
            self.began = false; self.vIn = v; self.writer = w
            DispatchQueue.main.async { self.recordingSince = Date(); done(true) }
        }
    }
    func audio(_ b: AVAudioPCMBuffer, _ t: AVAudioTime) {
        guard recordingSince != nil, let sb = Self.sample(b, t) else { return }
        q.async { if self.began, let a = self.aIn, a.isReadyForMoreMediaData, self.writer?.status == .writing { a.append(sb) } }
    }
    func stopVideo(_ done: @escaping (Bool) -> Void) {
        q.async {
            guard let w = self.writer else { DispatchQueue.main.async { done(false) }; return }
            let v = self.vIn, a = self.aIn
            self.writer = nil; self.vIn = nil; self.aIn = nil
            DispatchQueue.main.async { self.recordingSince = nil }
            guard self.began else { w.cancelWriting(); DispatchQueue.main.async { done(false) }; return }
            v?.markAsFinished(); a?.markAsFinished()
            w.finishWriting {
                guard w.status == .completed else { DispatchQueue.main.async { done(false) }; return }
                self.save({ let o = PHAssetResourceCreationOptions(); o.shouldMoveFile = true; $0.addResource(with: .video, fileURL: w.outputURL, options: o) }, done)
            }
        }
    }
    private static func sample(_ b: AVAudioPCMBuffer, _ t: AVAudioTime) -> CMSampleBuffer? {
        var fd: CMFormatDescription?
        guard t.isHostTimeValid, CMAudioFormatDescriptionCreate(allocator: nil, asbd: b.format.streamDescription, layoutSize: 0, layout: nil, magicCookieSize: 0, magicCookie: nil, extensions: nil, formatDescriptionOut: &fd) == noErr else { return nil }
        var time = CMSampleTimingInfo(duration: CMTime(value: 1, timescale: CMTimeScale(b.format.sampleRate)), presentationTimeStamp: CMClockMakeHostTimeFromSystemUnits(t.hostTime), decodeTimeStamp: .invalid)
        var sb: CMSampleBuffer?
        guard CMSampleBufferCreate(allocator: nil, dataBuffer: nil, dataReady: false, makeDataReadyCallback: nil, refcon: nil, formatDescription: fd, sampleCount: CMItemCount(b.frameLength), sampleTimingEntryCount: 1, sampleTimingArray: &time, sampleSizeEntryCount: 0, sampleSizeArray: nil, sampleBufferOut: &sb) == noErr, let sb,
              CMSampleBufferSetDataBufferFromAudioBufferList(sb, blockBufferAllocator: nil, blockBufferMemoryAllocator: nil, flags: 0, bufferList: b.audioBufferList) == noErr else { return nil }
        return sb
    }
}
