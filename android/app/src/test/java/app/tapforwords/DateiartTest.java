package app.tapforwords;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class DateiartTest {

    @Test
    public void waehltDenDialogNachDemDateifeld() {
        assertEquals(Dateiart.FOTO_MIT_KAMERA, Dateiart.aus(new String[] { "image/*" }, true));
        assertEquals(Dateiart.FOTO, Dateiart.aus(new String[] { "image/*" }, false));
        assertEquals(Dateiart.SICHERUNG, Dateiart.aus(new String[] { "application/json", ".json" }, true));
        assertEquals(Dateiart.SICHERUNG, Dateiart.aus(new String[] { "application/json,.json" }, true));
        assertEquals(Dateiart.STANDARD, Dateiart.aus(new String[] { "" }, true));
        assertEquals(Dateiart.STANDARD, Dateiart.aus(null, true));
    }
}
