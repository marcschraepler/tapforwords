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

/** Android's share sheet offers no saving to the device; the save dialog is needed for that. */
@CapacitorPlugin(name = "Save")
public class SavePlugin extends Plugin {

    private final ExecutorService copier = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void save(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("type", "application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "tap-for-words"));
        startActivityForResult(call, intent, "chosen");
    }

    @ActivityCallback
    private void chosen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            call.reject("cancelled");
            return;
        }
        String source = Uri.parse(call.getString("source", "")).getPath();
        Uri target = data.getData();
        copier.execute(() -> {
            try {
                copy(source, target);
            } catch (IOException | RuntimeException error) {
                deleteTarget(target);
                call.reject("write failed", error);
                return;
            }
            call.resolve();
        });
    }

    private void copy(String source, Uri target) throws IOException {
        File file = new File(source == null ? "" : source).getCanonicalFile();
        File allowed = new File(getContext().getCacheDir(), "ausgabe").getCanonicalFile();
        if (!allowed.equals(file.getParentFile())) throw new IOException("source outside export folder");
        try (InputStream input = new FileInputStream(file); OutputStream output = getContext().getContentResolver().openOutputStream(target, "wt")) {
            if (output == null) throw new IOException("no output stream");
            byte[] buffer = new byte[64 * 1024];
            for (int n; (n = input.read(buffer)) != -1; ) output.write(buffer, 0, n);
        }
    }

    /** Half a document would look like a successful backup. */
    private void deleteTarget(Uri target) {
        try {
            DocumentsContract.deleteDocument(getContext().getContentResolver(), target);
        } catch (Exception ignored) {
            // Not every storage location allows deleting; the write error is what gets reported.
        }
    }
}
