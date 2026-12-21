package app.tapforwords;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import android.speech.tts.TextToSpeech;
import java.util.Collections;
import org.junit.Test;

public class VoiceChoiceTest {

    @Test
    public void nurInstallierteStimmenOhneNetz() {
        assertTrue(VoiceChoice.nutzbar(false, Collections.emptySet()));
        assertTrue(VoiceChoice.nutzbar(false, null));
        assertFalse(VoiceChoice.nutzbar(true, Collections.emptySet()));
        assertFalse(VoiceChoice.nutzbar(false, Collections.singleton(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)));
    }
}
