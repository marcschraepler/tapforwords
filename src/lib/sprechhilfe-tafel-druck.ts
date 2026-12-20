import { ordneStart, satzKennung, type OrdnungEintrag } from './sprechhilfe-ordnung';
import { bildVon, type Satzbilder } from './sprechhilfe-saetze';
import type { StandardAenderung } from './sprechhilfe-sicherung';
import { folgeDerTafel, istEigeneKennung, MITGELIEFERTE_IDS } from './sprechhilfe-tafel';
import { STANDARD_START_IDS } from './sprechhilfe-bibliothek';

export interface DruckQuelle {
  wort: string;
  text: string;
  bild?: string;
  stufe?: number;
}
export interface DruckFoto {
  kennung: string;
  wort?: string;
  text: string;
}
export interface DruckKachel {
  kennung: string;
  wort: string;
  satz?: string;
  bild?: string;
  stufe?: number;
  foto?: true;
}

const ohneTrennung = (text: string) => text.replace(/\u00ad/g, '');
const ohnePraefix = (bild: string) => bild.replace(/^bild:/, '');

/** Die Kacheln der Tafel in ihrer Reihenfolge, so wie sie auf dem Papier stehen sollen; Ausgeblendetes und Gelöschtes fehlt. */
export function baueDruck(q: {
  mitgeliefert: Record<string, DruckQuelle>;
  eintrag: OrdnungEintrag;
  saetze: readonly string[];
  satzbilder: Satzbilder;
  fotos: readonly DruckFoto[];
  aenderungen: Record<string, StandardAenderung>;
}): { kacheln: DruckKachel[]; persoenlich: boolean } {
  const eigene = [...q.saetze.map(satzKennung), ...q.fotos.map((f) => f.kennung)];
  const standardAus = MITGELIEFERTE_IDS.filter((k) => !STANDARD_START_IDS.includes(k));
  const { reihenfolge, aus } = ordneStart(MITGELIEFERTE_IDS, eigene, q.eintrag, standardAus);
  const folge = folgeDerTafel(
    reihenfolge.filter((k) => !aus.has(k)),
    istEigeneKennung,
    q.eintrag,
  );
  let persoenlich = false;
  const kacheln = folge.flatMap((kennung): DruckKachel[] => {
    const satz = q.saetze.find((s) => satzKennung(s) === kennung);
    const foto = q.fotos.find((f) => f.kennung === kennung);
    const fest = q.mitgeliefert[kennung];
    const ov = q.aenderungen[kennung];
    if (satz !== undefined || foto || ov) persoenlich = true;
    let wort: string;
    let voll: string;
    let bild: string | undefined;
    if (satz !== undefined) {
      const extra = bildVon(q.satzbilder, satz);
      [wort, voll, bild] = [extra?.w ?? satz, satz, extra?.b];
    } else if (foto) {
      [wort, voll] = [foto.wort || foto.text, foto.text];
    } else if (fest) {
      [wort, voll, bild] = [ov?.w || fest.wort, ov?.s || fest.text, ov?.b !== undefined ? ov.b : fest.bild];
    } else return [];
    wort = ohneTrennung(wort);
    voll = ohneTrennung(voll);
    const bildName = bild ? ohnePraefix(bild) : undefined;
    return [
      {
        kennung,
        wort,
        ...(voll && voll !== wort && { satz: voll }),
        ...(bildName && { bild: bildName }),
        ...(fest?.stufe !== undefined && !bildName && { stufe: fest.stufe }),
        ...(foto && { foto: true as const }),
      },
    ];
  });
  return { kacheln, persoenlich };
}
