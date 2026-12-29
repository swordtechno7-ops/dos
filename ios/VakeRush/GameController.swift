import AVFoundation
import CoreMotion
import UIKit
import WebKit

/// Shows the game page full screen and does what a page cannot:
/// App Store purchases, haptics, tilt steering and a safe copy of the progress.
final class GameController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    static let scheme = "vakerush"
    static let home = URL(string: "vakerush://game/index.html")!

    private(set) var web: WKWebView!
    private let progress = SavedProgress()
    private let shop = Shop()
    private let motion = CMMotionManager()

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        // Plays alongside the user's own music and follows the silent switch.
        try? AVAudioSession.sharedInstance().setCategory(.ambient)

        let setup = WKWebViewConfiguration()
        setup.setURLSchemeHandler(PageLoader(), forURLScheme: Self.scheme)
        setup.mediaTypesRequiringUserActionForPlayback = []
        setup.allowsInlineMediaPlayback = true
        let saved = Self.json(progress.values)
        setup.userContentController.addUserScript(WKUserScript(
            source: "window.VakeApp={platform:'ios'};window.VakeSaved=\(saved);",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        setup.userContentController.add(WeakHandler(self), name: "vake")

        web = WKWebView(frame: view.bounds, configuration: setup)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false
        web.backgroundColor = .black
        web.scrollView.backgroundColor = .black
        web.scrollView.isScrollEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        web.navigationDelegate = self
        web.uiDelegate = self
        view.addSubview(web)
        web.load(URLRequest(url: Self.home))

        shop.changed = { [weak self] in self?.tellOwned() }
    }

    func wake() { UIApplication.shared.isIdleTimerDisabled = true }

    func rest() {
        UIApplication.shared.isIdleTimerDisabled = false
        web.evaluateJavaScript("typeof pause==='function'&&pause()")
        progress.write()
    }

    // MARK: Messages from the page

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let body = message.body as? [String: Any], let action = body["do"] as? String else { return }
        switch action {
        case "ready", "prices":
            Task { tell(["type": "prices", "prices": await shop.prices()]) }
            tellOwned()
        case "buy":
            guard let id = body["id"] as? String else { return }
            Task { tell(["type": "result", "id": id, "status": await shop.buy(id)]) }
        case "restore":
            Task {
                let status = await shop.restore()
                tell(["type": "owned", "ids": await shop.owned()])
                tell(["type": "result", "id": "", "status": status])
            }
        case "buzz": buzz(body["ms"] as? [Double] ?? [])
        case "tilt": tilt(body["on"] as? Bool ?? false)
        case "keep":
            if let key = body["key"] as? String, let value = body["value"] as? String { progress.keep(key, value) }
        case "share":
            if let name = body["name"] as? String, let text = body["text"] as? String { share(name, text) }
        default: break
        }
    }

    private func tellOwned() {
        Task { tell(["type": "owned", "ids": await shop.owned()]) }
    }

    private func tell(_ message: [String: Any]) {
        web.evaluateJavaScript("typeof appleMessage==='function'&&appleMessage(\(Self.json(message)));0")
    }

    static func json(_ value: Any) -> String {
        guard let data = try? JSONSerialization.data(withJSONObject: value) else { return "{}" }
        return String(decoding: data, as: UTF8.self)
    }

    // MARK: Haptics, tilt, files

    /// The page sends vibration lengths in milliseconds: on, off, on...
    private func buzz(_ pattern: [Double]) {
        var delay = 0.0
        for (index, length) in pattern.prefix(9).enumerated() {
            if index.isMultiple(of: 2) {
                let style: UIImpactFeedbackGenerator.FeedbackStyle = length < 15 ? .light : length < 40 ? .medium : .heavy
                DispatchQueue.main.asyncAfter(deadline: .now() + delay) { UIImpactFeedbackGenerator(style: style).impactOccurred() }
            }
            delay += min(length, 500) / 1000
        }
    }

    private func tilt(_ on: Bool) {
        guard on else { motion.stopDeviceMotionUpdates(); return }
        guard motion.isDeviceMotionAvailable, !motion.isDeviceMotionActive else { return }
        motion.deviceMotionUpdateInterval = 1.0 / 60
        motion.startDeviceMotionUpdates(to: .main) { [weak self] data, _ in
            guard let self, let gravity = data?.gravity else { return }
            // How far "up" leans towards the right edge of the screen.
            let flipped = self.view.window?.windowScene?.interfaceOrientation == .landscapeLeft
            self.tell(["type": "tilt", "right": flipped ? -gravity.y : gravity.y])
        }
    }

    private func share(_ name: String, _ text: String) {
        let file = FileManager.default.temporaryDirectory.appendingPathComponent((name as NSString).lastPathComponent)
        guard (try? text.write(to: file, atomically: true, encoding: .utf8)) != nil else { return }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        present(sheet, animated: true)
    }

    // MARK: Navigation

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url, url.scheme != Self.scheme else { return decisionHandler(.allow) }
        if url.scheme == "https", action.navigationType == .linkActivated { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction,
                 windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, url.scheme == "https" { UIApplication.shared.open(url) }
        return nil
    }

    /// iOS can stop the page when memory is short. Progress is already saved.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.load(URLRequest(url: Self.home)) }
}

/// The content controller keeps its handler alive, so it only gets a weak link.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}

/// Serves the page from the app bundle. Nothing is loaded from the internet.
final class PageLoader: NSObject, WKURLSchemeHandler {
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.path == "/index.html",
              let file = Bundle.main.url(forResource: "index", withExtension: "html"), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        task.didReceive(URLResponse(url: url, mimeType: "text/html", expectedContentLength: data.count, textEncodingName: "utf-8"))
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) { }
}
