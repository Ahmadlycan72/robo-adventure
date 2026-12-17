# ماجراجویی روبو — قواعد ProGuard (minify غیرفعال است)
-keep class ir.ahmadlycan.roboadventure.** { *; }
-keepclassmembers class ir.ahmadlycan.roboadventure.MainActivity$RoboBridge {
    @android.webkit.JavascriptInterface <methods>;
}
