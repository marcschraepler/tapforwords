package app.tapforwords;

import android.speech.tts.TextToSpeech;
import java.util.Set;

final class Stimmwahl {

    private Stimmwahl() {}

    /** Netzstimmen und nicht installierte Stimmen blieben ohne Ton. */
    static boolean nutzbar(boolean netz, Set<String> merkmale) {
        return !netz && (merkmale == null || !merkmale.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED));
    }
}
