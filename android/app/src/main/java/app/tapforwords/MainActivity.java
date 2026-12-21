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
        // Nach Neustart oder aus der App-Liste liegt der alte Rücklink noch im Intent; das Wort erschiene erneut.
        Intent start = getIntent();
        boolean alterLink = savedInstanceState != null || (start.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        if (Intent.ACTION_VIEW.equals(start.getAction()) && alterLink) setIntent(new Intent(Intent.ACTION_MAIN));
        super.onCreate(savedInstanceState);
        // Ohne WebView zeigt Capacitor nur seinen Hinweis.
        if (bridge == null) return;
        if (savedInstanceState == null) Dateiauswahl.leere(this);
        bridge.getWebView().setWebChromeClient(new Dateiauswahl(bridge));
        // Die Seite skaliert selbst (`native/web/schriftgroesse.ts`), sonst bräche die Schrift aus ihren Flächen.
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

    /** Die Activity bleibt bei neuer Schriftgröße bestehen (Manifest); die Seite erfährt es nur hierüber. */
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

    /** Capacitor liefert für jeden Pfad ohne Dateiendung die Startseite; Astro hat je Seite eine eigene index.html. */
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
