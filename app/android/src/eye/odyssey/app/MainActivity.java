package eye.odyssey.app;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import java.util.*;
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
      // Real login check: cookie NAME presence only, never values (Q technique).
      @JavascriptInterface public boolean isLoggedIn(String platform) {
        Map<String,String[]> need = new HashMap<>();
        need.put("xiaohongshu", new String[]{"https://www.xiaohongshu.com","web_session"});
        need.put("facebook", new String[]{"https://www.facebook.com","c_user"});
        need.put("threads", new String[]{"https://www.threads.net","sessionid"});
        need.put("instagram", new String[]{"https://www.instagram.com","sessionid"});
        String[] cfg = need.get(platform);
        if (cfg == null) return false;
        String cookies = CookieManager.getInstance().getCookie(cfg[0]);
        return cookies != null && cookies.contains(cfg[1] + "=");
      }
      @JavascriptInterface public void openLogin(final String url) {
        runOnUiThread(() -> web.loadUrl(url));
      }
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
