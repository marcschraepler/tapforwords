package app.tapforwords;

final class Seiten {

    private Seiten() {}

    /** Pfad einer Seite auf ihre index.html; Dateien, die Startseite und Capacitor-Interna bleiben. */
    static String datei(String pfad) {
        if (pfad == null || pfad.equals("/") || pfad.startsWith("/_capacitor")) return pfad;
        if (pfad.substring(pfad.lastIndexOf('/') + 1).contains(".")) return pfad;
        return (pfad.endsWith("/") ? pfad : pfad + "/") + "index.html";
    }
}
