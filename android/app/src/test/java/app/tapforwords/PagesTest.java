package app.tapforwords;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class PagesTest {

    @Test
    public void seitenFuehrenZurEigenenDatei() {
        assertEquals("/de/write/index.html", Pages.datei("/de/write/"));
        assertEquals("/de/write/index.html", Pages.datei("/de/write"));
        assertEquals("/", Pages.datei("/"));
        assertEquals("/_astro/a.js", Pages.datei("/_astro/a.js"));
        assertEquals("/_capacitor_file_/x", Pages.datei("/_capacitor_file_/x"));
    }
}
