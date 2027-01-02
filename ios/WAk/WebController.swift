import UIKit
import WebKit

/// One window with WhatsApp Web and the add-ons of WAk. Only web.whatsapp.com may open here; every other link goes to Safari.
final class WebController: UIViewController {
    static let home = URL(string: "https://web.whatsapp.com/")!

    private let store = Store()
    private let packs = Packs()
    private var packBusy = false, plain = false
    private var web: WKWebView!
    private var downloads: [ObjectIdentifier: URL] = [:]
    private var crashes: [Date] = []

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.limitsNavigationsToAppBoundDomains = true // without it iOS switches off service workers, which WhatsApp uses
        config.defaultWebpagePreferences.preferredContentMode = .mobile
        config.userContentController.add(Weak(self), name: "wak")
        #if targetEnvironment(simulator)
        let test = ProcessInfo.processInfo.environment
        plain = test["WAK_PLAIN"] != nil
        if test["WAK_FREE"] != nil { config.limitsNavigationsToAppBoundDomains = false }
        #endif

        web = WKWebView(frame: .zero, configuration: config)
        // The page for phones only offers the App Store. The layout is adapted to a small screen by the add-ons.
        web.customUserAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15"
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = .black
        web.scrollView.backgroundColor = .black
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.isScrollEnabled = false
        web.scrollView.delegate = self
        web.allowsLinkPreview = false
        web.isInspectable = true
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor), web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            web.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor) // the page gets smaller above the keyboard
        ])
        let edge = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(goBack(_:)))
        edge.edges = .left
        view.addGestureRecognizer(edge)
        open()
    }

    private func open() {
        #if targetEnvironment(simulator)
        if let path = ProcessInfo.processInfo.environment["WAK_MOCK"], let html = try? String(contentsOfFile: path, encoding: .utf8) {
            renewScripts()
            web.loadHTMLString(html, baseURL: Self.home)
            return
        }
        #endif
        web.load(URLRequest(url: Self.home))
    }

    @objc private func goBack(_ gesture: UIScreenEdgePanGestureRecognizer) {
        guard gesture.state == .ended, gesture.translation(in: view).x > 60 else { return }
        web.evaluateJavaScript("window.__wakHandleBack ? window.__wakHandleBack() : false")
    }

    // MARK: scripts

    /// Before every loading of the page: it gets the current scripts, notes and switches, not those from the start of the app.
    private func renewScripts() {
        let content = web.configuration.userContentController
        content.removeAllUserScripts()
        #if targetEnvironment(simulator)
        if let path = ProcessInfo.processInfo.environment["WAK_PROBE"], let probe = try? String(contentsOfFile: path, encoding: .utf8) {
            content.addUserScript(WKUserScript(source: probe, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
        if !plain { for script in scripts() { content.addUserScript(script) } }
    }

    /// Updates of add-ons, asked for by the Hub. The answer goes back to the page.
    private func pack(_ wish: String) {
        if packBusy { return }
        packBusy = true
        Task { [weak self] in
            guard let self else { return }
            defer { self.packBusy = false }
            do {
                switch wish {
                case "check": self.tell(["state": "checked", "items": try await self.packs.check()])
                case "install": try await self.packs.install(); self.reload()
                case "restore": self.packs.restore(); self.reload()
                default: break
                }
            } catch { self.tell(["state": "error", "text": error.localizedDescription]) }
        }
    }
    private func tell(_ info: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: info), let json = String(data: data, encoding: .utf8) else { return }
        web.evaluateJavaScript("window.__wakPack&&window.__wakPack(\(json))")
    }
    private func reload() {
        #if targetEnvironment(simulator)
        if ProcessInfo.processInfo.environment["WAK_MOCK"] != nil { open(); return }
        #endif
        web.reload()
    }

    private func scripts() -> [WKUserScript] {
        func text(_ path: String) -> String { (try? String(contentsOf: Bundle.main.bundleURL.appendingPathComponent(path), encoding: .utf8)) ?? "" }
        func json(_ value: Any) -> String { (try? JSONSerialization.data(withJSONObject: value, options: [.fragmentsAllowed])).flatMap { String(data: $0, encoding: .utf8) } ?? "null" }
        let now = packs.now, list = now.list.filter { !Packs.androidOnly.contains($0["file"] as? String ?? "") }
        let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? ""
        let start = "window.__wakIOS={version:\(json(version)),files:\(json(store.all())),list:\(json(list)),pack:\(json(["revision": now.revision, "downloaded": now.downloaded]))};\n" + text("js/shim.js")
        var out = [WKUserScript(source: start, injectionTime: .atDocumentStart, forMainFrameOnly: true)]
        for item in list {
            guard let file = item["file"] as? String else { continue }
            out.append(WKUserScript(source: "window.__wakAdd&&__wakAdd(\(json(file)),()=>{\n\(now.files[file].map { String(decoding: $0, as: UTF8.self) } ?? "")\n});", injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        }
        out.append(WKUserScript(source: "window.__wakAdd&&__wakAdd(\"\",()=>{\n\(text("js/hub.js"))\n});", injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        return out
    }

    fileprivate func receive(_ message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.host == Self.home.host, let body = message.body as? [String: Any], let kind = body["t"] as? String else { return }
        switch kind {
        case "store":
            if let name = body["name"] as? String, let value = body["value"] as? String, !store.set(name, value) { web.evaluateJavaScript("window.WAk&&WAk.toast('Nie udało się zapisać')") }
        case "file":
            guard let data = (body["data"] as? String).flatMap({ Data(base64Encoded: $0) }), let name = body["name"] as? String else { return }
            let safe = name.components(separatedBy: CharacterSet(charactersIn: "/\\:\0")).joined(separator: "_")
            let url = FileManager.default.temporaryDirectory.appendingPathComponent(safe.isEmpty ? "WAk.json" : safe)
            if (try? data.write(to: url)) != nil { share(url) }
        case "pack":
            #if targetEnvironment(simulator)
            packs.tamper = body["tamper"] as? String ?? ""
            #endif
            pack(body["do"] as? String ?? "")
        case "scroll": // the login page is longer than the screen, the chats never are
            web.scrollView.isScrollEnabled = body["on"] as? Bool == true
            if !web.scrollView.isScrollEnabled { web.scrollView.contentOffset = .zero }
        case "log":
            NSLog("WAK %@", String(describing: body["text"] ?? ""))
        default: break
        }
    }

    private func share(_ url: URL) {
        let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        present(sheet, animated: true)
    }

    #if targetEnvironment(simulator)
    /// Checks of the page run by scripts/ios-test.sh; not part of the app for phones.
    private func runChecks() {
        guard let path = ProcessInfo.processInfo.environment["WAK_CHECK"], let code = try? String(contentsOfFile: path, encoding: .utf8) else { return }
        web.callAsyncJavaScript(code, in: nil, in: .page) { result in
            switch result {
            case .success(let value): NSLog("WAK RESULT %@", String(describing: value))
            case .failure(let error):
                // The page loaded itself again; the checks start anew with the next didFinish.
                if String(describing: error).contains("no longer reachable") { NSLog("WAK page reloaded itself") } else { NSLog("WAK RESULT FAIL %@", String(describing: error)) }
            }
        }
    }
    #endif

    /// The content controller keeps its handlers alive, so it gets only a weak link.
    private final class Weak: NSObject, WKScriptMessageHandler {
        weak var owner: WebController?
        init(_ owner: WebController) { self.owner = owner }
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) { owner?.receive(message) }
    }
}

extension WebController: UIScrollViewDelegate {
    // iOS scrolls the whole page up to a focused field although it already fits above the keyboard.
    func scrollViewDidScroll(_ scrollView: UIScrollView) { if !scrollView.isScrollEnabled, scrollView.contentOffset != .zero { scrollView.contentOffset = .zero } }
}

extension WebController: WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private func isHome(_ url: URL?) -> Bool { url?.scheme == "https" && url?.host == Self.home.host }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if action.shouldPerformDownload { decisionHandler(.download); return }
        guard let url = action.request.url, action.targetFrame?.isMainFrame ?? true else { decisionHandler(.allow); return }
        if isHome(url) {
            #if targetEnvironment(simulator)
            // The mock is a text, so loading "the same address" again would open the real page.
            if action.navigationType == .reload, ProcessInfo.processInfo.environment["WAK_MOCK"] != nil { decisionHandler(.cancel); open(); return }
            #endif
            if action.targetFrame?.isMainFrame == true { renewScripts() }
            decisionHandler(.allow)
            return
        }
        if url.scheme == "about" || url.scheme == "blob" { decisionHandler(.allow); return }
        decisionHandler(.cancel)
        // The button of a view-once message leads to the same chat in the ordinary WhatsApp.
        if url.scheme == "whatsapp" || (url.scheme == "https" && url.host == "wa.me") { UIApplication.shared.open(url); return }
        if action.navigationType == .linkActivated || action.targetFrame == nil { outside(url) }
    }
    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(response.canShowMIMEType ? .allow : .download)
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { outside(url) }
        return nil
    }
    private func outside(_ url: URL) {
        if ["http", "https", "mailto", "tel"].contains(url.scheme ?? "") { UIApplication.shared.open(url) }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        #if targetEnvironment(simulator)
        runChecks()
        #endif
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled || (error as NSError).domain == "WebKitErrorDomain" { return }
        let alert = UIAlertController(title: "Brak połączenia", message: "Nie udało się otworzyć WhatsAppa. Sprawdź internet i spróbuj ponownie.", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Spróbuj ponownie", style: .default) { [weak self] _ in self?.open() })
        present(alert, animated: true)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // iOS closes the page when memory runs out. Three times in a minute means that reloading does not help.
        crashes = crashes.filter { $0.timeIntervalSinceNow > -60 } + [Date()]
        NSLog("WAK page process ended, %d", crashes.count)
        if crashes.count <= 3 { reload() }
    }

    // The microphone and camera only for WhatsApp itself; iOS asks the user first.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(frame.isMainFrame && origin.host == Self.home.host && origin.protocol == "https" ? .grant : .deny)
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Anuluj", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }

    // MARK: downloads end in the share sheet: Files, Photos or another app

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let url = folder.appendingPathComponent((suggestedFilename as NSString).lastPathComponent)
        downloads[ObjectIdentifier(download)] = url
        completionHandler(url)
    }
    func downloadDidFinish(_ download: WKDownload) { if let url = downloads.removeValue(forKey: ObjectIdentifier(download)) { share(url) } }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloads.removeValue(forKey: ObjectIdentifier(download))
        web.evaluateJavaScript("window.WAk&&WAk.toast('Nie udało się pobrać pliku')")
    }
}
