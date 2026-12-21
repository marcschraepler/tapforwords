/** Build for the stores (scripts/native.mjs). Replaced at build time so that the other branch is dropped. */
export const NATIVE: boolean = import.meta.env.PUBLIC_TFW_NATIVE === '1';
