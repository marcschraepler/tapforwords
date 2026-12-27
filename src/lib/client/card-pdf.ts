/**
 * Writes the card as a PDF on the device, without a library and without sending anything anywhere.
 * Every side is a picture of what the preview shows, with an invisible, tagged text layer for screen readers and search.
 * Embedding fonts instead would mean shipping megabytes for Chinese and Cyrillic; the picture keeps every script correct.
 */

import { drawWithin } from './shrink-image';

const PX_PT = 72 / 96;
const MM = 72 / 25.4;
const MARGIN = 14 * MM;
const GAP = 6 * MM;

interface Line {
  el: HTMLElement;
  block: HTMLElement;
  text: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  size: number;
  base: number;
}

interface Side {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  lines: Line[];
  lang: string;
  label: string;
}

const encoder = new TextEncoder();

/** One entry per painted line and text node, in reading order. */
function linesOf(root: HTMLElement, origin: DOMRect): Line[] {
  const out: Line[] = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
    const el = node.parentElement!;
    if (!node.data.trim() || !el.getClientRects().length) continue;
    const block = el.closest<HTMLElement>('p, li, div')!;
    let line: Line | null = null;
    let at = 0;
    for (const char of node.data) {
      range.setStart(node, at);
      range.setEnd(node, (at += char.length));
      const box = [...range.getClientRects()].find((r) => r.width > 0);
      if (!box || char === '\u00ad') continue;
      if (!line || box.top >= line.bottom - 1 || box.left < line.right - box.height)
        out.push((line = { el, block, text: '', left: box.left - origin.left, top: box.top - origin.top, right: box.right, bottom: box.bottom, width: 0, size: 0, base: 0 }));
      line.text += /\s/.test(char) && char !== '\u00a0' ? ' ' : char;
      line.right = box.right;
    }
  }
  for (const line of out) line.width = line.right - origin.left - line.left;
  return out;
}

/** `images`: the loaded tile pictures by address, for the card as a picture; the PDF has none. */
export function paint(card: HTMLElement, dpi: number, images?: ReadonlyMap<string, HTMLImageElement>): Side {
  const outer = card.getBoundingClientRect();
  const k = dpi / 96;
  const lang = card.closest<HTMLElement>('[lang]')!.lang;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(outer.width * k);
  canvas.height = Math.round(outer.height * k);
  const g = canvas.getContext('2d', { alpha: false });
  if (!g) throw new Error('no canvas');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.scale(k, k);
  // Without the language the canvas takes other Chinese glyphs and widths than the page.
  canvas.lang = lang;
  if ('lang' in g) (g as { lang: string }).lang = lang;
  const look = getComputedStyle(card);
  const border = parseFloat(look.borderTopWidth);
  const frame = new Path2D();
  const area = [border / 2, border / 2, outer.width - border, outer.height - border] as const;
  if ('roundRect' in frame) frame.roundRect(...area, parseFloat(look.borderTopLeftRadius) || 0);
  else (frame as Path2D).rect(...area);
  g.save();
  g.clip(frame);
  for (const el of card.querySelectorAll<HTMLElement>('*')) {
    if (!el.getClientRects().length) continue;
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const [x, y] = [box.left - outer.left, box.top - outer.top];
    if (!/^rgba\(.*, 0\)$|transparent/.test(style.backgroundColor)) {
      g.fillStyle = style.backgroundColor;
      g.fillRect(x, y, box.width, box.height);
    }
    const [top, bottom] = [parseFloat(style.borderTopWidth), parseFloat(style.borderBottomWidth)];
    g.fillStyle = style.borderBottomColor;
    if (bottom) g.fillRect(x, y + box.height - bottom, box.width, bottom);
    g.fillStyle = style.borderTopColor;
    if (top) g.fillRect(x, y, box.width, top);
    const image = el.matches('.app-image') ? images?.get(el.querySelector('image')?.getAttribute('href') ?? '') : undefined;
    if (image) drawWithin(g, image, x, y, box.width, box.height);
    if (el.tagName === 'LI' && !images?.has(el.querySelector('.app-image image')?.getAttribute('href') ?? '')) {
      const size = parseFloat(style.fontSize);
      g.fillStyle = style.color;
      g.beginPath();
      g.arc(x + size * 0.17, y + size * 0.62, size * 0.17, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
  const lines = linesOf(card, outer);
  g.textBaseline = 'alphabetic';
  for (const line of lines) {
    const style = getComputedStyle(line.el);
    g.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ('letterSpacing' in g) g.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
    g.fillStyle = style.color;
    g.globalAlpha = Number(style.opacity);
    line.size = parseFloat(style.fontSize);
    const measure = g.measureText(line.text);
    line.base = line.top + (measure.fontBoundingBoxAscent ?? line.size * 0.93);
    g.save();
    g.translate(line.left, line.base);
    g.scale(measure.width ? line.width / measure.width : 1, 1);
    g.fillText(line.text, 0, 0);
    g.restore();
    g.globalAlpha = 1;
  }
  if (border) {
    g.lineWidth = border;
    g.strokeStyle = look.borderTopColor;
    g.stroke(frame);
  }
  return { canvas, w: outer.width * PX_PT, h: outer.height * PX_PT, lines, lang, label: card.getAttribute('aria-label') ?? '' };
}

const deflate = async (bytes: Uint8Array<ArrayBuffer>) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

async function picture(canvas: HTMLCanvasElement): Promise<[string, Uint8Array]> {
  const { width, height } = canvas;
  const head = `/Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/DeviceRGB/BitsPerComponent 8`;
  // iOS before 16.4 cannot compress; a JPEG brings its own compression.
  if (typeof CompressionStream === 'undefined') return [`${head}/Filter/DCTDecode`, Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]), (c) => c.charCodeAt(0))];
  const pixels = canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
  const row = width * 3 + 1;
  const out = new Uint8Array(row * height);
  // PNG filter “up”: rows of a card repeat, which makes the file many times smaller.
  for (let y = 0; y < height; y++) {
    out[y * row] = 2;
    for (let x = 0; x < width; x++)
      for (let c = 0; c < 3; c++) {
        const i = (y * width + x) * 4 + c;
        out[y * row + 1 + x * 3 + c] = pixels[i] - (y ? pixels[i - width * 4] : 0);
      }
  }
  return [`${head}/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 3/Columns ${width}>>`, await deflate(out)];
}

