/** Every worker has its own server: the simulated outages are a state of the server, not of the page. */
export const WORKERS = process.env.CI ? 2 : 4;
export const webPort = (worker: number) => 4173 + worker * 2;
export const nativePort = (worker: number) => webPort(worker) + 1;
