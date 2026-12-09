/// <reference types="astro/client" />

declare module 'espeak-ng';

interface UmamiTracker {
  track: (event: string, data?: Record<string, unknown>) => void;
}

interface Window {
  umami?: UmamiTracker;
  __ohneAnalytics?: boolean;
}
