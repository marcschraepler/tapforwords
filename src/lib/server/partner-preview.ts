/** Turns a page of the website into the preview of a draft: same markup, styles and scripts, only the partner is given instead of loaded. */
import { APP_BASES, LANGUAGES } from '../bases';
import { BOARD_IDS } from '../board-ids';
import type { PublicPartner } from '../partners';

export const PREVIEW_PATH = '/intern/partner/preview/';
/** Pages on which a partner can be seen. */
const PAGES = new Set(LANGUAGES.flatMap((l) => ['', 'help/about/', ...BOARD_IDS.map((b) => `boards/${b}/`)].map((p) => APP_BASES[l] + p)));
export const hasPreview = (path: string) => PAGES.has(path);

const literal = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`);

/** Applies the print styles of the page on the screen, so that the sheet needs no second layout that could differ. */
const PRINT = `<style>html{visibility:hidden}body{width:210mm!important;box-sizing:border-box;padding:10mm!important}</style><script>addEventListener('load',function(){
  (function walk(rules){for(const rule of rules){if(rule.media){const m=rule.media.mediaText;if(/\\bprint\\b/.test(m))rule.media.mediaText=m.replace(/\\bprint\\b/g,'all');else if(/\\bscreen\\b/.test(m))rule.media.mediaText='not all';}if(rule.cssRules)walk(rule.cssRules);}}).call(null,[...document.styleSheets].flatMap((s)=>[...s.cssRules]));
  document.documentElement.style.visibility='visible';});</script>`;

/** The preview shares its origin with the app Marc uses himself: nothing it does may reach that app's storage, offline copy or statistics. */
const ISOLATED = `for(const name of ['localStorage','sessionStorage']){const kept=new Map();Object.defineProperty(window,name,{value:{getItem:(k)=>kept.get(String(k))??null,setItem:(k,v)=>void kept.set(String(k),String(v)),removeItem:(k)=>void kept.delete(String(k)),clear:()=>kept.clear(),key:(i)=>[...kept.keys()][i]??null,get length(){return kept.size}}})}delete Navigator.prototype.serviceWorker;window.tfwBeforeSend=()=>null;`;

export function previewPage(html: string, path: string, partner: PublicPartner, print: boolean): string {
  // The page takes its real address, so that everything in it behaves as on the website. `von` keeps “/” from changing to the language of the browser.
  // In a tab of its own it gets the address of the preview back once it has started: reloading would otherwise show the website without the draft.
  const head = `<script>{const own=location.href;history.replaceState(null,'',${literal(`${path}?von=vorschau`)}+location.hash);const real=location.pathname;if(top===self)addEventListener('load',()=>{if(location.pathname===real)history.replaceState(history.state,'',own)});}${ISOLATED}window.tfwPartner=${literal({ id: partner.id, profile: partner, fixed: true, preview: true })};</script>`;
  return html.replace(/<head>/, () => `<head>${head}${print ? PRINT : ''}`);
}

/** Only this page may be shown inside the administration, and it does not reach the statistics. */
export function previewPolicy(policy: string | null): string {
  return (policy ?? "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'").replace("frame-ancestors 'none'", "frame-ancestors 'self'").replaceAll(' https://stats.msvg.eu', '');
}
