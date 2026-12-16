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
