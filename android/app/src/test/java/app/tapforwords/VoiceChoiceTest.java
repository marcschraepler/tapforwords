package app.tapforwords;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import android.speech.tts.TextToSpeech;
import java.util.Collections;
import org.junit.Test;

public class VoiceChoiceTest {

    @Test
    public void onlyInstalledVoicesWithoutNetwork() {
        assertTrue(VoiceChoice.usable(false, Collections.emptySet()));
        assertTrue(VoiceChoice.usable(false, null));
        assertFalse(VoiceChoice.usable(true, Collections.emptySet()));
        assertFalse(VoiceChoice.usable(false, Collections.singleton(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)));
    }
}
