package app.tapforwords;

import android.content.Context;
import android.content.SharedPreferences;
import androidx.appcompat.app.AppCompatDelegate;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Dialogs, keyboard and `prefers-color-scheme` follow the choice in the app. It is also stored here because the window exists before the page. */
@CapacitorPlugin(name = "Appearance")
public class AppearancePlugin extends Plugin {

    private static final String KEY = "darstellung";

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences(KEY, Context.MODE_PRIVATE);
    }

    static void applySaved(Context context) {
        AppCompatDelegate.setDefaultNightMode(nightMode(preferences(context).getString(KEY, "hell")));
    }

    static int nightMode(String choice) {
        if ("dunkel".equals(choice)) return AppCompatDelegate.MODE_NIGHT_YES;
        if ("system".equals(choice)) return AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM;
        return AppCompatDelegate.MODE_NIGHT_NO;
    }

    @PluginMethod
    public void set(PluginCall call) {
        preferences(getContext()).edit().putString(KEY, call.getString("choice", "hell")).apply();
        getActivity().runOnUiThread(() -> {
            applySaved(getContext());
            call.resolve();
        });
    }
}
