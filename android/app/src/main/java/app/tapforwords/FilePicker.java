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

/** Capacitor offers the camera only instead of the gallery and greys out backup files without a known type. */
public class FilePicker extends BridgeWebChromeClient {

    private final Activity activity;
    private final ActivityResultLauncher<Intent> start;
    private ValueCallback<Uri[]> pending;
    private File capture;

    public FilePicker(Bridge bridge) {
        super(bridge);
        activity = bridge.getActivity();
        start = bridge.getActivity().registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), this::finished);
    }

    static void clear(Context context) {
        File[] old = new File(context.getCacheDir(), "aufnahmen").listFiles();
        if (old != null) for (File file : old) file.delete();
    }

    @Override
    public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
        boolean camera = activity.getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY);
        FileType type = FileType.of(params.getAcceptTypes(), camera);
        if (type == FileType.STANDARD) return super.onShowFileChooser(view, callback, params);
        // An unanswered request blocks every further one.
        answer(null);
        pending = callback;
        capture = null;
        try {
            start.launch(intentFor(type, params));
        } catch (ActivityNotFoundException | IOException error) {
            answer(null);
        }
        return true;
    }

    private Intent intentFor(FileType type, FileChooserParams params) throws IOException {
        if (type == FileType.BACKUP) return new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        // „Foto auswählen“ shows the system photos directly, without a detour via files and without a permission.
        if (!(type == FileType.PHOTO_WITH_CAMERA && params.isCaptureEnabled())) return photoPicker();
        clear(activity);
        File folder = new File(activity.getCacheDir(), "aufnahmen");
        folder.mkdirs();
        capture = File.createTempFile("foto-", ".jpg", folder);
        Uri target = FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", capture);
        Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE)
            .putExtra(MediaStore.EXTRA_OUTPUT, target)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        camera.setClipData(ClipData.newRawUri("", target));
        return camera;
    }

    private Intent photoPicker() {
        PickVisualMediaRequest imagesOnly = new PickVisualMediaRequest.Builder()
            .setMediaType(ActivityResultContracts.PickVisualMedia.ImageOnly.INSTANCE)
            .build();
        return new ActivityResultContracts.PickVisualMedia().createIntent(activity, imagesOnly);
    }

    private void finished(ActivityResult result) {
        Uri[] files = null;
        if (result.getResultCode() == Activity.RESULT_OK) {
            files = FileChooserParams.parseResult(result.getResultCode(), result.getData());
            // The camera returns no address; the photo is in the prepared file.
            if (files == null && capture != null && capture.length() > 0) {
                files = new Uri[] { FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", capture) };
            }
        }
        answer(files);
    }

    private void answer(Uri[] files) {
        if (pending == null) return;
        ValueCallback<Uri[]> callback = pending;
        pending = null;
        callback.onReceiveValue(files);
    }
}
