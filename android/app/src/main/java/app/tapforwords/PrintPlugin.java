package app.tapforwords;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Print")
public class PrintPlugin extends Plugin {

    @PluginMethod
    public void print(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            PrintManager manager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            // Done means: the print dialog is open; Android does not report what happens afterwards.
            if (manager == null) {
                call.reject("unavailable");
                return;
            }
            try {
                manager.print("Tap for Words", getBridge().getWebView().createPrintDocumentAdapter("Tap for Words"), new PrintAttributes.Builder().build());
            } catch (RuntimeException error) {
                call.reject("print failed", error);
                return;
            }
            call.resolve();
        });
    }
}
