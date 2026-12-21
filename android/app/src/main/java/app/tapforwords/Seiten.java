package app.tapforwords;

final class Seiten {

    private Seiten() {}

    /** Path of a page to its index.html; files, the start page and Capacitor internals stay. */
    static String datei(String pfad) {
        if (pfad == null || pfad.equals("/") || pfad.startsWith("/_capacitor")) return pfad;
        if (pfad.substring(pfad.lastIndexOf('/') + 1).contains(".")) return pfad;
        return (pfad.endsWith("/") ? pfad : pfad + "/") + "index.html";
    }
}
