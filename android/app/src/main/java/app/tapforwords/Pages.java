package app.tapforwords;

final class Pages {

    private Pages() {}

    /** Path of a page to its index.html; files, the start page and Capacitor internals stay. */
    static String file(String path) {
        if (path == null || path.equals("/") || path.startsWith("/_capacitor")) return path;
        if (path.substring(path.lastIndexOf('/') + 1).contains(".")) return path;
        return (path.endsWith("/") ? path : path + "/") + "index.html";
    }
}
