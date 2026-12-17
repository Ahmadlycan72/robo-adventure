package ir.ahmadlycan.roboadventure;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.Toast;

/**
 * ماجراجویی روبو — اپ اندروید (WebView نیتیو، بدون کتابخانهٔ خارجی).
 *
 * - صفحهٔ وب و دادهٔ قسمت‌ها از GitHub Pages بارگذاری می‌شوند و Service Worker
 *   محتوای خوانده‌شده را برای مطالعهٔ آفلاین نگه می‌دارد.
 * - فقط دامنه و مسیر خود برنامه در WebView باز می‌شود؛ هیچ لینک بیرونی باز نمی‌شود.
 * - پل JavaScript فقط دو تابع امن دارد: خروج از برنامه (از بخش والدین) و نسخهٔ برنامه.
 * - در قطعی اینترنت، صفحهٔ آفلاین فارسی با دکمهٔ تلاش دوباره نمایش داده می‌شود.
 */
public class MainActivity extends Activity {

    private static final String BG_COLOR = "#08071D";
    private static final String ACCENT_COLOR = "#27E0D0";
    private static final long SPLASH_MAX_MS = 15000L;

    private WebView webView;
    private ProgressBar progressBar;
    private FrameLayout rootLayout;
    private View splashView;
    private String startUrl;
    private String allowedHost;
    private String allowedPath;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        startUrl = getString(R.string.start_url);
        allowedHost = getString(R.string.allowed_host).toLowerCase();
        allowedPath = getString(R.string.allowed_path);

        rootLayout = findViewById(R.id.root);
        webView = findViewById(R.id.webview);
        progressBar = findViewById(R.id.progress);
        splashView = findViewById(R.id.splash);

        getWindow().setStatusBarColor(Color.parseColor(BG_COLOR));
        getWindow().setNavigationBarColor(Color.parseColor(BG_COLOR));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setUserAgentString(settings.getUserAgentString() + " RoboAdventureApp/" + BuildConfig.VERSION_NAME);

        webView.setBackgroundColor(Color.parseColor(BG_COLOR));
        webView.setHorizontalScrollBarEnabled(false);
        webView.setVerticalScrollBarEnabled(false);
        if (BuildConfig.DEBUG) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        webView.addJavascriptInterface(new RoboBridge(), "RoboApp");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUri(request.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUri(Uri.parse(url));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                hideSplash();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    hideSplash();
                    showOfflinePage();
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progressBar.setProgress(newProgress);
                progressBar.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
            }
        });

        mainHandler.postDelayed(new Runnable() {
            @Override
            public void run() {
                hideSplash();
            }
        }, SPLASH_MAX_MS);

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(startUrl);
        }
    }

    /** پل امن JavaScript برای صفحهٔ داخلی برنامه. */
    public class RoboBridge {
        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                        finishAndRemoveTask();
                    } else {
                        finish();
                    }
                }
            });
        }

        @JavascriptInterface
        public String getVersion() {
            return BuildConfig.VERSION_NAME;
        }
    }

    private void hideSplash() {
        if (splashView == null || splashView.getVisibility() != View.VISIBLE) return;
        splashView.animate().alpha(0f).setDuration(300).withEndAction(new Runnable() {
            @Override
            public void run() {
                if (splashView != null) splashView.setVisibility(View.GONE);
            }
        }).start();
    }

    /** فقط صفحه‌های خود برنامه داخل WebView باز می‌شوند؛ لینک بیرونی اصلاً باز نمی‌شود. */
    private boolean handleUri(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        if ("about".equals(scheme) || "data".equals(scheme) || "blob".equals(scheme)) {
            return false;
        }
        if ("http".equals(scheme) || "https".equals(scheme)) {
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
            String path = uri.getPath() == null ? "" : uri.getPath();
            if (host.equals(allowedHost) && path.startsWith(allowedPath)) {
                return false;
            }
        }
        Toast.makeText(this, "این لینک در برنامه باز نمی‌شود", Toast.LENGTH_SHORT).show();
        return true;
    }

    private boolean isHomeUrl(String url) {
        if (url == null || url.isEmpty()) return true;
        if (url.startsWith("about:blank") || url.startsWith("data:")) return true;
        String clean = url.split("#")[0];
        String base = startUrl.endsWith("/") ? startUrl.substring(0, startUrl.length() - 1) : startUrl;
        String cleanNoSlash = clean.endsWith("/") ? clean.substring(0, clean.length() - 1) : clean;
        return cleanNoSlash.equals(base);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            if (webView != null) {
                if (webView.canGoBack()) {
                    webView.goBack();
                    return true;
                }
                if (!isHomeUrl(webView.getUrl())) {
                    webView.loadUrl(startUrl);
                    return true;
                }
            }
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        if (webView != null) {
            rootLayout.removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    /** صفحهٔ آفلاین فارسی وقتی اینترنت قطع است و محتوایی هم کش نشده باشد. */
    private void showOfflinePage() {
        String html = "<!doctype html><html lang='fa' dir='rtl'><head><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width, initial-scale=1'></head>"
                + "<body style='margin:0;background:" + BG_COLOR + ";color:#f7f5ff;font-family:Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center'>"
                + "<div style='padding:28px;max-width:360px'>"
                + "<div style='width:92px;height:92px;margin:0 auto 16px;border-radius:50%;border:2px solid rgba(39,224,208,.45);display:flex;align-items:center;justify-content:center;background:rgba(123,77,255,.25)'>"
                + "<svg width='46' height='46' viewBox='0 0 24 24' fill='none' stroke='#27e0d0' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'><path d='M2.5 8.5a16 16 0 0 1 19 0'/><path d='M5.5 12a11 11 0 0 1 13 0'/><path d='M8.6 15.4a6 6 0 0 1 6.8 0'/><circle cx='12' cy='19' r='1.1' fill='#27e0d0' stroke='none'/><path d='M3 3l18 18' stroke='#ff6b81'/></svg>"
                + "</div>"
                + "<h1 style='font-size:1.25rem;margin:0 0 10px;color:#ffffff'>اینترنت وصل نیست</h1>"
                + "<p style='color:#c0bbe3;font-size:.9rem;line-height:2;margin:0 0 22px'>برای اولین بار باید اینترنت وصل باشد تا ماجراجویی روبو ذخیره شود. بعد از خواندن هر قسمت، می‌توانی بدون اینترنت هم مطالعه کنی.</p>"
                + "<a href='" + startUrl + "' style='display:inline-block;padding:12px 30px;border-radius:15px;background:" + ACCENT_COLOR + ";color:#071b2e;font-weight:bold;text-decoration:none;font-size:.95rem'>تلاش دوباره</a>"
                + "</div></body></html>";
        webView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
    }
}
