package app.tapforwords;

/** Welchen Auswahldialog ein Dateifeld braucht. */
enum Dateiart {
    FOTO_MIT_KAMERA,
    FOTO,
    SICHERUNG,
    STANDARD;

    static Dateiart aus(String[] typen, boolean kamera) {
        String alle = typen == null ? "" : String.join(",", typen);
        if (alle.contains("image/*")) return kamera ? FOTO_MIT_KAMERA : FOTO;
        if (alle.contains("application/json")) return SICHERUNG;
        return STANDARD;
    }
}
