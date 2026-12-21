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

/** Replaces the speech output missing in Android WebView. Reports only what the service really does. */
@CapacitorPlugin(name = "SpeechOutput")
public class SpeechPlugin extends Plugin {

    private final Handler main = new Handler(Looper.getMainLooper());
    private final AudioManager.OnAudioFocusChangeListener focusChange = change -> {
        if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) main.post(this::interrupt);
    };
    private final AudioAttributes attributes = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build();

    private TextToSpeech tts;
    private String engine;
    private int generation;
    private boolean initialised;
    private boolean usable;
    private String current;
    private AudioFocusRequest focus;

    @Override
    public void load() {
        main.post(this::start);
    }

    private void start() {
        if (tts != null) tts.shutdown();
        initialised = false;
        usable = false;
        final int mine = ++generation;
        // If the service fails, Android calls the listener while still in the constructor; `tts` is set only afterwards.
        tts = new TextToSpeech(getContext(), status -> main.post(() -> {
            if (mine != generation) return;
            initialised = true;
            usable = status == TextToSpeech.SUCCESS;
            if (usable) configure();
            notifyListeners("ready", new JSObject());
        }));
        engine = tts.getDefaultEngine();
    }

    private void configure() {
        tts.setAudioAttributes(attributes);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String id) {
                report(id, "begin");
            }

            @Override
            public void onDone(String id) {
                report(id, "end");
            }

            @Override
            public void onError(String id) {
                report(id, "error");
            }

            @Override
            public void onStop(String id, boolean interrupted) {
                report(id, "stopped");
            }
        });
    }

    private void report(String id, String kind) {
        main.post(() -> {
            if (!kind.equals("begin") && id.equals(current)) {
                current = null;
                releaseFocus();
            }
            notifyListeners("speech", new JSObject().put("id", id).put("kind", kind));
        });
    }

    private void interrupt() {
        if (usable) tts.stop();
    }

    @PluginMethod
    public void voices(PluginCall call) {
        main.post(() -> {
            JSArray list = new JSArray();
            for (Voice v : usableVoices()) {
                list.put(new JSObject().put("id", v.getName()).put("language", v.getLocale().toLanguageTag()).put("quality", v.getQuality()));
            }
            call.resolve(new JSObject().put("ready", initialised).put("voices", list));
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        main.post(() -> speakNow(call));
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> {
            current = null;
            interrupt();
            releaseFocus();
            call.resolve();
        });
    }

    private void speakNow(PluginCall call) {
        String id = call.getString("id");
        String text = call.getString("text");
        if (id == null || text == null) {
            call.reject("invalid");
            return;
        }
        if (!usable) {
            call.reject("not ready");
            return;
        }
        if (text.length() > TextToSpeech.getMaxSpeechInputLength()) {
            call.reject("too long");
            return;
        }
        if (!select(call.getString("voice"), call.getString("language", "de-DE"))) {
            call.reject("no voice");
            return;
        }
        tts.setSpeechRate(call.getFloat("tempo", 1f));
        current = id;
        requestFocus();
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) {
            current = null;
            releaseFocus();
            call.reject("rejected");
            return;
        }
        call.resolve();
    }

    private boolean select(String name, String sprache) {
        for (Voice v : usableVoices()) {
            if (v.getName().equals(name) && tts.setVoice(v) != TextToSpeech.ERROR) return true;
        }
        return tts.setLanguage(Locale.forLanguageTag(sprache)) >= TextToSpeech.LANG_AVAILABLE;
    }

    private List<Voice> usableVoices() {
        List<Voice> list = new ArrayList<>();
        if (!usable) return list;
        Set<Voice> all;
        try {
            // Some services throw here or return null.
            all = tts.getVoices();
        } catch (RuntimeException fehler) {
            return list;
        }
        if (all == null) return list;
        for (Voice v : all) {
            if (VoiceChoice.usable(v.isNetworkConnectionRequired(), v.getFeatures())) list.add(v);
        }
        list.sort((a, b) -> a.getQuality() != b.getQuality() ? b.getQuality() - a.getQuality() : a.getName().compareTo(b.getName()));
        return list;
    }

    @SuppressWarnings("deprecation")
    private void requestFocus() {
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(attributes)
                .setOnAudioFocusChangeListener(focusChange)
                .build();
            audio.requestAudioFocus(focus);
        } else {
            audio.requestAudioFocus(focusChange, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
        }
    }

    @SuppressWarnings("deprecation")
    private void releaseFocus() {
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (focus != null) audio.abandonAudioFocusRequest(focus);
            focus = null;
        } else {
            audio.abandonAudioFocus(focusChange);
        }
    }

    /** After a switch to the settings, the service or the voice list may be a different one. */
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        main.post(() -> {
            if (tts == null) return;
            if (initialised && (!usable || !java.util.Objects.equals(tts.getDefaultEngine(), engine))) start();
            else if (initialised) notifyListeners("ready", new JSObject());
        });
    }

    @Override
    protected void handleOnDestroy() {
        generation++;
        main.post(() -> {
            if (tts == null) return;
            tts.stop();
            tts.shutdown();
            releaseFocus();
            tts = null;
            usable = false;
        });
        super.handleOnDestroy();
    }
}
