package eye.odyssey.app;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
public class MainActivity extends Activity {
  private WebView web;
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    web.setWebViewClient(new WebViewClient());
    // Phone-IP node: platform pages load with the user's IP and session.
    // JS bridge extracts titles/links and posts evidence to the Worker.
    web.addJavascriptInterface(new Object() {
      @JavascriptInterface public void submit(String platform, String json) {
        new Thread(() -> {
          try {
            java.net.HttpURLConnection c = (java.net.HttpURLConnection)
              new java.net.URL("https://odyssey-eye.islanderwalk-tools.workers.dev/evidence")
                .openConnection();
            c.setRequestMethod("POST");
            c.setRequestProperty("Content-Type", "application/json");
            c.setDoOutput(true);
            c.getOutputStream().write(
              ("{\"platform\":\"" + platform + "\",\"evidence\":" + json + "}")
                .getBytes("UTF-8"));
            c.getResponseCode();
          } catch (Exception ignored) {}
        }).start();
      }
    }, "OdysseyEye");
    web.loadUrl("https://islanderwalk.github.io/odyssey-eye/");
    setContentView(web);
  }
  @Override public void onBackPressed() {
    if (web.canGoBack()) web.goBack(); else super.onBackPressed();
  }
}
