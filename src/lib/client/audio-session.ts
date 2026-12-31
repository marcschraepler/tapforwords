/** One microphone, one user: whoever takes it ends the use before, so that dictation and recording never listen at the same time. */
type Release = () => void | Promise<void>;

let holder: Release | null = null;
/** The one before may hang, for example on an open permission question; it must not hold up the next one for long. */
const PATIENCE = 1500;

/** Resolves once the microphone is free; the function it returns gives it back. `release` is called if somebody else takes it. */
export async function takeMicrophone(release: Release): Promise<() => void> {
  const before = holder;
  holder = release;
  if (before) await Promise.race([Promise.resolve(before()).catch(() => undefined), new Promise((done) => setTimeout(done, PATIENCE))]);
  return () => {
    if (holder === release) holder = null;
  };
}
