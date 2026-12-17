package app.tapforwords;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import android.speech.tts.TextToSpeech;
import java.util.Collections;
import org.junit.Test;

public class StimmwahlTest {

    @Test
    public void nurInstallierteStimmenOhneNetz() {
        assertTrue(Stimmwahl.nutzbar(false, Collections.emptySet()));
        assertTrue(Stimmwahl.nutzbar(false, null));
        assertFalse(Stimmwahl.nutzbar(true, Collections.emptySet()));
        assertFalse(Stimmwahl.nutzbar(false, Collections.singleton(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)));
    }
}
