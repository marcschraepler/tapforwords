package app.tapforwords;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Drucken")
public class DruckenPlugin extends Plugin {

    @PluginMethod
    public void drucken(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            PrintManager druck = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            // Erledigt heißt: Der Druckdialog ist offen; was danach geschieht, meldet Android nicht.
            if (druck == null) {
                call.reject("unavailable");
                return;
            }
            try {
                druck.print("Tap for Words", getBridge().getWebView().createPrintDocumentAdapter("Tap for Words"), new PrintAttributes.Builder().build());
            } catch (RuntimeException fehler) {
                call.reject("print failed", fehler);
                return;
            }
            call.resolve();
        });
    }
}
