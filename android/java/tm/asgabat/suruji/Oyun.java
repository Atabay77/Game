package tm.asgabat.suruji;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/** Oýun sahypasyny programmanyň öz bukjasyndan, doly ekranda açýar: internet gerek däl. */
public class Oyun extends Activity {
    /* Google-yň programma bukjasy üçin aýran salgysy: internete çykmaýar */
    private static final String SALGY = "appassets.androidplatform.net";
    private WebView g;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowManager.LayoutParams p = w.getAttributes();
        p.preferredRefreshRate = 60f; // oýun sekuntda 60 kadr çyzýar
        if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        w.setAttributes(p);

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true); // diňe synag üçin ýygnanda
        g = new WebView(this);
        g.setBackgroundColor(getColor(R.color.gok));
        g.setOverScrollMode(View.OVER_SCROLL_NEVER);
        g.setVerticalScrollBarEnabled(false);
        g.setHorizontalScrollBarEnabled(false);
        g.setHapticFeedbackEnabled(false);
        g.setOnLongClickListener(v -> true);
        WebSettings s = g.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        g.setWebViewClient(new Bukja(this));
        setContentView(g);
        dolyEkran();
        g.loadUrl("https://" + SALGY + "/asgabat.html");
    }

    private void dolyEkran() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) dolyEkran(); }
    @Override protected void onPause() { g.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); g.onResume(); dolyEkran(); }
    @Override protected void onDestroy() { g.destroy(); super.onDestroy(); }

    /* Yza düwmesi: oýunda menýuny açýar, menýuda yza gaýdýar, başlangyç ekranynda programmadan çykýar */
    @Override public void onBackPressed() {
        g.evaluateJavascript("(window.OYUN && OYUN.mod && OYUN.mod !== 'menu') ? (dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })), 1) : 0", y -> { if (!"1".equals(y)) moveTaskToBack(true); });
    }

    static class Bukja extends WebViewClient {
        private final Activity o;
        Bukja(Activity o) { this.o = o; }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!SALGY.equals(u.getHost())) return null;
            String y = u.getPath() == null ? "" : u.getPath().substring(1);
            try {
                return new WebResourceResponse(gornus(y), "utf-8", 200, "OK", Collections.emptyMap(), o.getAssets().open(y));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !SALGY.equals(r.getUrl().getHost()); }

        /* Suratçy ýapylsa (ýat ýetmese) programma ölmesin: oýun täzeden açylýar, ýol we pul saklanan */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { o.recreate(); return true; }
    }

    static String gornus(String y) {
        switch (y.substring(y.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "json": return "application/json";
            case "webp": return "image/webp";
            case "mp3": return "audio/mpeg";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }
}
