package app.tapforwords;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class FileTypeTest {

    @Test
    public void waehltDenDialogNachDemDateifeld() {
        assertEquals(FileType.FOTO_MIT_KAMERA, FileType.aus(new String[] { "image/*" }, true));
        assertEquals(FileType.FOTO, FileType.aus(new String[] { "image/*" }, false));
        assertEquals(FileType.SICHERUNG, FileType.aus(new String[] { "application/json", ".json" }, true));
        assertEquals(FileType.SICHERUNG, FileType.aus(new String[] { "application/json,.json" }, true));
        assertEquals(FileType.STANDARD, FileType.aus(new String[] { "" }, true));
        assertEquals(FileType.STANDARD, FileType.aus(null, true));
    }
}
