package app.tapforwords;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class PagesTest {

    @Test
    public void seitenFuehrenZurEigenenDatei() {
        assertEquals("/de/write/index.html", Pages.file("/de/write/"));
        assertEquals("/de/write/index.html", Pages.file("/de/write"));
        assertEquals("/", Pages.file("/"));
        assertEquals("/_astro/a.js", Pages.file("/_astro/a.js"));
        assertEquals("/_capacitor_file_/x", Pages.file("/_capacitor_file_/x"));
    }
}
