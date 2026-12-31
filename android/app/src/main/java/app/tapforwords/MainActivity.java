package app.tapforwords;

import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.util.Map;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        AppearancePlugin.applySaved(this);
        registerPlugin(AppearancePlugin.class);
        registerPlugin(DictationPlugin.class);
        registerPlugin(PrintPlugin.class);
        registerPlugin(SavePlugin.class);
        registerPlugin(SpeechPlugin.class);
        // After a restart or from the app list the old return link is still in the intent; the word would appear again.
        Intent start = getIntent();
        boolean staleLink = savedInstanceState != null || (start.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        if (Intent.ACTION_VIEW.equals(start.getAction()) && staleLink) setIntent(new Intent(Intent.ACTION_MAIN));
        super.onCreate(savedInstanceState);
        // Without a WebView, Capacitor only shows its notice.
        if (bridge == null) return;
        if (savedInstanceState == null) FilePicker.clear(this);
        bridge.getWebView().setWebChromeClient(new FilePicker(bridge));
        // The page scales itself (`native/web/font-size.ts`), otherwise the text would burst out of its boxes.
        bridge.getWebView().getSettings().setTextZoom(100);
        bridge.getWebView().addJavascriptInterface(new FontScale(), "TfwFont");
        bridge.setWebViewClient(
            new BridgeWebViewClient(bridge) {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    return super.shouldInterceptRequest(view, withIndex(request));
                }
            }
        );
    }

    /** The activity persists on a new font size (manifest); the page learns of it only through this. */
    @Override
    public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        if (bridge != null) bridge.getWebView().evaluateJavascript("document.dispatchEvent(new Event('tfw:font'))", null);
    }

    private class FontScale {

        @JavascriptInterface
        public float factor() {
            return getResources().getConfiguration().fontScale;
        }
    }

    /** Capacitor serves the start page for every path without a file extension; Astro has its own index.html per page. */
    private WebResourceRequest withIndex(WebResourceRequest request) {
        Uri url = request.getUrl();
        String path = Pages.file(url.getPath());
        if (!Uri.parse(bridge.getLocalUrl()).getHost().equals(url.getHost()) || path.equals(url.getPath())) return request;
        Uri rewritten = url.buildUpon().path(path).build();
        return new WebResourceRequest() {
            @Override
            public Uri getUrl() {
                return rewritten;
            }

            @Override
            public boolean isForMainFrame() {
                return request.isForMainFrame();
            }

            @Override
            public boolean isRedirect() {
                return request.isRedirect();
            }

            @Override
            public boolean hasGesture() {
                return request.hasGesture();
            }

            @Override
            public String getMethod() {
                return request.getMethod();
            }

            @Override
            public Map<String, String> getRequestHeaders() {
                return request.getRequestHeaders();
            }
        };
    }
}
