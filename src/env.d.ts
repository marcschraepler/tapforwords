/// <reference types="astro/client" />

declare module 'espeak-ng';

declare const __BUILD_ID__: string;

interface Window {
  __withoutAnalytics?: boolean;
  /** Asked before the page router on “back”, see BaseLayout. */
  appBackFirst?: { run?: (e: PopStateEvent) => void };
}
