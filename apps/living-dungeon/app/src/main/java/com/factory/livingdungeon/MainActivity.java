package com.factory.livingdungeon;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
public final class MainActivity extends Activity {
 private WebView web;
 @SuppressLint("SetJavaScriptEnabled")
 @Override public void onCreate(Bundle state) {
 super.onCreate(state); web=new WebView(this); WebSettings s=web.getSettings();
 s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
 s.setBlockNetworkLoads(true); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
 web.setWebViewClient(new WebViewClient(){@Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}});
 web.setWebChromeClient(new WebChromeClient());
 setContentView(web); web.loadUrl("file:///android_asset/index.html");
 }
 @Override protected void onPause(){super.onPause();if(web!=null){web.evaluateJavascript("window.pauseGame && window.pauseGame()",null);web.onPause();}}
 @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
 @Override protected void onDestroy(){if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
