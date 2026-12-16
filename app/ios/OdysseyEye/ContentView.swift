import SwiftUI
import WebKit

// Phone-IP node: WKWebView loads platform pages with the user's IP and
// session. Extracted evidence is posted to the cloud Worker for grading.
struct WebView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.userContentController.add(context.coordinator, name: "odysseyEye")
        let web = WKWebView(frame: .zero, configuration: config)
        web.load(URLRequest(url: URL(string:
            "https://islanderwalk.github.io/odyssey-eye/")!))
        return web
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
    func makeCoordinator() -> Coordinator { Coordinator() }

    class Coordinator: NSObject, WKScriptMessageHandler {
        func userContentController(_ c: WKUserContentController,
                                   didReceive message: WKScriptMessage) {
            guard let body = message.body as? [String: Any],
                  let data = try? JSONSerialization.data(withJSONObject: body)
            else { return }
            var req = URLRequest(url: URL(string:
                "https://odyssey-eye.islanderwalk-tools.workers.dev/evidence")!)
            req.httpMethod = "POST"
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = data
            URLSession.shared.dataTask(with: req).resume()
        }
    }
}

struct ContentView: View {
    var body: some View { WebView().ignoresSafeArea() }
}

// Real login check: cookie NAME presence only, never values (Q technique).
func isLoggedIn(platform: String, completion: @escaping (Bool) -> Void) {
    let need = ["xiaohongshu": ("xiaohongshu.com", "web_session"),
                "facebook": ("facebook.com", "c_user"),
                "threads": ("threads.net", "sessionid"),
                "instagram": ("instagram.com", "sessionid")]
    guard let (domain, name) = need[platform] else { completion(false); return }
    WKWebsiteDataStore.default().httpCookieStore.getAllCookies { cookies in
        completion(cookies.contains { $0.domain.contains(domain) && $0.name == name })
    }
}
