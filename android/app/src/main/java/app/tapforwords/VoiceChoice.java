package app.tapforwords;

import android.speech.tts.TextToSpeech;
import java.util.Set;

final class VoiceChoice {

    private VoiceChoice() {}

    /** Network voices and voices not installed stayed silent. */
    static boolean usable(boolean network, Set<String> features) {
        return !network && (features == null || !features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED));
    }
}
