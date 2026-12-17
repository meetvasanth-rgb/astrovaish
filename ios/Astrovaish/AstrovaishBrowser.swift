import PDFKit
import SwiftUI
import WebKit

struct AstrovaishWebView: UIViewRepresentable {
    let browser: AstrovaishBrowser

    func makeUIView(context: Context) -> WKWebView { browser.webView }

    func updateUIView(_ webView: WKWebView, context: Context) {}
}

@MainActor
final class AstrovaishBrowser: NSObject, ObservableObject {
    @Published private(set) var selectedTab: AstrovaishTab = .home
    @Published private(set) var showsNavigation = false
    @Published private(set) var showsOnboardingBack = false
    @Published private(set) var isLoading = true
    @Published private(set) var pageError: String?
    @Published var report: AstrovaishReport?
    @Published var showsDownloadError = false

    fileprivate private(set) var webView: WKWebView!
    private let site = URL(string: "https://astrovaish.com")!
    private let setupPath = "/onboarding"
    private let pagePaths = Set(AstrovaishTab.allCases.map(\.rawValue) + ["/onboarding", "/settings", "/privacy", "/delete-account"])
    private var needsSetup = true
    private var pageToRetry: URL?
    private var downloads: [ObjectIdentifier: URL] = [:]
    private var previewDirectory: URL?
    private var navigationID: WKNavigation?
    private var callDisplayHeld = false

    override init() {
        super.init()
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.applicationNameForUserAgent = "AstrovaishIOS/1"
        configuration.allowsInlineMediaPlayback = true
        // Chat starts playback only after the user taps a voice or call control.
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.userContentController.addUserScript(
            WKUserScript(source: Self.pageIntegration, injectionTime: .atDocumentStart,
                         forMainFrameOnly: true, in: .defaultClient)
        )
        configuration.userContentController.add(
            RouteMessageHandler(browser: self), contentWorld: .defaultClient, name: "astrovaishRoute"
        )
        configuration.userContentController.add(
            CallDisplayMessageHandler(browser: self), contentWorld: .page, name: "astrovaishCallDisplay"
        )
        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.underPageBackgroundColor = .white
        load(site.appending(path: setupPath))
    }

    func open(_ tab: AstrovaishTab) {
        guard !needsSetup else { return }
        if tab != .chat { endCallIfNeeded() }
        selectedTab = tab
        if pageError != nil || AstrovaishTab(rawValue: currentPath ?? "") == nil {
            load(site.appending(path: tab.rawValue))
            return
        }
        guard currentPath != tab.rawValue else { return }

        // Use the site's existing navigation to preserve draft messages and report jobs.
        Task {
            let opened = try? await webView.callAsyncJavaScript(
                """
                const anchor = Array.from(document.querySelectorAll('.site-bottom-nav a'))
                    .find(link => link.pathname === target);
                if (!anchor) return false;
                anchor.click();
                return true;
                """,
                arguments: ["target": tab.rawValue], in: nil, contentWorld: .defaultClient
            ) as? Bool
            if opened != true && !needsSetup && selectedTab == tab {
                load(site.appending(path: tab.rawValue))
            }
        }
    }

    func retry() {
        load(pageToRetry ?? site.appending(path: needsSetup ? setupPath : selectedTab.rawValue))
    }

    func retrySetup() {
        load(site.appending(path: setupPath))
    }

    func endCallIfNeeded() {
        releaseCallDisplay()
        guard currentPath == "/chat" else { return }
        webView.evaluateJavaScript("window.dispatchEvent(new Event('astrovaish-chat-background'))", completionHandler: nil)
    }

    private func releaseCallDisplay() {
        guard callDisplayHeld else { return }
        callDisplayHeld = false
        UIApplication.shared.isIdleTimerDisabled = false
    }

