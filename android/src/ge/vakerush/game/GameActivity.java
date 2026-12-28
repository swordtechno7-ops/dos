package ge.vakerush.game;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** Runs the offline game page full screen. The app has no internet permission. */
public class GameActivity extends Activity {
 // Google reserves this host for pages that an app serves to itself.
 static final String HOST = "appassets.androidplatform.net";
 static final String HOME = "https://" + HOST + "/index.html";
 WebView web;

 /** Lets the page know that it runs inside the app. */
 public static class App {
  @JavascriptInterface public String platform() { return "android"; }
 }

 class Pages extends WebViewClient {
  @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
   Uri uri = request.getUrl();
   if (!HOST.equals(uri.getHost())) return null;
   try {
    if ("/index.html".equals(uri.getPath()))
     return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
   } catch (IOException ignored) { }
   return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
  }
  // Newer Android versions pass their request on to this form.
  @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
   return leave(Uri.parse(url));
  }
 }

 /** Payment and credit links open in the browser. */
 boolean leave(Uri uri) {
  if (HOST.equals(uri.getHost())) return false;
  if ("https".equals(uri.getScheme()))
   try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (RuntimeException ignored) { }
  return true;
 }

 @Override protected void onCreate(Bundle saved) {
  super.onCreate(saved);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  if (Build.VERSION.SDK_INT >= 28) try {
   // Draw beside the camera cut-out: LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES.
   WindowManager.LayoutParams p = getWindow().getAttributes();
   WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, 1);
   getWindow().setAttributes(p);
  } catch (ReflectiveOperationException ignored) { }
  web = new WebView(this);
  web.setBackgroundColor(Color.BLACK);
  web.setOverScrollMode(View.OVER_SCROLL_NEVER);
  web.setVerticalScrollBarEnabled(false);
  web.setHorizontalScrollBarEnabled(false);
  WebSettings s = web.getSettings();
  s.setJavaScriptEnabled(true);
  s.setDomStorageEnabled(true);
  s.setMediaPlaybackRequiresUserGesture(false);
  s.setAllowFileAccess(false);
  s.setAllowContentAccess(false);
  s.setTextZoom(100);
  web.addJavascriptInterface(new App(), "VakeApp");
  web.setWebViewClient(new Pages());
  setContentView(web);
  web.loadUrl(HOME);
 }

 @Override public void onWindowFocusChanged(boolean focused) {
  super.onWindowFocusChanged(focused);
  if (focused) getWindow().getDecorView().setSystemUiVisibility(
   View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
   | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
 }

 @Override public void onBackPressed() {
  web.evaluateJavascript("typeof phoneBack==='function'&&phoneBack()", new ValueCallback<String>() {
   @Override public void onReceiveValue(String handled) { if (!"true".equals(handled)) finish(); }
  });
 }

 @Override protected void onPause() { web.onPause(); web.pauseTimers(); super.onPause(); }
 @Override protected void onResume() { super.onResume(); web.resumeTimers(); web.onResume(); }
 @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
