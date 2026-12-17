package app.tapforwords;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.provider.DocumentsContract;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Das Teilen-Menü von Android bietet kein Ablegen auf dem Gerät; dafür braucht es den Speicherdialog. */
@CapacitorPlugin(name = "Speichern")
public class SpeichernPlugin extends Plugin {

    private final ExecutorService kopierer = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void speichern(PluginCall call) {
        Intent wahl = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("typ", "application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "tap-for-words"));
        startActivityForResult(call, wahl, "gewaehlt");
    }

    @ActivityCallback
    private void gewaehlt(PluginCall call, ActivityResult ergebnis) {
        if (call == null) return;
        Intent daten = ergebnis.getData();
        if (ergebnis.getResultCode() != Activity.RESULT_OK || daten == null || daten.getData() == null) {
            call.reject("cancelled");
            return;
        }
        String quelle = Uri.parse(call.getString("quelle", "")).getPath();
        Uri ziel = daten.getData();
        kopierer.execute(() -> {
            try {
                kopiere(quelle, ziel);
            } catch (IOException | RuntimeException fehler) {
                loesche(ziel);
                call.reject("write failed", fehler);
                return;
            }
            call.resolve();
        });
    }

    private void kopiere(String quelle, Uri ziel) throws IOException {
        File datei = new File(quelle == null ? "" : quelle).getCanonicalFile();
        File erlaubt = new File(getContext().getCacheDir(), "ausgabe").getCanonicalFile();
        if (!erlaubt.equals(datei.getParentFile())) throw new IOException("source outside export folder");
        try (InputStream ein = new FileInputStream(datei); OutputStream aus = getContext().getContentResolver().openOutputStream(ziel, "wt")) {
            if (aus == null) throw new IOException("no output stream");
            byte[] puffer = new byte[64 * 1024];
            for (int n; (n = ein.read(puffer)) != -1; ) aus.write(puffer, 0, n);
        }
    }

    /** Ein halbes Dokument sähe wie eine gelungene Sicherung aus. */
    private void loesche(Uri ziel) {
        try {
            DocumentsContract.deleteDocument(getContext().getContentResolver(), ziel);
        } catch (Exception ignoriert) {
            // Nicht jeder Speicherort erlaubt das Löschen; gemeldet wird der Schreibfehler.
        }
    }
}
