import { trackUmami } from '../umami-track';
import { loadCard } from '../card';
import { customImages, saveCard } from './card';
import { CUSTOM_MAX_COUNT } from '../limits';
import { PHOTO_MAX_COUNT } from '../photos';
import { photoUid, mergeStart, loadOrder, sentenceUid } from '../order';
import { buildBoard, brauchtBoard, unify } from '../board';
import { loadDefaultChanges } from './inventory';
import { addWithReport, loadCustom, loadSentenceImages } from '../sentences';
import { readAppearance, setAppearance } from './appearance';
import { readSize } from './tile-size';
import { buildBackup, checkSpeechChoice, fileName, readBackup, type BackupPhoto, type DefaultChange } from '../backup';
import { allPhotos, refusesFiles, savePhoto } from './photos';
import { allRecordings, saveRecording, uidsOfTiles } from './recordings';
import type { RecordingTexts } from '../recording-texts';
import { staysStored, read, write, STORAGE_KEYS } from './storage';
import { fill, quantities, pageTexts } from './texts';

/** On the iPhone a download lands in “Dateien”, not in Photos; the share menu offers both. */
const iphone = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (!/Android/i.test(navigator.userAgent) && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Native app (Android): there native/web/bridge.ts does the sharing. */
const inApp = (): boolean => 'Capacitor' in globalThis;

/** `false` if the person cancelled the share menu: then report nothing as saved. */
async function partsOrLoad(file: File): Promise<boolean> {
  if ((iphone() || inApp()) && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return false;
      // In the app the download link leads the same way and would fake a success.
      if (inApp()) throw e;
    }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

const asDataUrl = (image: Blob): Promise<string> =>
  new Promise((ok, error) => {
    const reader = new FileReader();
    reader.onload = () => ok(String(reader.result));
    reader.onerror = () => error(reader.error);
    reader.readAsDataURL(image);
  });

/** Without fetch(): data: URLs are not allowed in connect-src. */
function asBlob(dataUrl: string): Blob {
  const [head, data] = dataUrl.split(',');
  const raw = atob(data);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Blob([bytes], { type: head.slice(5, head.indexOf(';')) });
}

/** Save sentences, photos and order as a file and load them again on another device. */
export function backup(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-app-backup]');
  if (!box) return;
  const { t, language } = pageTexts();
  const r = JSON.parse(box.dataset.appRecordingTexts ?? '{}') as Partial<RecordingTexts>;
  const message = box.querySelector<HTMLElement>('[data-app-backup-message]');
  const choice = box.querySelector<HTMLInputElement>('[data-app-backup-file]');
  const notice = box.querySelector<HTMLElement>('[data-app-backup-hint]');
  const notify = (text: string, error = false) => {
    if (notice) notice.hidden = true;
    if (!message) return;
    message.textContent = text;
    message.classList.toggle('app-error', error);
    message.classList.toggle('app-message', !error);
    message.hidden = !text;
  };

  box.querySelector('[data-app-backup-save]')?.addEventListener(
    'click',
    async () => {
      const sentences = loadCustom(read(STORAGE_KEYS.SENTENCES));
      const photos: BackupPhoto[] = [];
      let photosMissing = false;
      // Without IndexedDB there can be no photos; any other error means some are missing.
      const existing = await allPhotos().catch(() => {
        photosMissing = typeof indexedDB !== 'undefined';
        return [];
      });
      for (const f of existing) {
        try {
          photos.push({ id: f.id, text: f.text, erstellt: f.erstellt, bild: await asDataUrl(f.bild), ...(f.wort && { wort: f.wort }) });
        } catch {
          photosMissing = true;
        }
      }
      const recordings: Record<string, string> = {};
      let recordingsMissing = false;
      const tilesThere = uidsOfTiles(sentences, existing.map((f) => f.id));
      for (const { uid, audio } of await allRecordings().catch(() => {
        recordingsMissing = typeof indexedDB !== 'undefined';
        return [];
      })) {
        if (!tilesThere.has(uid)) continue;
        try {
          recordings[uid] = await asDataUrl(audio);
        } catch {
          recordingsMissing = true;
        }
      }
      const recorded = Object.keys(recordings).length;
      const order = loadOrder(read(STORAGE_KEYS.ORDER));
      const ordered = Object.keys(order).length > 0;
      const cardRaw = read(STORAGE_KEYS.APP_CARD);
      const card = cardRaw ? loadCard(cardRaw) : undefined;
      let tiles: Record<string, DefaultChange> = {};
      try {
        const raw = JSON.parse(read(STORAGE_KEYS.TILES) ?? '{}') as unknown;
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) tiles = raw as Record<string, DefaultChange>;
      } catch {
        tiles = {};
      }
      const size = readSize();
      const appearance = readAppearance();
      const speech = checkSpeechChoice({ tempo: read(STORAGE_KEYS.TEMPO), geschlecht: read(STORAGE_KEYS.GENDER), haptik: read(STORAGE_KEYS.HAPTICS) });
      if (sentences.length === 0 && photos.length === 0 && !ordered && !card && Object.keys(tiles).length === 0 && size === 'standard' && appearance === 'system' && Object.keys(speech).length === 0) return notify(photosMissing ? t.backupWithoutPhotos : t.backupEmpty, photosMissing);
      const file = new File([JSON.stringify(buildBackup(sentences, photos, order, new Date(), card, loadSentenceImages(read(STORAGE_KEYS.SENTENCE_IMAGES)), tiles, size, appearance, speech, recordings))], fileName(t.backupFile), { type: 'application/json' });
      try {
        if (!(await partsOrLoad(file))) return;
      } catch {
        trackUmami('sprechhilfe-sicherung-fehler', { grund: 'unknown' });
        return notify(t.backupIncomplete, true);
      }
      const stored = fill(t.backupStored, quantities(t, sentences.length, photos.length, language));
      notify([photosMissing ? t.backupWithoutPhotos : '', recordingsMissing ? r.backupMissing : '', stored, recorded ? fill(r.backupWith ?? '', { n: recorded }) : '', ordered ? t.backupOrderWith : '', card ? t.backupCardWith : ''].filter(Boolean).join(' '), photosMissing || recordingsMissing);
    },
    { signal },
  );

  box.querySelector('[data-app-backup-load]')?.addEventListener(
    'click',
    () => {
      // What loading will do is shown before anything is taken over.
      if (notice) {
        notice.textContent = notice.dataset.text ?? '';
        notice.hidden = false;
        if (message) message.hidden = true;
      }
      choice?.click();
    },
    { signal },
  );

  choice?.addEventListener(
    'change',
    async () => {
      const file = choice.files?.[0];
      choice.value = '';
      if (!file) return;
      const content = readBackup(await file.text().catch(() => ''));
      if (!content) {
        trackUmami('sprechhilfe-wiederherstellung-fehler', { grund: 'format' });
        return notify(t.backupWrong, true);
      }

      let complete = true;
      let filesFailed = false;
      const remember = (key: string, value: unknown): boolean => {
        const ok = write(key, JSON.stringify(value));
        if (!ok) complete = false;
        return ok;
      };

      const sentencesBefore = loadCustom(read(STORAGE_KEYS.SENTENCES));
      const b = addWithReport(sentencesBefore, content.saetze);
      const sentencesNew = b.adopted > 0 && remember(STORAGE_KEYS.SENTENCES, b.liste.slice(0, CUSTOM_MAX_COUNT)) ? b.adopted : 0;

      if (content.satzbilder)
        remember(STORAGE_KEYS.SENTENCE_IMAGES, { ...loadSentenceImages(read(STORAGE_KEYS.SENTENCE_IMAGES)), ...content.satzbilder });

      let photosNew = 0;
      let photosBefore: string[] = [];
      let photosDamaged = content.fotosFehlen === true;
      let withoutSlot = b.noSlot;
      try {
        const inventory = await allPhotos();
        photosBefore = inventory.map((f) => f.id);
        const present = new Set(photosBefore);
        let slot = PHOTO_MAX_COUNT - inventory.length;
        for (const f of content.fotos) {
          if (present.has(f.id)) continue;
          if (slot <= 0) {
            withoutSlot++;
            continue;
          }
          let image: Blob;
          try {
            image = asBlob(f.bild);
          } catch {
            // Skip a damaged photo in the file instead of reporting it as “no space”.
            photosDamaged = true;
            continue;
          }
          await savePhoto({ id: f.id, text: f.text, erstellt: f.erstellt, bild: image, ...(f.wort && { wort: f.wort }) });
          photosNew++;
          slot--;
        }
      } catch (e) {
        trackUmami('sprechhilfe-wiederherstellung-fehler', { grund: (e as { name?: string } | null)?.name === 'QuotaExceededError' ? 'quota' : 'unknown' });
        complete = false;
        filesFailed = true;
      }

      let recordingsNew = 0;
      let recordingsDamaged = content.aufnahmenFehlen === true;
      if (content.aufnahmen) {
        try {
          // One left over without a tile does not count: it must not take the place of the recording in the file.
          const tilesBefore = uidsOfTiles(sentencesBefore, photosBefore);
          const existing = new Set((await allRecordings()).map((x) => x.uid).filter((uid) => tilesBefore.has(uid)));
          const tilesThere = uidsOfTiles(loadCustom(read(STORAGE_KEYS.SENTENCES)), (await allPhotos()).map((f) => f.id));
          for (const [uid, url] of Object.entries(content.aufnahmen)) {
            // A recording already on this device is never replaced by the one from the file.
            if (existing.has(uid) || !tilesThere.has(uid)) continue;
            let audio: Blob;
            try {
              audio = asBlob(url);
            } catch {
              recordingsDamaged = true;
              continue;
            }
            await saveRecording(uid, audio);
            recordingsNew++;
          }
        } catch {
          complete = false;
          filesFailed = true;
        }
      }

      let ordered = Object.keys(content.ordnung).length > 0;
      if (ordered) {
        const local = loadOrder(read(STORAGE_KEYS.ORDER));
        // `start` and `phrases` of the file only flow in via the board; locally they stay as they are.
        const fileBoard = content.ordnung.tafel;
        const other = Object.fromEntries(Object.entries(content.ordnung).filter(([k]) => !['start', 'phrases', 'tafel'].includes(k)));
        const custom = [...content.saetze.map(sentenceUid), ...content.fotos.map((f) => photoUid(f.id))];
        const rawFile =
          fileBoard ??
          (content.ordnung.start || content.ordnung.phrases
            ? buildBoard({ ordnung: content.ordnung, eigene: custom, changed: Object.keys(content.kacheln ?? {}), listView: false })
            : undefined);
        const rawLocal =
          local.tafel ??
          (brauchtBoard(local, []) ? buildBoard({ ordnung: local, eigene: [], changed: Object.keys(loadDefaultChanges()), listView: read(STORAGE_KEYS.VIEW) === 'liste' }) : undefined);
        // If an old arrangement meets a new one, the old one is first turned into the single sequence; two old ones are only transferred by the board.
        const mixed = rawFile && rawLocal && rawFile.fest !== rawLocal.fest;
        const fromFile = mixed ? unify(rawFile, custom, true) : rawFile;
        const localBoard = mixed ? unify(rawLocal, sentencesBefore.map(sentenceUid)) : rawLocal;
        const updated = { ...local, ...other };
        if (fromFile) updated.tafel = localBoard ? mergeStart(localBoard, fromFile) : fromFile;
        else if (localBoard) updated.tafel = localBoard;
        ordered = remember(STORAGE_KEYS.ORDER, updated);
      }

      const cardNew = content.karte ? saveCard(content.karte) : false;
      if (content.karte && !cardNew) complete = false;

      if (content.kacheln) {
        let present: Record<string, DefaultChange> = {};
        try {
          const raw = JSON.parse(read(STORAGE_KEYS.TILES) ?? '{}') as unknown;
          if (raw && typeof raw === 'object' && !Array.isArray(raw)) present = raw as Record<string, DefaultChange>;
        } catch {
          present = {};
        }
        remember(STORAGE_KEYS.TILES, { ...present, ...content.kacheln });
      }

      if (content.groesse && !write(STORAGE_KEYS.TILE_SIZE, content.groesse)) complete = false;
      if (content.darstellung && !setAppearance(content.darstellung)) complete = false;
      const { tempo, geschlecht, haptik } = content.sprechen ?? {};
      if (tempo && !write(STORAGE_KEYS.TEMPO, tempo)) complete = false;
      if (geschlecht && !write(STORAGE_KEYS.GENDER, geschlecht)) complete = false;
      if (haptik && !write(STORAGE_KEYS.HAPTICS, haptik)) complete = false;

      const report = [fill(t.sicherungGeladen, quantities(t, sentencesNew, photosNew, language))];
      if (recordingsNew > 0) report.push(fill(r.backupWith ?? '', { n: recordingsNew }));
      if (withoutSlot > 0) report.push(fill(t.backupWithoutSlot, { n: withoutSlot }));
      if (ordered) report.push(t.sicherungOrdnungGeladen);
      if (cardNew) report.push(t.backupCardLoaded);
      if (photosDamaged) report.push(t.backupWithoutPhotos);
      if (recordingsDamaged) report.push(r.backupMissing ?? '');
      if (!complete) report.unshift(filesFailed && (await refusesFiles()) ? t.privateTab : t.backupIncomplete);
      notify(report.join(' '), !complete || photosDamaged || recordingsDamaged);
      root.dispatchEvent(new CustomEvent('app-mine-new'));
      staysStored();
    },
    { signal },
  );
}

/** ID card page: on the iPhone via the share menu so that “Bild sichern” lands in Photos. */
export function imageSave(root: HTMLElement, signal: AbortSignal): void {
  root.querySelector<HTMLAnchorElement>('[data-app-image-save]')?.addEventListener(
    'click',
    async (e) => {
      if (!(iphone() || inApp()) || !navigator.canShare) return;
      const link = e.currentTarget as HTMLAnchorElement;
      e.preventDefault();
      try {
        const blob = customImages.get(link) ?? (await (await fetch(link.href)).blob());
        await partsOrLoad(new File([blob], link.download || 'ausweis.png', { type: 'image/png' }));
      } catch {
        if (inApp()) document.dispatchEvent(new CustomEvent('app-output-error'));
        else location.href = link.href;
      }
    },
    { signal },
  );
}