const num = (x: number) => String(Math.round(x * 1000) / 1000);
const hex = (n: number) => n.toString(16).padStart(4, '0').toUpperCase();
const utf16 = (s: string) => Array.from({ length: s.length }, (_, i) => hex(s.charCodeAt(i))).join('');
const string = (s: string) => `<FEFF${utf16(s)}>`;
const refs = (ids: number[]) => ids.map((id) => `${id} 0 R`).join(' ');
/** Only letters and hyphens reach the file as a PDF name string. */
const langEntry = (lang: string) => `/Lang(${lang.replace(/[^\w-]/g, '')})`;

/** Letter where printers hold it, A4 everywhere else; the card has the same size on both. */
export const paperSize = (locales: readonly string[]): [number, number] =>
  /-(?:US|CA|MX|PH|CL|CO|VE)\b/i.test(locales[0] ?? '') ? [612, 792] : [210 * MM, 297 * MM];

/** Wallet: front and back side by side for folding. Large: below each other, further pages as needed. */
export function arrange(sizes: { w: number; h: number }[], large: boolean, [width, height]: [number, number]): { page: number; x: number; top: number }[] {
  if (!large) {
    let x = (width - sizes.reduce((sum, s) => sum + s.w, 0)) / 2;
    return sizes.map((s) => ({ page: 0, x: (x += s.w) - s.w, top: height - MARGIN }));
  }
  let page = 0;
  let top = height - MARGIN;
  return sizes.map((s) => {
    if (top - s.h < MARGIN && top < height - MARGIN) {
      page++;
      top = height - MARGIN;
    }
    const place = { page, x: (width - s.w) / 2, top };
    top -= s.h + GAP;
    return place;
  });
}

