package app.tapforwords;

import android.speech.tts.TextToSpeech;
import java.util.Set;

final class VoiceChoice {

    private VoiceChoice() {}

    /** Network voices and voices not installed stayed silent. */
    static boolean nutzbar(boolean netz, Set<String> merkmale) {
        return !netz && (merkmale == null || !merkmale.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED));
    }
}
