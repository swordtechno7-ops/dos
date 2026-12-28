import Foundation

@MainActor final class ModelFile: NSObject, ObservableObject {
    enum State: Equatable { case none, loading(Double), ready, failed(String) }
    @Published var state: State = .none
    static let big = ProcessInfo.processInfo.physicalMemory > 7_000_000_000
    static let name = big ? "gemma-4-E4B-it" : "gemma-4-E2B-it"
    static let bytes: Int64 = big ? 3_486_040_064 : 2_481_831_936
    static let url = URL(string: "https://huggingface.co/litert-community/\(name)-litert-lm/resolve/main/\(name).litertlm")!
    nonisolated static let file = Files.support.appendingPathComponent("brain.litertlm")
    private var session: URLSession!
    private var resume: Data?

    override init() {
        super.init()
        session = URLSession(configuration: .background(withIdentifier: "jiko.brain"), delegate: self, delegateQueue: nil)
        if FileManager.default.fileExists(atPath: Self.file.path) { state = .ready }
        session.getAllTasks { t in if !t.isEmpty { Task { @MainActor in if self.state != .ready { self.state = .loading(0) } } } }
    }
    func start() {
        let free = (try? Files.support.resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey]).volumeAvailableCapacityForImportantUsage) ?? 0
        guard free > Self.bytes + 500_000_000 else { state = .failed("ტელეფონში ადგილი არ არის. გაათავისუფლე \((Self.bytes + 500_000_000) / 1_000_000_000 + 1) გბ."); return }
        state = .loading(0)
        (resume.map { session.downloadTask(withResumeData: $0) } ?? session.downloadTask(with: Self.url)).resume()
        resume = nil
    }
    func cancel() { session.getAllTasks { $0.forEach { $0.cancel() } }; state = .none }
    func remove() { try? FileManager.default.removeItem(at: Self.file); state = .none }
}

extension ModelFile: URLSessionDownloadDelegate {
    nonisolated func urlSession(_ s: URLSession, downloadTask t: URLSessionDownloadTask, didWriteData b: Int64, totalBytesWritten w: Int64, totalBytesExpectedToWrite e: Int64) {
        Task { @MainActor in let p = Double(w) / Double(Self.bytes); if case .loading(let o) = self.state, p - o < 0.002 { return }; self.state = .loading(min(p, 1)) }
    }
    nonisolated func urlSession(_ s: URLSession, downloadTask t: URLSessionDownloadTask, didFinishDownloadingTo u: URL) {
        let ok = (t.response as? HTTPURLResponse)?.statusCode ?? 0
        let size = ((try? FileManager.default.attributesOfItem(atPath: u.path))?[.size] as? Int64) ?? 0
        var good = (ok == 200 || ok == 206) && size > 2_000_000_000
        if good {
            try? FileManager.default.removeItem(at: Self.file)
            do { try FileManager.default.moveItem(at: u, to: Self.file); var f = Self.file; var v = URLResourceValues(); v.isExcludedFromBackup = true; try? f.setResourceValues(v) } catch { good = false }
        }
        Task { @MainActor in self.state = good ? .ready : .failed("ჩამოტვირთვა ვერ მოხერხდა. სცადე თავიდან.") }
    }
    nonisolated func urlSession(_ s: URLSession, task: URLSessionTask, didCompleteWithError e: Error?) {
        guard let e = e as NSError? else { return }
        let d = e.userInfo[NSURLSessionDownloadTaskResumeData] as? Data
        Task { @MainActor in self.resume = d; if e.code != NSURLErrorCancelled { self.state = .failed("კავშირი გაწყდა. დააჭირე და გაგრძელდება.") } }
    }
}
