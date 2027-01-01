/** Every worker has its own server: the simulated outages are a state of the server, not of the page. */
/** E2E_WORKERS: more workers than the machine likes, to find tests that only fail under load. */
export const WORKERS = Number(process.env.E2E_WORKERS) || (process.env.CI ? 2 : 4);
export const webPort = (worker: number) => 4173 + worker * 2;
export const nativePort = (worker: number) => webPort(worker) + 1;
export const previewPort = (worker: number) => 4273 + worker;
