package app.tapforwords;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognitionSupport;
import android.speech.RecognitionSupportCallback;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import androidx.annotation.NonNull;
import androidx.annotation.RequiresApi;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

/**
 * Turns speech into text on the device only. The ordinary recognizer (`createSpeechRecognizer`) may use a server and is
 * therefore never used, not even as a fallback: without a local service dictation is not offered.
 */
@CapacitorPlugin(name = "Dictation", permissions = @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO }))
public class DictationPlugin extends Plugin {

    /** A wish only: people with aphasia pause longer between words than services expect. */
    private static final int PAUSE_MS = 4000;

    private final Handler main = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    private String session;
    private boolean stopping;

    private boolean local() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext());
    }

    private Intent intent(String locale) {
        return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale)
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
            .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, PAUSE_MS)
            .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, PAUSE_MS);
    }

    @PluginMethod
    public void availability(PluginCall call) {
        main.post(() -> {
            if (!local()) answer(call, "unavailable");
            else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) askForLanguage(call);
            // Android 12 cannot be asked for its languages; a missing one is reported on the first attempt.
            else answer(call, "available");
        });
    }

    @RequiresApi(Build.VERSION_CODES.TIRAMISU)
    private void askForLanguage(PluginCall call) {
        String locale = call.getString("locale", "");
        SpeechRecognizer asked;
        try {
            asked = SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext());
        } catch (UnsupportedOperationException e) {
            answer(call, "unavailable");
            return;
        }
        asked.checkRecognitionSupport(
            intent(locale),
            main::post,
            new RecognitionSupportCallback() {
                @Override
                public void onSupportResult(@NonNull RecognitionSupport support) {
                    asked.destroy();
                    boolean installed = support.getInstalledOnDeviceLanguages().stream().anyMatch(l -> l.replace('_', '-').equalsIgnoreCase(locale));
                    answer(call, installed ? "available" : "missing-language");
                }

                @Override
                public void onError(int error) {
                    asked.destroy();
                    answer(call, error == SpeechRecognizer.ERROR_CANNOT_CHECK_SUPPORT ? "available" : "unavailable");
                }
            }
        );
    }

    private void answer(PluginCall call, String state) {
        boolean denied = state.equals("available") && getPermissionState("microphone") == PermissionState.DENIED;
        call.resolve(new JSObject().put("state", denied ? "permission-denied" : state));
    }

    @PluginMethod
    public void start(PluginCall call) {
        main.post(() -> {
            end();
            if (!local()) {
                call.reject("unavailable");
                return;
            }
            session = call.getString("sessionId", "");
            stopping = false;
            if (getPermissionState("microphone") == PermissionState.GRANTED) listen(call);
            else requestPermissionForAlias("microphone", call, "permitted");
        });
    }

    @PermissionCallback
    private void permitted(PluginCall call) {
        main.post(() -> {
            if (session == null || !session.equals(call.getString("sessionId", ""))) call.reject("cancelled");
            else if (getPermissionState("microphone") == PermissionState.GRANTED) listen(call);
            else refuse(call, "denied");
        });
    }

    private void refuse(PluginCall call, String code) {
        end();
        call.reject(code);
    }

    private void listen(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            refuse(call, "unavailable");
            return;
        }
        try {
            recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext());
            recognizer.setRecognitionListener(new Listener(session));
            recognizer.startListening(intent(call.getString("locale", "")));
            call.resolve();
        } catch (UnsupportedOperationException | SecurityException e) {
            refuse(call, "unavailable");
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> {
            if (session != null && session.equals(call.getString("sessionId"))) {
                stopping = true;
                if (recognizer != null) recognizer.stopListening();
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        main.post(() -> {
            if (session != null && session.equals(call.getString("sessionId"))) end();
            call.resolve();
        });
    }

    private void end() {
        session = null;
        if (recognizer == null) return;
        recognizer.cancel();
        recognizer.destroy();
        recognizer = null;
    }

    /** Not already on pause: the question about the microphone pauses the app too. */
    @Override
    protected void handleOnStop() {
        end();
    }

    @Override
    protected void handleOnDestroy() {
        end();
    }

    private static String code(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "nothing";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "denied";
            case SpeechRecognizer.ERROR_AUDIO:
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "busy";
            case SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED:
            case SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE:
                return "language";
            default:
                return "unavailable";
        }
    }

    /** Knows its dictation, so that a late report never reaches the next one. */
    private class Listener implements RecognitionListener {

        private final String id;

        Listener(String id) {
            this.id = id;
        }

        private boolean current() {
            return id.equals(session);
        }

        private void report(String kind, String key, String value) {
            JSObject data = new JSObject().put("sessionId", id).put("kind", kind);
            if (key != null) data.put(key, value);
            notifyListeners("dictation", data);
        }

        private String best(Bundle results) {
            ArrayList<String> texts = results == null ? null : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            return texts == null || texts.isEmpty() || texts.get(0) == null ? "" : texts.get(0);
        }

        @Override
        public void onReadyForSpeech(Bundle params) {
            if (current()) report("started", null, null);
        }

        @Override
        public void onPartialResults(Bundle results) {
            String text = best(results);
            if (current() && !text.isEmpty()) report("partial", "text", text);
        }

        @Override
        public void onResults(Bundle results) {
            if (!current()) return;
            end();
            report("final", "text", best(results));
            report("ended", null, null);
        }

        @Override
        public void onError(int error) {
            if (!current()) return;
            boolean asked = stopping;
            end();
            if (asked) report("ended", null, null);
            else report("error", "code", code(error));
        }

        @Override
        public void onBeginningOfSpeech() {}

        @Override
        public void onRmsChanged(float level) {}

        @Override
        public void onBufferReceived(byte[] buffer) {}

        @Override
        public void onEndOfSpeech() {}

        @Override
        public void onEvent(int type, Bundle params) {}
    }
}
