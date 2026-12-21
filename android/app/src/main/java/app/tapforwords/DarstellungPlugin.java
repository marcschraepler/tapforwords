package app.tapforwords;

import android.content.Context;
import android.content.SharedPreferences;
import androidx.appcompat.app.AppCompatDelegate;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Dialogs, keyboard and `prefers-color-scheme` follow the choice in the app. It is also stored here because the window exists before the page. */
@CapacitorPlugin(name = "Darstellung")
public class DarstellungPlugin extends Plugin {

    private static final String SCHLUESSEL = "darstellung";

    private static SharedPreferences ablage(Context context) {
        return context.getSharedPreferences(SCHLUESSEL, Context.MODE_PRIVATE);
    }

    static void wende(Context context) {
        AppCompatDelegate.setDefaultNightMode(modus(ablage(context).getString(SCHLUESSEL, "hell")));
    }

    static int modus(String wahl) {
        if ("dunkel".equals(wahl)) return AppCompatDelegate.MODE_NIGHT_YES;
        if ("system".equals(wahl)) return AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM;
        return AppCompatDelegate.MODE_NIGHT_NO;
    }

    @PluginMethod
    public void setze(PluginCall call) {
        ablage(getContext()).edit().putString(SCHLUESSEL, call.getString("wahl", "hell")).apply();
        getActivity().runOnUiThread(() -> {
            wende(getContext());
            call.resolve();
        });
    }
}