async function write(sides: Side[], large: boolean, lang: string, title: string): Promise<Blob> {
  const paper = paperSize(navigator.languages ?? [navigator.language]);
  const places = arrange(sides, large, paper);
  const objects: [string, Uint8Array | undefined][] = [];
  const add = (body = '', stream?: Uint8Array) => objects.push([body, stream]);
  const set = (id: number, body: string) => (objects[id - 1] = [body, undefined]);
  const catalog = add();
  const pages = add();
  const root = add();
  const parents = add();
  const font = add();
  const pageIds = Array.from({ length: Math.max(...places.map((p) => p.page)) + 1 }, () => add());
  const contents = pageIds.map(() => '');
  const pictures = pageIds.map(() => '');
  const owners: number[][] = pageIds.map(() => []);
  const sections: number[] = [];
  const chars = [...new Set([' ', ...sides.flatMap((s) => s.lines.flatMap((l) => [...l.text]))])];
  const code = new Map(chars.map((c, i) => [c, hex(i + 1)]));

  for (const [i, side] of sides.entries()) {
    const { page, x, top } = places[i];
    const [dict, data] = await picture(side.canvas);
    // iOS keeps the memory of a canvas until it is shrunk.
    side.canvas.width = side.canvas.height = 0;
    pictures[page] += `/I${i} ${add(dict, data)} 0 R`;
    contents[page] += `/Artifact BMC q ${num(side.w)} 0 0 ${num(side.h)} ${num(x)} ${num(top - side.h)} cm /I${i} Do Q EMC\n`;
    const section = add();
    sections.push(section);
    const kids: number[] = [];
    let list: { id: number; items: number[] } | null = null;
    const blocks: Line[][] = [];
    for (const line of side.lines) {
      const last = blocks.at(-1);
      if (last?.[0].block === line.block) last.push(line);
      else blocks.push([line]);
    }
    for (const lines of blocks) {
      const { block } = lines[0];
      const mark = owners[page].length;
      const isItem = block.tagName === 'LI';
      const tag = isItem ? 'LBody' : block.classList.contains('skd-title') ? 'H1' : 'P';
      const own = block.lang && block.lang !== side.lang ? langEntry(block.lang) : '';
      contents[page] += `/${tag}<</MCID ${mark}>>BDC BT 3 Tr\n`;
      lines.forEach((line, j) => {
        const wrapped = j < lines.length - 1 && !/\s$/.test(line.text) && !/[\u3000-\u9fff\uff00-\uffef]$/.test(line.text);
        const stretch = (line.width / (0.5 * line.size * [...line.text].length)) * 100;
        contents[page] += `${num(stretch)} Tz 1 0 0 1 ${num(x + line.left * PX_PT)} ${num(top - line.base * PX_PT)} Tm\n`;
        contents[page] += `/T ${num(line.size * PX_PT)} Tf <${[...line.text, ...(wrapped ? [' '] : [])].map((c) => code.get(c)).join('')}> Tj\n`;
      });
      contents[page] += 'ET EMC\n';
      if (isItem) {
        if (!list) kids.push((list = { id: add(), items: [] }).id);
        const item = add();
        const body = add(`/Type/StructElem/S/LBody/P ${item} 0 R/Pg ${pageIds[page]} 0 R${own}/K ${mark}`);
        set(item, `/Type/StructElem/S/LI/P ${list.id} 0 R/K[${body} 0 R]`);
        list.items.push(item);
        set(list.id, `/Type/StructElem/S/L/P ${section} 0 R/K[${refs(list.items)}]`);
        owners[page].push(body);
      } else {
        list = null;
        const id = add(`/Type/StructElem/S/${tag}/P ${section} 0 R/Pg ${pageIds[page]} 0 R${own}/K ${mark}`);
        kids.push(id);
        owners[page].push(id);
      }
    }
    set(section, `/Type/StructElem/S/Sect/P ${root} 0 R${langEntry(side.lang)}/T${string(side.label)}/K[${refs(kids)}]`);
  }

  // A font without a file is allowed because this text is never painted; every character has its own two-byte code.
  const groups = Array.from({ length: Math.ceil(chars.length / 100) }, (_, i) => chars.slice(i * 100, i * 100 + 100));
  const map = [
    '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def /CMapName/Adobe-Identity-UCS def /CMapType 2 def',
    '1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange',
    ...groups.map((group) => `${group.length} beginbfchar\n${group.map((c) => `<${code.get(c)}> <${utf16(c)}>`).join('\n')}\nendbfchar`),
    'endcmap CMapName currentdict/CMap defineresource pop end end',
  ].join('\n');
  const unicode = add('', encoder.encode(map));
  const descriptor = add('/Type/FontDescriptor/FontName/Helvetica/Flags 32/FontBBox[0 -200 1000 800]/ItalicAngle 0/Ascent 800/Descent -200/CapHeight 700/StemV 80');
  const glyphs = add(`/Type/Font/Subtype/CIDFontType2/BaseFont/Helvetica/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${descriptor} 0 R/DW 500/CIDToGIDMap/Identity`);
  set(font, `/Type/Font/Subtype/Type0/BaseFont/Helvetica/Encoding/Identity-H/DescendantFonts[${glyphs} 0 R]/ToUnicode ${unicode} 0 R`);

  pageIds.forEach((id, i) => {
    const stream = add('', encoder.encode(contents[i]));
    set(id, `/Type/Page/Parent ${pages} 0 R/MediaBox[0 0 ${num(paper[0])} ${num(paper[1])}]/Contents ${stream} 0 R/StructParents ${i}/Tabs/S/Resources<</XObject<<${pictures[i]}>>/Font<</T ${font} 0 R>>>>`);
  });
  // No scaling when printing: the card has to keep the size of a bank card.
  set(catalog, `/Type/Catalog/Pages ${pages} 0 R${langEntry(lang)}/MarkInfo<</Marked true>>/StructTreeRoot ${root} 0 R/ViewerPreferences<</DisplayDocTitle true/PrintScaling/None>>`);
  set(pages, `/Type/Pages/Kids[${refs(pageIds)}]/Count ${pageIds.length}`);
  set(root, `/Type/StructTreeRoot/K[${refs(sections)}]/ParentTree ${parents} 0 R/ParentTreeNextKey ${pageIds.length}`);
  set(parents, `/Nums[${owners.map((ids, i) => `${i}[${refs(ids)}]`).join(' ')}]`);
  const info = add(`/Title${string(title)}/Creator(Tap for Words)`);

  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let position = 0;
  const push = (data: string | Uint8Array) => {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    parts.push(bytes);
    position += bytes.length;
  };
  push('%PDF-1.7\n');
  push(new Uint8Array([37, 226, 227, 207, 211, 10]));
  objects.forEach(([body, stream], i) => {
    offsets.push(position);
    if (!stream) return push(`${i + 1} 0 obj<<${body}>>endobj\n`);
    push(`${i + 1} 0 obj<<${body}/Length ${stream.length}>>stream\n`);
    push(stream);
    push('\nendstream endobj\n');
  });
  const start = position;
  push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`);
  push(`trailer<</Size ${objects.length + 1}/Root ${catalog} 0 R/Info ${info} 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

/** `cards` are the visible sides of the preview. The file name stays general: it must not say whose card it is. */
export async function cardPdf(cards: HTMLElement[], large: boolean, lang: string, fileName: string): Promise<File> {
  const box = cards[0]?.closest<HTMLElement>('.skd-wrap');
  if (!box) throw new Error('no card');
  // The preview is scaled to the screen; the copy is laid out in the size of the paper.
  const copy = box.cloneNode(false) as HTMLElement;
  copy.removeAttribute('data-app-card-print');
  copy.setAttribute('aria-hidden', 'true');
  copy.style.cssText += ';position:fixed;left:-300mm;top:0;width:172mm;display:block;hyphens:manual';
  const sides = cards.map((card) => {
    const holder = document.createElement('div');
    holder.lang = card.closest<HTMLElement>('[lang]')!.lang;
    const side = card.cloneNode(true) as HTMLElement;
    side.style.cssText = large ? 'width:170mm;max-width:none;zoom:1' : 'width:86mm;max-width:none;zoom:1';
    holder.append(side);
    copy.append(holder);
    return side;
  });
  box.after(copy);
  try {
    // 300 dpi for the large card: iOS refuses canvases above 16.7 million pixels.
    const painted = sides.map((side) => paint(side, large ? 300 : 600));
    return new File([await write(painted, large, lang, painted[0].label)], fileName, { type: 'application/pdf' });
  } finally {
    copy.remove();
  }
}