    fileprivate func receiveCallDisplay(_ message: WKScriptMessage) {
        guard message.webView === webView, message.frameInfo.isMainFrame,
              let source = message.frameInfo.request.url, isSite(source),
              let current = webView.url, isSite(current),
              current.path == AstrovaishTab.chat.rawValue, let keepAwake = message.body as? Bool else { return }
        if keepAwake {
            guard !needsSetup, selectedTab == .chat, pageError == nil,
                  webView.window?.windowScene?.activationState == .foregroundActive ||
                    webView.window?.windowScene?.activationState == .foregroundInactive else { return }
            callDisplayHeld = true
            UIApplication.shared.isIdleTimerDisabled = true
        } else {
            releaseCallDisplay()
        }
    }

    func removePreviewFiles() {
        guard let previewDirectory else { return }
        try? FileManager.default.removeItem(at: previewDirectory)
        self.previewDirectory = nil
    }

    fileprivate func receiveRoute() {
        guard let url = webView.url, isSite(url) else { return }
        if url.path != AstrovaishTab.chat.rawValue { releaseCallDisplay() }
        if let tab = AstrovaishTab(rawValue: url.path) { selectedTab = tab }
        showsNavigation = !needsSetup
        showsOnboardingBack = needsSetup && url.path != setupPath
    }

    private var currentPath: String? { webView.url?.path }

    private func isSite(_ url: URL) -> Bool {
        url.scheme == site.scheme && url.host == site.host &&
            (url.port == nil || url.port == 443) && url.user == nil && url.password == nil
    }

    private func isReportSource(_ url: URL) -> Bool {
        if url.scheme == "blob" {
            return url.absoluteString.hasPrefix("blob:https://astrovaish.com/")
        }
        return isSite(url) && url.path.hasPrefix("/api/")
    }

    private func load(_ url: URL) {
        releaseCallDisplay()
        pageToRetry = url
        pageError = nil
        isLoading = true
        var request = URLRequest(url: url)
        request.timeoutInterval = 30
        navigationID = webView.load(request)
    }

    private func failure(_ description: String) {
        releaseCallDisplay()
        isLoading = false
        pageError = description
    }

    private func transitionToSetup() {
        needsSetup = true
        showsNavigation = false
        showsOnboardingBack = false
        selectedTab = .home
        report = nil
        removePreviewFiles()
        retrySetup()
    }

    private static let pageIntegration = """
    document.addEventListener('DOMContentLoaded', () => {
        if (location.origin !== 'https://astrovaish.com') return;
        const style = document.createElement('style');
        style.textContent = 'html body.product-site { padding-bottom: 0 !important; } .site-bottom-nav { display: none !important; }';
        document.head.append(style);

        const routeChanged = () => window.webkit.messageHandlers.astrovaishRoute.postMessage(null);
        window.addEventListener('popstate', routeChanged);
        document.addEventListener('predictions-route', routeChanged);
        routeChanged();
    }, { once: true });
    """
}

