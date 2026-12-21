package app.tapforwords;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.MediaStore;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.PickVisualMediaRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebChromeClient;
import java.io.File;
import java.io.IOException;

/** Capacitor bietet die Kamera nur statt der Galerie an und graut Sicherungsdateien ohne bekannten Typ aus. */
public class Dateiauswahl extends BridgeWebChromeClient {

    private final Activity activity;
    private final ActivityResultLauncher<Intent> start;
    private ValueCallback<Uri[]> offen;
    private File aufnahme;

    public Dateiauswahl(Bridge bridge) {
        super(bridge);
        activity = bridge.getActivity();
        start = bridge.getActivity().registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), this::fertig);
    }

    static void leere(Context context) {
        File[] alte = new File(context.getCacheDir(), "aufnahmen").listFiles();
        if (alte != null) for (File datei : alte) datei.delete();
    }

    @Override
    public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> antwort, FileChooserParams params) {
        boolean kamera = activity.getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY);
        Dateiart art = Dateiart.aus(params.getAcceptTypes(), kamera);
        if (art == Dateiart.STANDARD) return super.onShowFileChooser(view, antwort, params);
        // Eine unbeantwortete Anfrage sperrt jede weitere.
        beantworte(null);
        offen = antwort;
        aufnahme = null;
        try {
            start.launch(absicht(art, params));
        } catch (ActivityNotFoundException | IOException fehler) {
            beantworte(null);
        }
        return true;
    }

    private Intent absicht(Dateiart art, FileChooserParams params) throws IOException {
        if (art == Dateiart.SICHERUNG) return new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        // „Foto auswählen“ zeigt direkt die Fotos des Systems, ohne Umweg über Dateien und ohne Berechtigung.
        if (!(art == Dateiart.FOTO_MIT_KAMERA && params.isCaptureEnabled())) return fotoauswahl();
        leere(activity);
        File ordner = new File(activity.getCacheDir(), "aufnahmen");
        ordner.mkdirs();
        aufnahme = File.createTempFile("foto-", ".jpg", ordner);
        Uri ziel = FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", aufnahme);
        Intent kamera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE)
            .putExtra(MediaStore.EXTRA_OUTPUT, ziel)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        kamera.setClipData(ClipData.newRawUri("", ziel));
        return kamera;
    }

    private Intent fotoauswahl() {
        PickVisualMediaRequest nurBilder = new PickVisualMediaRequest.Builder()
            .setMediaType(ActivityResultContracts.PickVisualMedia.ImageOnly.INSTANCE)
            .build();
        return new ActivityResultContracts.PickVisualMedia().createIntent(activity, nurBilder);
    }

    private void fertig(ActivityResult ergebnis) {
        Uri[] dateien = null;
        if (ergebnis.getResultCode() == Activity.RESULT_OK) {
            dateien = FileChooserParams.parseResult(ergebnis.getResultCode(), ergebnis.getData());
            // Die Kamera meldet keine Adresse; das Foto liegt in der vorbereiteten Datei.
            if (dateien == null && aufnahme != null && aufnahme.length() > 0) {
                dateien = new Uri[] { FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", aufnahme) };
            }
        }
        beantworte(dateien);
    }

    private void beantworte(Uri[] dateien) {
        if (offen == null) return;
        ValueCallback<Uri[]> antwort = offen;
        offen = null;
        antwort.onReceiveValue(dateien);
    }
}
