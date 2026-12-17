package app.tapforwords;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** Das Teilen-Menü von Android bietet kein Ablegen auf dem Gerät; dafür braucht es den Speicherdialog. */
@CapacitorPlugin(name = "Speichern")
public class SpeichernPlugin extends Plugin {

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
        try (
            InputStream ein = new FileInputStream(quelle);
            OutputStream aus = getContext().getContentResolver().openOutputStream(daten.getData(), "wt")
        ) {
            byte[] puffer = new byte[64 * 1024];
            for (int n; (n = ein.read(puffer)) != -1; ) aus.write(puffer, 0, n);
        } catch (IOException | RuntimeException fehler) {
            call.reject("write failed", fehler instanceof Exception ? (Exception) fehler : null);
            return;
        }
        call.resolve();
    }
}
