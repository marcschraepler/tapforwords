import type { CDPSession, Page } from '@playwright/test';

export interface View {
  width: number;
  height: number;
  /** Root font size in percent, as with enlarged text in the browser. */
  text?: number;
  dark?: boolean;
  /** “Larger text” in the settings, on top of `text`. */
  larger?: boolean;
  /** A wide font, as on Linux and many Android phones; the fonts of the Mac need less room. */
  wide?: boolean;
  /** The font the app brings along: what Android and Linux show, and a little wider than the fonts of Apple. */
  inter?: boolean;
}

/** Smallest height and width of a control. The design system asks for 48 px; 44 is the limit of the Human Interface Guidelines. */
const TARGET = 44;
/** Average width of a bold letter in em for `wide`: Verdana plus some reserve. */
const WIDE_WIDTH = 0.64;

/**
 * Looks for layout faults by geometry instead of comparing screenshots: no reference images, nothing to renew after an
 * intended change, the same result on every system. Checks what is on top: the open dialog, otherwise the page.
 */
export const layoutFaults = (page: Page): Promise<string[]> =>
  page.evaluate((target) => {
    const CONTROLS = 'a[href], button, input:not([type="hidden"], [type="file"]), select, textarea, summary, [role="radio"], [role="switch"], [role="button"]';
    const layer = [...document.querySelectorAll<HTMLElement>('dialog[open]')].at(-1) ?? document.body;
    const faults = new Set<string>();
    const name = (e: Element) => {
      const text = (e.getAttribute('aria-label') ?? e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
      const mark = e.getAttributeNames().find((a) => a.startsWith('data-app-')) ?? e.classList[0] ?? '';
      return `<${e.tagName.toLowerCase()} ${mark}> “${text}”`;
    };
    const parents = (e: Element | null) => {
      const list: HTMLElement[] = [];
      for (let p = e; p; p = p.parentElement) list.push(p as HTMLElement);
      return list;
    };
    const onlyForScreenReaders = (e: Element) => parents(e).some((p) => p.clientWidth <= 1 && p.clientHeight <= 1 && getComputedStyle(p).overflow !== 'visible');
    const shown = (e: Element) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[inert]') && !onlyForScreenReaders(e);

    const root = document.scrollingElement!;
    if (root.scrollWidth > innerWidth + 1) faults.add(`page is ${root.scrollWidth - innerWidth} px too wide`);

    const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    /** Longest word that must stay whole: docs/ios-hig-audit-and-design-system.md, section 43. */
    const whole = parseFloat(getComputedStyle(document.documentElement).fontSize) <= 24 ? 15 : document.documentElement.hasAttribute('data-wide-font') ? 0 : 10;
    const pen = document.createElement('canvas').getContext('2d')!;
    const screenWidth = (document.querySelector('.app')?.clientWidth ?? innerWidth) - 48;
    /** The run without spaces around this place, for example “https://tapforwords.app/de”. */
    const inAddress = (text: string, at: number) => /[@/]|\p{L}\.\p{L}/u.test(/\S*$/.exec(text.slice(0, at))![0] + /^\S*/.exec(text.slice(at))![0]);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const holder = node.parentElement!;
      if (!node.nodeValue!.trim() || holder.closest('script, style, textarea, select, svg, noscript') || !shown(holder)) continue;
      range.selectNodeContents(node);
      const lines = [...range.getClientRects()].filter((r) => r.width > 0);
      if (!lines.length) continue;
      const left = Math.min(...lines.map((r) => r.left));
      const right = Math.max(...lines.map((r) => r.right));
      const top = Math.min(...lines.map((r) => r.top));
      const bottom = Math.max(...lines.map((r) => r.bottom));
      // Hyphenation needs two lines for a word; three mean that only single letters fit side by side.
      // Chinese has no spaces: a run of characters is not a word and may break anywhere.
      for (const word of node.nodeValue!.matchAll(/(?:(?!\p{Script=Han})[\p{L}\u00ad]|(?<=\p{Script=Cyrillic})[’ʼ](?=\p{Script=Cyrillic})){3,}/gu)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const pieces = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size;
        if (word[0].length < 15 && pieces > 2) faults.add(`word torn apart: ${name(holder)}`);
        // Only longer words may be hyphenated. A marked place (\u00ad) and an address may break, and so may a
        // word that is wider than the whole screen at enlarged text.
        else if (pieces > 1 && word[0].length <= whole && !word[0].includes('\u00ad') && !inAddress(node.nodeValue!, word.index)) {
          pen.font = getComputedStyle(holder).font;
          if (pen.measureText(word[0]).width < screenWidth) faults.add(`word broken: “${word[0]}” in ${name(holder)}`);
        }
      }
      if (left < -1 || right > innerWidth + 1) faults.add(`text leaves the screen: ${name(holder)}`);
      for (const p of parents(holder)) {
        const style = getComputedStyle(p);
        const box = p.getBoundingClientRect();
        if (style.overflowX !== 'visible' && style.display !== 'inline' && (left < box.left - 1.5 || right > box.right + 1.5)) faults.add(`text cut at the side: ${name(holder)}`);
        // Line boxes are taller than the letters; a quarter of the font size is empty.
        const slack = parseFloat(getComputedStyle(holder).fontSize) / 4;
        // A limited number of lines ends in „…“ on purpose; the whole sentence is in the large view.
        if (style.webkitLineClamp !== 'none') break;
        if (['hidden', 'clip'].includes(style.overflowY) && style.display !== 'inline' && (top < box.top - slack || bottom > box.bottom + slack)) faults.add(`text cut in height: ${name(holder)}`);
        if (['auto', 'scroll'].includes(style.overflowY) || style.position === 'fixed' || p === layer) break;
      }
    }

    const controls = [...layer.querySelectorAll<HTMLElement>(CONTROLS)].filter((e) => shown(e) && getComputedStyle(e).pointerEvents !== 'none');
    /** A checkbox or radio is tapped through its label. */
    const area = (e: HTMLElement) => (e instanceof HTMLInputElement && ['checkbox', 'radio'].includes(e.type) && e.labels?.[0]) || e;
    /** What moves together when scrolling. A bar that stays in place may lie over what scrolls under it. */
    const plane = (e: Element) => parents(e).find((p) => ['fixed', 'sticky'].includes(getComputedStyle(p).position)) ?? layer;
    /** Links within a line of text follow the text; WCAG 2.5.8 exempts them. */
    const inText = (e: HTMLElement) => e.tagName === 'A' && ['inline', 'inline-block'].includes(getComputedStyle(e).display) && [...e.parentElement!.childNodes].some((n) => n !== e && n.textContent!.trim());

    controls.forEach((e, i) => {
      const a = area(e);
      const r = a.getBoundingClientRect();
      if (!inText(e) && (r.width < target - 0.5 || r.height < target - 0.5)) faults.add(`control only ${Math.round(r.width)} × ${Math.round(r.height)} px: ${name(e)}`);
      for (const other of controls.slice(i + 1)) {
        const b = area(other);
        if (a === b || a.contains(b) || b.contains(a) || plane(a) !== plane(b)) continue;
        // A link that breaks across lines has one box per line; the frame around them would cover its neighbours.
        const touch = [...a.getClientRects()].some((x) => [...b.getClientRects()].some((y) => Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 2));
        if (touch) faults.add(`controls overlap: ${name(e)} and ${name(other)}`);
      }
    });

    const scrolled = [root, ...layer.querySelectorAll('*'), layer].filter((e) => e.scrollHeight > e.clientHeight).map((e) => [e, e.scrollTop] as const);
    for (const e of controls) {
      const a = area(e);
      let hit: Element | null = null;
      const free = (['center', 'end', 'start'] as const).some((block) => {
        a.scrollIntoView({ block, inline: 'nearest', behavior: 'instant' });
        const r = a.getClientRects()[0]!;
        hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return hit !== null && (a.contains(hit) || hit.contains(a));
      });
      if (!free) faults.add(`cannot be reached: ${name(e)}${hit ? `, covered by ${name(hit)}` : ''}`);
    }
    scrolled.forEach(([e, top]) => (e.scrollTop = top));
    return [...faults];
  }, TARGET);

