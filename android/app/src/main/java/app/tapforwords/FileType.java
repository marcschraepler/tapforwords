package app.tapforwords;

/** Which selection dialog a file input needs. */
enum FileType {
    FOTO_MIT_KAMERA,
    FOTO,
    SICHERUNG,
    STANDARD;

    static FileType aus(String[] typen, boolean kamera) {
        String alle = typen == null ? "" : String.join(",", typen);
        if (alle.contains("image/*")) return kamera ? FOTO_MIT_KAMERA : FOTO;
        if (alle.contains("application/json")) return SICHERUNG;
        return STANDARD;
    }
}
