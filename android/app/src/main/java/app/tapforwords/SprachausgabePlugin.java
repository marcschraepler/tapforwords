package app.tapforwords;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Ersetzt die im Android-WebView fehlende Sprachausgabe. Meldet nur, was der Dienst wirklich tut. */
@CapacitorPlugin(name = "Sprachausgabe")
public class SprachausgabePlugin extends Plugin {

    private final Handler haupt = new Handler(Looper.getMainLooper());
    private final AudioManager.OnAudioFocusChangeListener fokusWechsel = aenderung -> {
        if (aenderung == AudioManager.AUDIOFOCUS_LOSS || aenderung == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) haupt.post(this::brich);
    };
    private final AudioAttributes attribute = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build();

    private TextToSpeech tts;
    private String dienst;
    private int lauf;
    private boolean fertig;
    private boolean nutzbar;
    private String laufend;
    private AudioFocusRequest fokus;

    @Override
    public void load() {
        haupt.post(this::starte);
    }

    private void starte() {
        if (tts != null) tts.shutdown();
        fertig = false;
        nutzbar = false;
        final int meiner = ++lauf;
        // Scheitert der Dienst, ruft Android den Listener noch im Konstruktor auf; erst danach ist `tts` gesetzt.
        tts = new TextToSpeech(getContext(), status -> haupt.post(() -> {
            if (meiner != lauf) return;
            fertig = true;
            nutzbar = status == TextToSpeech.SUCCESS;
            if (nutzbar) richteEin();
            notifyListeners("bereit", new JSObject());
        }));
        dienst = tts.getDefaultEngine();
    }

    private void richteEin() {
        tts.setAudioAttributes(attribute);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String id) {
                melde(id, "beginn");
            }

            @Override
            public void onDone(String id) {
                melde(id, "ende");
            }

            @Override
            public void onError(String id) {
                melde(id, "fehler");
            }

            @Override
            public void onStop(String id, boolean unterbrochen) {
                melde(id, "gestoppt");
            }
        });
    }

    private void melde(String id, String art) {
        haupt.post(() -> {
            if (!art.equals("beginn") && id.equals(laufend)) {
                laufend = null;
                gibFokusFrei();
            }
            notifyListeners("sprache", new JSObject().put("id", id).put("art", art));
        });
    }

    private void brich() {
        if (nutzbar) tts.stop();
    }

    @PluginMethod
    public void stimmen(PluginCall call) {
        haupt.post(() -> {
            JSArray liste = new JSArray();
            for (Voice v : nutzbareStimmen()) {
                liste.put(new JSObject().put("id", v.getName()).put("sprache", v.getLocale().toLanguageTag()).put("qualitaet", v.getQuality()));
            }
            call.resolve(new JSObject().put("bereit", fertig).put("stimmen", liste));
        });
    }

    @PluginMethod
    public void sprechen(PluginCall call) {
        haupt.post(() -> sprich(call));
    }

    @PluginMethod
    public void stoppen(PluginCall call) {
        haupt.post(() -> {
            laufend = null;
            brich();
            gibFokusFrei();
            call.resolve();
        });
    }

    private void sprich(PluginCall call) {
        String id = call.getString("id");
        String text = call.getString("text");
        if (id == null || text == null) {
            call.reject("invalid");
            return;
        }
        if (!nutzbar) {
            call.reject("not ready");
            return;
        }
        if (text.length() > TextToSpeech.getMaxSpeechInputLength()) {
            call.reject("too long");
            return;
        }
        if (!waehle(call.getString("stimme"), call.getString("sprache", "de-DE"))) {
            call.reject("no voice");
            return;
        }
        tts.setSpeechRate(call.getFloat("tempo", 1f));
        laufend = id;
        holeFokus();
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) {
            laufend = null;
            gibFokusFrei();
            call.reject("rejected");
            return;
        }
        call.resolve();
    }

    private boolean waehle(String name, String sprache) {
        for (Voice v : nutzbareStimmen()) {
            if (v.getName().equals(name) && tts.setVoice(v) != TextToSpeech.ERROR) return true;
        }
        return tts.setLanguage(Locale.forLanguageTag(sprache)) >= TextToSpeech.LANG_AVAILABLE;
    }

    private List<Voice> nutzbareStimmen() {
        List<Voice> liste = new ArrayList<>();
        if (!nutzbar) return liste;
        Set<Voice> alle;
        try {
            // Manche Dienste werfen hier oder liefern null.
            alle = tts.getVoices();
        } catch (RuntimeException fehler) {
            return liste;
        }
        if (alle == null) return liste;
        for (Voice v : alle) {
            if (Stimmwahl.nutzbar(v.isNetworkConnectionRequired(), v.getFeatures())) liste.add(v);
        }
        liste.sort((a, b) -> a.getQuality() != b.getQuality() ? b.getQuality() - a.getQuality() : a.getName().compareTo(b.getName()));
        return liste;
    }

    @SuppressWarnings("deprecation")
    private void holeFokus() {
        AudioManager ton = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            fokus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(attribute)
                .setOnAudioFocusChangeListener(fokusWechsel)
                .build();
            ton.requestAudioFocus(fokus);
        } else {
            ton.requestAudioFocus(fokusWechsel, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
        }
    }

    @SuppressWarnings("deprecation")
    private void gibFokusFrei() {
        AudioManager ton = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (fokus != null) ton.abandonAudioFocusRequest(fokus);
            fokus = null;
        } else {
            ton.abandonAudioFocus(fokusWechsel);
        }
    }

    /** Nach dem Wechsel in die Einstellungen kann der Dienst oder die Stimmenliste ein anderer sein. */
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        haupt.post(() -> {
            if (tts == null) return;
            if (fertig && (!nutzbar || !java.util.Objects.equals(tts.getDefaultEngine(), dienst))) starte();
            else if (fertig) notifyListeners("bereit", new JSObject());
        });
    }

    @Override
    protected void handleOnDestroy() {
        lauf++;
        haupt.post(() -> {
            if (tts == null) return;
            tts.stop();
            tts.shutdown();
            gibFokusFrei();
            tts = null;
            nutzbar = false;
        });
        super.handleOnDestroy();
    }
}