extension AstrovaishBrowser: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else {
            decisionHandler(.cancel)
            return
        }
        if !needsSetup && action.shouldPerformDownload && isReportSource(url) {
            decisionHandler(.download)
            return
        }
        guard isSite(url) else {
            decisionHandler(.cancel)
            if action.navigationType == .linkActivated,
               action.sourceFrame.isMainFrame,
               ["https", "mailto", "tel"].contains(url.scheme) {
                UIApplication.shared.open(url)
            }
            return
        }
        if let target = action.targetFrame, !target.isMainFrame {
            decisionHandler(.allow)
            return
        }

        let params = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? []
        if url.path == "/" && params.contains(where: { $0.name == "signed-out" && $0.value == "1" }) {
            decisionHandler(.cancel)
            transitionToSetup()
            return
        }
        if url.path == "/delete-account" && params.contains(where: { $0.name == "deleted" && $0.value == "1" }) {
            needsSetup = true
            showsNavigation = false
            selectedTab = .home
        }
        if needsSetup && currentPath == setupPath && url.path == "/" && action.navigationType == .other {
            needsSetup = false
        }
        if needsSetup && ![setupPath, "/privacy", "/delete-account"].contains(url.path) {
            decisionHandler(.cancel)
            retrySetup()
            return
        }

        if pagePaths.contains(url.path) || (!needsSetup && isReportSource(url)) {
            if action.targetFrame == nil {
                decisionHandler(.cancel)
                webView.load(action.request)
            } else {
                decisionHandler(.allow)
            }
        } else {
            decisionHandler(.cancel)
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        guard let url = response.response.url, isSite(url) || isReportSource(url) else {
            decisionHandler(.cancel)
            return
        }
        if !needsSetup && isReportSource(url) && response.response.mimeType == "application/pdf" {
            decisionHandler(.download)
        } else if response.isForMainFrame,
                  let status = (response.response as? HTTPURLResponse)?.statusCode, status >= 400 {
            decisionHandler(.cancel)
            if url.path.hasPrefix("/api/") {
                showsDownloadError = true
            } else {
                failure("The page is temporarily unavailable.")
            }
        } else {
            decisionHandler(.allow)
        }
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        releaseCallDisplay()
        navigationID = navigation
        if let url = webView.url, isSite(url), pagePaths.contains(url.path) {
            pageToRetry = url
        }
        pageError = nil
        isLoading = true
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard navigationID == navigation else { return }
        isLoading = false
        receiveRoute()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        navigationFailed(navigation, error: error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        navigationFailed(navigation, error: error)
    }

    private func navigationFailed(_ navigation: WKNavigation?, error: Error) {
        let error = error as NSError
        guard navigationID == navigation,
              !(error.domain == NSURLErrorDomain && error.code == NSURLErrorCancelled),
              !(error.domain == "WebKitErrorDomain" && error.code == 102) else { return }
        failure("Check your connection and try again.")
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        failure("The page was closed by iOS. Open it again to continue.")
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        isLoading = false
        download.delegate = self
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        isLoading = false
        download.delegate = self
    }
}

extension AstrovaishBrowser: WKUIDelegate {
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        let allowed = !needsSetup && currentPath == AstrovaishTab.chat.rawValue && frame.isMainFrame &&
            origin.protocol == "https" && origin.host == site.host &&
            (origin.port == 0 || origin.port == 443) && type == .microphone
        decisionHandler(allowed ? .prompt : .deny)
    }
}

extension AstrovaishBrowser: WKDownloadDelegate {
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        guard !needsSetup, let url = response.url, isReportSource(url),
              response.mimeType == "application/pdf" else {
            completionHandler(nil)
            showsDownloadError = true
            return
        }
        let directory = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        let name = (suggestedFilename as NSString).lastPathComponent
        let filename = name.lowercased().hasSuffix(".pdf") ? name : "Astrovaish-report.pdf"
        do {
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false)
            let destination = directory.appending(path: filename)
            downloads[ObjectIdentifier(download)] = destination
            completionHandler(destination)
        } catch {
            completionHandler(nil)
            showsDownloadError = true
        }
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
        guard !needsSetup, report == nil, (PDFDocument(url: file)?.pageCount ?? 0) > 0 else {
            try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
            if !needsSetup && report == nil { showsDownloadError = true }
            return
        }
        removePreviewFiles()
        previewDirectory = file.deletingLastPathComponent()
        report = AstrovaishReport(url: file)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if let file = downloads.removeValue(forKey: ObjectIdentifier(download)) {
            try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
        }
        if !needsSetup { showsDownloadError = true }
    }
}

@MainActor
private final class RouteMessageHandler: NSObject, WKScriptMessageHandler {
    weak var browser: AstrovaishBrowser?

    init(browser: AstrovaishBrowser) {
        self.browser = browser
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame else { return }
        browser?.receiveRoute()
    }
}

@MainActor
private final class CallDisplayMessageHandler: NSObject, WKScriptMessageHandler {
    weak var browser: AstrovaishBrowser?

    init(browser: AstrovaishBrowser) {
        self.browser = browser
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        browser?.receiveCallDisplay(message)
    }
}
