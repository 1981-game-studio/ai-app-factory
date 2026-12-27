# WebView can look up JavaScript bridge members by their annotated names.
# UnitKit currently uses local HTML only; keep this narrow rule for future bridges.
-keepattributes RuntimeVisibleAnnotations,AnnotationDefault
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
# Google Mobile Ads and UMP supply their own consumer rules. Do not blanket-keep SDKs.
