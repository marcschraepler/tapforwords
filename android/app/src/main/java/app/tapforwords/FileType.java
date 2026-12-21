package app.tapforwords;

/** Which selection dialog a file input needs. */
enum FileType {
    PHOTO_WITH_CAMERA,
    PHOTO,
    BACKUP,
    STANDARD;

    static FileType of(String[] types, boolean camera) {
        String all = types == null ? "" : String.join(",", types);
        if (all.contains("image/*")) return camera ? PHOTO_WITH_CAMERA : PHOTO;
        if (all.contains("application/json")) return BACKUP;
        return STANDARD;
    }
}
