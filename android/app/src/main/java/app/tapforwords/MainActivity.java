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
        DarstellungPlugin.wende(this);
        registerPlugin(DarstellungPlugin.class);
        registerPlugin(DruckenPlugin.class);
        registerPlugin(SpeichernPlugin.class);
        registerPlugin(SprachausgabePlugin.class);
        // After a restart or from the app list the old return link is still in the intent; the word would appear again.
        Intent start = getIntent();
        boolean alterLink = savedInstanceState != null || (start.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        if (Intent.ACTION_VIEW.equals(start.getAction()) && alterLink) setIntent(new Intent(Intent.ACTION_MAIN));
        super.onCreate(savedInstanceState);
        // Without a WebView, Capacitor only shows its notice.
        if (bridge == null) return;
        if (savedInstanceState == null) Dateiauswahl.leere(this);
        bridge.getWebView().setWebChromeClient(new Dateiauswahl(bridge));
        // The page scales itself (`native/web/schriftgroesse.ts`), otherwise the text would burst out of its boxes.
        bridge.getWebView().getSettings().setTextZoom(100);
        bridge.getWebView().addJavascriptInterface(new Schrift(), "TfwSchrift");
        bridge.setWebViewClient(
            new BridgeWebViewClient(bridge) {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    return super.shouldInterceptRequest(view, mitIndex(request));
                }
            }
        );
    }

    /** The activity persists on a new font size (manifest); the page learns of it only through this. */
    @Override
    public void onConfigurationChanged(Configuration neu) {
        super.onConfigurationChanged(neu);
        if (bridge != null) bridge.getWebView().evaluateJavascript("document.dispatchEvent(new Event('tfw:schrift'))", null);
    }

    private class Schrift {

        @JavascriptInterface
        public float faktor() {
            return getResources().getConfiguration().fontScale;
        }
    }

    /** Capacitor serves the start page for every path without a file extension; Astro has its own index.html per page. */
    private WebResourceRequest mitIndex(WebResourceRequest request) {
        Uri url = request.getUrl();
        String pfad = Seiten.datei(url.getPath());
        if (!Uri.parse(bridge.getLocalUrl()).getHost().equals(url.getHost()) || pfad.equals(url.getPath())) return request;
        Uri neu = url.buildUpon().path(pfad).build();
        return new WebResourceRequest() {
            @Override
            public Uri getUrl() {
                return neu;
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