/** The font size lasts only as long as the session that set it. */
const sessions = new WeakMap<Page, CDPSession>();

/** Sets size, text size and appearance without reloading, so that one opened state can be looked at in many ways. */
export async function show(page: Page, { width, height, text = 100, dark = false, larger = false, wide = false, inter = false }: View): Promise<void> {
  await page.setViewportSize({ width, height });
  // The setting of the browser, not a style: only then do media queries in `em` see the enlarged text as well.
  const browser = sessions.get(page) ?? (await page.context().newCDPSession(page));
  sessions.set(page, browser);
  await page.evaluate(async ([night, big, broad, own, wideWidth]) => {
    document.documentElement.classList.toggle('dark', night);
    document.documentElement.classList.toggle('app-larger-text', big);
    document.documentElement.toggleAttribute('data-wide-font', broad);
    const sheet = new CSSStyleSheet();
    if (broad) {
      // Every machine has other fonts. The spacing brings them to one width, so that the result is the same everywhere.
      const family = 'Verdana, "DejaVu Sans", sans-serif';
      const sample = 'Bearbeiten Schmerzen Pragnienie Don’t understand';
      const pen = document.createElement('canvas').getContext('2d')!;
      pen.font = `700 100px ${family}`;
      const spacing = wideWidth - pen.measureText(sample).width / sample.length / 100;
      sheet.replaceSync(`* { font-family: ${family} !important; letter-spacing: ${spacing.toFixed(4)}em !important; }`);
    }
    if (own) sheet.replaceSync('* { font-family: Inter, sans-serif !important; }');
    document.adoptedStyleSheets = [sheet];
    await document.fonts.ready;
  }, [dark, larger, wide, inter, WIDE_WIDTH] as const);
  // After the font: a person changes the text size of an app that already has its font.
  await browser.send('Page.setFontSizes', { fontSizes: { standard: (16 * text) / 100, fixed: Math.round((13 * text) / 100) } });
  // Pages with tiles keep their measures, and the internal administration does not follow the settings of the app.
  const grows = larger && (await page.locator('html:not([data-app-tile-board]):has([data-app-appearance-script])').count()) > 0;
  const expected = Math.max((16 * text) / 100, grows ? Math.min((20 * text) / 100, 32) : 0);
  await page.waitForFunction((px) => parseFloat(getComputedStyle(document.documentElement).fontSize) === px, expected, { timeout: 5000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    await Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined)));
  });
}
