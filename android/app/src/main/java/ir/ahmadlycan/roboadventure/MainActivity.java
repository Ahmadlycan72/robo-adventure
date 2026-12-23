package ir.ahmadlycan.roboadventure;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * ماجراجویی روبو — نسخهٔ آزمایشی دو فصل (APK تست).
 *
 * - محتوای کامل نسخهٔ آزمایشی (فصل اول، فصل دوم و مأموریت اول) داخل assets/www
 *   همراه APK است و از طریق یک مبدأ HTTPS محلی (roboapp.local) و
 *   shouldInterceptRequest به WebView داده می‌شود؛ بدون وابستگی به وب‌سایت زنده.
 * - تنها درخواست‌های بیرونی مجاز، درخواست‌های حساب Supabase هستند که از
 *   fetch انجام می‌شوند و به شبکه منتقل می‌شوند؛ ناوبری به هر دامنهٔ بیرونی
 *   در WebView مسدود است.
 * - Service Worker سرو نمی‌شود تا محتوای محلی همیشه از داخل APK خوانده شود و
 *   در قطعی اینترنت یا حالت آفلاین اختلالی ایجاد نشود.
 * - پل JavaScript فقط دو تابع امن دارد: خروج از برنامه و نسخهٔ برنامه.
 */
public class MainActivity extends Activity {

    private static final String BG_COLOR = "#08071D";
    private static final String ACCENT_COLOR = "#27E0D0";
    private static final long SPLASH_MAX_MS = 15000L;
    private static final String ASSET_ROOT = "www";

    private WebView webView;
    private ProgressBar progressBar;
    private FrameLayout rootLayout;
    private View splashView;
    private String startUrl;
    private String allowedHost;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        startUrl = getString(R.string.start_url);
        allowedHost = getString(R.string.allowed_host).toLowerCase(Locale.ROOT);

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
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!isLocalAssetUri(uri)) return null;
                return serveLocalAsset(uri);
            }

            @SuppressWarnings("deprecation")
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                Uri uri = Uri.parse(url);
                if (!isLocalAssetUri(uri)) return null;
                return serveLocalAsset(uri);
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

    /** فقط صفحه‌های محلی خود برنامه داخل WebView باز می‌شوند؛ لینک بیرونی اصلاً باز نمی‌شود. */
    private boolean handleUri(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if ("about".equals(scheme) || "data".equals(scheme) || "blob".equals(scheme)) {
            return false;
        }
        if ("https".equals(scheme) && isLocalAssetUri(uri)) {
            return false;
        }
        Toast.makeText(this, "این لینک در برنامه باز نمی‌شود", Toast.LENGTH_SHORT).show();
        return true;
    }

    private boolean isLocalAssetUri(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        return "https".equals(scheme) && host.equals(allowedHost);
    }

    /** فایل درخواستی را از assets/www داخل APK برمی‌گرداند. */
    private WebResourceResponse serveLocalAsset(Uri uri) {
        String path = uri.getPath();
        if (path == null || path.isEmpty() || "/".equals(path)) {
            path = "/index.html";
        } else if (path.endsWith("/")) {
            path = path + "index.html";
        }
        String rel = path.startsWith("/") ? path.substring(1) : path;
        if (rel.indexOf('\0') >= 0 || rel.indexOf('\\') >= 0) return notFound();
        for (String segment : rel.split("/")) {
            if ("..".equals(segment) || ".".equals(segment)) return notFound();
        }
        /* Service Worker در APK تست فعال نمی‌شود؛ همهٔ فایل‌ها محلی و همیشه در دسترس‌اند. */
        if ("sw.js".equalsIgnoreCase(rel)) return notFound();

        String mime = mimeFor(rel);
        String encoding = isTextMime(mime) ? "UTF-8" : null;
        try {
            InputStream stream = getAssets().open(ASSET_ROOT + "/" + rel);
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-cache");
            headers.put("X-Content-Type-Options", "nosniff");
            return new WebResourceResponse(mime, encoding, 200, "OK", headers, stream);
        } catch (IOException error) {
            return notFound();
        }
    }

    private WebResourceResponse notFound() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse(
                "text/plain",
                "UTF-8",
                404,
                "Not Found",
                headers,
                new ByteArrayInputStream("Not found".getBytes(StandardCharsets.UTF_8)));
    }

    private static boolean isTextMime(String mime) {
        return mime.startsWith("text/")
                || "application/javascript".equals(mime)
                || "application/json".equals(mime)
                || "application/manifest+json".equals(mime)
                || "image/svg+xml".equals(mime);
    }

    private static String mimeFor(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".js")) return "application/javascript";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".webmanifest")) return "application/manifest+json";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".ttf")) return "font/ttf";
        if (lower.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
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

    /** صفحهٔ جایگزین فارسی اگر به هر دلیلی محتوای داخلی APK بارگذاری نشد. */
    private void showOfflinePage() {
        String html = "<!doctype html><html lang='fa' dir='rtl'><head><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width, initial-scale=1'></head>"
                + "<body style='margin:0;background:" + BG_COLOR + ";color:#f7f5ff;font-family:Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center'>"
                + "<div style='padding:28px;max-width:360px'>"
                + "<h1 style='font-size:1.25rem;margin:0 0 10px;color:#ffffff'>محتوای برنامه بارگذاری نشد</h1>"
                + "<p style='color:#c0bbe3;font-size:.9rem;line-height:2;margin:0 0 22px'>محتوای نسخهٔ آزمایشی داخل خود برنامه است و به اینترنت نیاز ندارد. لطفاً دوباره تلاش کن.</p>"
                + "<a href='" + startUrl + "' style='display:inline-block;padding:12px 30px;border-radius:15px;background:" + ACCENT_COLOR + ";color:#071b2e;font-weight:bold;text-decoration:none;font-size:.95rem'>تلاش دوباره</a>"
                + "</div></body></html>";
        webView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
    }
}
