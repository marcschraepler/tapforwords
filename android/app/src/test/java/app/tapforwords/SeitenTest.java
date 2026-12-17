package app.tapforwords;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class SeitenTest {

    @Test
    public void seitenFuehrenZurEigenenDatei() {
        assertEquals("/de/write/index.html", Seiten.datei("/de/write/"));
        assertEquals("/de/write/index.html", Seiten.datei("/de/write"));
        assertEquals("/", Seiten.datei("/"));
        assertEquals("/_astro/a.js", Seiten.datei("/_astro/a.js"));
        assertEquals("/_capacitor_file_/x", Seiten.datei("/_capacitor_file_/x"));
    }
}
