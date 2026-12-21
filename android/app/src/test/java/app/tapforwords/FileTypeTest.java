package app.tapforwords;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class FileTypeTest {

    @Test
    public void waehltDenDialogNachDemDateifeld() {
        assertEquals(FileType.PHOTO_WITH_CAMERA, FileType.of(new String[] { "image/*" }, true));
        assertEquals(FileType.PHOTO, FileType.of(new String[] { "image/*" }, false));
        assertEquals(FileType.BACKUP, FileType.of(new String[] { "application/json", ".json" }, true));
        assertEquals(FileType.BACKUP, FileType.of(new String[] { "application/json,.json" }, true));
        assertEquals(FileType.STANDARD, FileType.of(new String[] { "" }, true));
        assertEquals(FileType.STANDARD, FileType.of(null, true));
    }
}
