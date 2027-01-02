// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appContent, LANGUAGES } from '../app';
import { legalPaths } from '../legal';
import { MAKER, MAKER_ROLE, STORY_TEXTS, makerLink } from '../story-texts';
import { siteTexts } from '../site-shell';
import { homeCapabilities, PUBLIC_TEXTS } from '../public-texts';
import { PROFESSIONAL_TEXTS, notEvaluated } from '../professional-texts';
import { boardPath, boardsPath, boardsPrintPath, cardPdfPath } from '../board-templates';
import { BOARD_TEXTS } from '../board-texts';
import { CARD_TEXTS } from '../card-texts';
import { WEB_TEXTS } from '../web-texts';
import { SCOPE_TEXTS } from '../scope-texts';
import { offlinePages } from '../worker';
import { versionsText } from '../version';
import { backgroundTexts, aboutAppTexts, aboutSiteTexts, STUDIES, PRACTICE, citationParts, sourceById, studiesByKind } from '../about';

/** Information pages in the app (work orders 15.12. and 26.12.2026): “Über die App” is short, the specialist information is under „Für Fachpersonen“. */
const page = (path: string) => readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8');
const mainPart = (path: string) => new DOMParser().parseFromString(page(path), 'text/html').querySelector('.app-content')!;
const routesFrom = (path: string) => [...mainPart(path).querySelectorAll('.app-paths a')].map((a) => a.getAttribute('href'));

/** What a page of the website shows before anything is expanded. */
const visible = (root: Element): string => {
  const copy = root.cloneNode(true) as Element;
  copy.querySelectorAll('.sr-only, script, style, details:not([open]) > :not(summary)').forEach((x) => x.remove());
  copy.querySelectorAll('*').forEach((x) => x.append(' '));
  return copy.textContent!.replace(/\s+/g, ' ').trim();
};

describe('Public website: editorial quality (Marc, 27.12.2026)', () => {
  const site = (path: string, part: string) => new DOMParser().parseFromString(page(path), 'text/html').querySelector(part)!;

  it.each([['/', '.app-column', 120], ['/about/', '.app-site-main', 200], ['/background/', '.app-site-main', 300]] as const)('%s stays within its budget of visible words', (path, part, budget) => {
    const words = visible(site(path, part)).split(' ').filter((x) => /[\p{L}\p{N}]/u.test(x));
    expect(words.length).toBeGreaterThan(40);
    expect(words.length).toBeLessThanOrEqual(budget);
  });

  it.each(LANGUAGES)('details are closed, no paragraph is said twice (%s)', (language) => {
    const w = siteTexts(language).pfade;
    for (const [path, count] of [[w.ueber, 4], [w.forschung, 5]] as const) {
      const main = site(path, '.app-site-main');
      expect(main.querySelectorAll('details'), path).toHaveLength(count);
      expect(main.querySelectorAll('details[open], details details'), path).toHaveLength(0);
      const said = [...main.querySelectorAll('p')].filter((x) => !x.closest('details')).map((x) => x.textContent!.trim());
      expect(new Set(said).size, path).toBe(said.length);
    }
  });

  /** Marc's wording, literally: a change here needs his approval. */
  const APPROVED = {
    en: [
      ['Communicate when words are hard to find.', 'Free communication aid for adults with aphasia.', '← Tap a picture. The app shows the phrase and reads it aloud.', 'Write, draw or have texts read aloud.', 'Adapt tiles and topics to your everyday life.', 'Ad-free', 'No sign-up', 'In 13 languages', 'Use it on your phone', 'Scan the code or copy the link.', 'Copy link', 'Topics', 'Draw what you mean', 'Aphasia card', 'For professionals and researchers'],
      ['About the app', 'Everyone deserves to be heard.', 'Tap for Words helps adults with aphasia communicate in everyday life.', 'Express a need. Make a choice. Take part in a conversation.', 'Speak', 'Tap pictures. Show phrases and hear them aloud.', 'Express yourself', 'Write or draw what you want to say.', 'Make it yours', 'Choose and arrange topics. Use your own words, phrases and photos.', 'Free. No ads. No sign-up.', 'About the creator', 'All features', 'Technology and privacy', 'For families and associations', 'Our story and purpose', 'A personal beginning', 'Marc Schraepler von Gerlach created Tap for Words after experiencing a stroke himself. It is an independent project informed by lived experience and research.'],
      ['Tap for Words is a free, browser-based augmentative and alternative communication (AAC) tool for adults with aphasia.', 'It is designed to complement existing communication strategies and speech-language pathology services.', 'Intended use', 'Limitations', 'Individually selectable topics', 'Personal topics, words, photos and phrases', 'Pictures, speech, writing and drawing', 'Large, clearly labeled controls', 'Support for communication partners', 'Everyday communication', 'Expressing needs and preferences', 'Supported conversations', 'Not a therapy tool', 'Not yet evaluated in a clinical study', 'Not for emergencies, medical decisions or consent', 'Scientific documentation', 'Research informs individual design decisions. This does not establish the clinical effectiveness of Tap for Words.', 'Feedback from speech-language pathologists, rehabilitation professionals and researchers is welcome, as is independent evaluation.', 'Get in touch', 'Ready-made aphasia card (PDF)', 'Design decisions and supporting evidence', 'Studies on pictures and symbols', 'Professional guidelines', 'Use, evaluation and open questions', 'Design and evidence', 'Practical resources', 'Topics', 'Printable communication boards for aphasia', 'Information for families', 'Scientific references', 'Research and collaboration'],
    ],
    de: [
      ['Sich mitteilen, wenn Worte fehlen.', 'Kostenlose Kommunikationshilfe für Erwachsene mit Aphasie.', '← Tippen Sie auf ein Bild. Die App zeigt den Satz und liest ihn vor.', 'Schreiben, zeichnen oder Texte vorlesen lassen.', 'Passen Sie Kacheln und Themen an Ihren Alltag an.', 'Werbefrei', 'Ohne Anmeldung', 'In 13 Sprachen', 'Auf dem Handy nutzen', 'QR-Code scannen oder Link kopieren.', 'Themen', 'Zeichnen', 'Aphasie-Ausweis', 'Für Fachpersonen und Forschende'],
      ['Jeder Mensch soll sich mitteilen können.', 'Tap for Words hilft Erwachsenen mit Aphasie, sich im Alltag mitzuteilen.', 'Ein Bedürfnis äußern. Eine Entscheidung treffen. An einem Gespräch teilnehmen.', 'Bilder antippen. Sätze zeigen und vorlesen lassen.', 'Schreiben oder zeichnen, was Sie sagen möchten.', 'Themen wählen und ordnen. Eigene Wörter, Sätze und Fotos nutzen.', 'Kostenlos. Werbefrei. Ohne Anmeldung.', 'Ein persönlicher Anfang', 'Marc Schraepler von Gerlach entwickelte Tap for Words, nachdem er selbst einen Schlaganfall erlebt hatte. Das unabhängige Projekt verbindet persönliche Erfahrung mit Erkenntnissen aus der Forschung.'],
      ['Tap for Words ist eine kostenlose, browserbasierte App zur Unterstützten Kommunikation (UK) für Erwachsene mit Aphasie.', 'Sie ist als Ergänzung zu bestehenden Kommunikationsstrategien und zur Sprachtherapie gedacht.', 'Individuell auswählbare Themen', 'Eigene Themen, Wörter, Fotos und Sätze', 'Bilder, Sprachausgabe, Schreiben und Zeichnen', 'Große, klar beschriftete Bedienelemente', 'Unterstützung für das Gegenüber', 'Kommunikation im Alltag', 'Bedürfnisse und Wünsche ausdrücken', 'Unterstützte Gespräche', 'Kein Therapieangebot', 'Noch nicht klinisch untersucht', 'Nicht für Notrufe, medizinische Entscheidungen oder Einwilligungen', 'Einzelne Gestaltungsentscheidungen stützen sich auf Forschung. Eine klinische Wirksamkeit von Tap for Words ist damit nicht belegt.', 'Rückmeldungen aus Logopädie, Sprachtherapie, Rehabilitation und Forschung sind willkommen, ebenso unabhängige Untersuchungen.'],
    ],
    fr: [
      ['Communiquer quand les mots manquent.', 'Aide à la communication gratuite pour les adultes vivant avec une aphasie.', '← Touchez une image. L’application affiche la phrase et la lit à voix haute.', 'Écrivez, dessinez ou faites-vous lire des textes.', 'Adaptez les cases et les thèmes à votre quotidien.', 'Sans publicité', 'Sans inscription', 'En 13 langues', 'Utiliser sur votre téléphone', 'Scannez le code ou copiez le lien.', 'Thèmes', 'Dessiner', 'Carte d’aphasie', 'Pour les professionnels et les chercheurs'],
      ['Tap for Words aide les adultes vivant avec une aphasie à communiquer au quotidien.', 'Exprimer un besoin. Faire un choix. Participer à une conversation.', 'Toucher des images. Afficher et écouter des phrases.', 'Écrire ou dessiner ce que vous voulez dire.', 'Choisir et disposer les thèmes. Utiliser vos mots, vos phrases et vos photos.', 'Gratuite. Sans publicité. Sans inscription.', 'Une démarche personnelle', 'Marc Schraepler von Gerlach a créé Tap for Words après avoir lui-même vécu un AVC. Ce projet indépendant s’appuie sur l’expérience vécue et les connaissances issues de la recherche.'],
      ['Tap for Words est une application gratuite de communication alternative et améliorée (CAA) pour les adultes vivant avec une aphasie. Elle s’utilise dans le navigateur.', 'Elle est conçue pour compléter les stratégies de communication existantes et la prise en charge orthophonique ou logopédique.', 'Communication au quotidien', 'Expression des besoins et des préférences', 'Conversations accompagnées', 'Pas un outil de thérapie', 'Pas encore évaluée dans une étude clinique', 'Pas pour les urgences, les décisions médicales ou les consentements', 'La recherche éclaire certains choix de conception. Cela ne démontre pas l’efficacité clinique de Tap for Words.', 'Les retours des orthophonistes et logopédistes, des professionnels de la rééducation et des chercheurs sont les bienvenus, tout comme les évaluations indépendantes.'],
    ],
  } as const;
  it.each(['en', 'de', 'fr'] as const)('shows the approved copy word for word (%s)', (language) => {
    const w = siteTexts(language).pfade;
    for (const [i, [path, part]] of ([[appContent(language).pfade.tafel, '.app-column'], [w.ueber, '.app-site-main'], [w.forschung, '.app-site-main']] as const).entries()) {
      const shown = visible(site(path, part));
      expect(APPROVED[language][i]!.filter((x) => !shown.includes(x)), path).toEqual([]);
    }
  });

  /** The start page has a column of its own; every other screen of the app keeps this one, literally. */
  const BESIDE_OTHER_SCREENS = {
    en: ['Communicate when words are hard to find.', 'Free communication aid for adults with aphasia.', 'Tap a picture. The app speaks for you. Write or draw what you want to say.', 'Ad-free', 'No sign-up', 'In 13 languages', 'Use it or share it', 'Scan with your phone.', 'Topics', 'Aphasia card', 'For professionals and researchers'],
    de: ['Sich mitteilen, wenn Worte fehlen.', 'Kostenlose Kommunikationshilfe für Erwachsene mit Aphasie.', 'Tippen Sie auf ein Bild. Die App spricht für Sie. Schreiben oder zeichnen Sie, was Sie mitteilen möchten.', 'Werbefrei', 'Ohne Anmeldung', 'In 13 Sprachen', 'Nutzen oder weiterempfehlen', 'Mit dem Handy scannen.', 'Themen', 'Aphasie-Ausweis', 'Für Fachpersonen und Forschende'],
    fr: ['Communiquer quand les mots manquent.', 'Aide à la communication gratuite pour les adultes vivant avec une aphasie.', 'Touchez une image. L’application parle pour vous. Écrivez ou dessinez ce que vous voulez dire.', 'Sans publicité', 'Sans inscription', 'En 13 langues', 'Utiliser ou partager', 'Scannez avec votre téléphone.', 'Thèmes', 'Carte d’aphasie', 'Pour les professionnels et les chercheurs'],
  } as const;
  it.each(['en', 'de', 'fr'] as const)('introduces the product only beside the start page, other screens keep their column (%s)', (language) => {
    const p = appContent(language).pfade;
    const { home } = PUBLIC_TEXTS[language];
    for (const path of [p.schreiben, p.zeichnen, p.hilfe]) {
      const shown = visible(site(path, '.app-column'));
      expect(BESIDE_OTHER_SCREENS[language].filter((x) => !shown.includes(x)), path).toEqual([]);
      for (const x of [home.instruction, ...home.capabilities, home.withReading, home.qr, home.scan]) expect(shown, path).not.toContain(x);
    }
  });

  it.each(LANGUAGES)('says in two sentences what one can do, with and without “Lesen” (%s)', (language) => {
    const { home } = PUBLIC_TEXTS[language];
    expect(homeCapabilities(language, false)).toEqual(home.capabilities);
    expect(homeCapabilities(language, true)).toEqual([home.withReading, home.capabilities[1]]);
    expect(home.withReading).not.toBe(home.capabilities[0]);
    // Exactly these two: how reading works is explained in the app.
    const shown = [...site(appContent(language).pfade.tafel, '.app-column').querySelectorAll('.app-column-capabilities li')].map((x) => x.textContent);
    expect(shown).toEqual(homeCapabilities(language, true));
    expect(shown.join()).not.toMatch(/foto|photo|фото|拍/i);
  });

  it.each(LANGUAGES)('offers the app once per page, in the header after the language, and leads from the design decisions to the documentation (%s)', (language) => {
    const w = siteTexts(language).pfade;
    const about = site(w.ueber, 'article');
    const professionals = site(w.forschung, 'article');
    for (const article of [about, professionals]) expect(article.querySelectorAll('.app-site-button')).toHaveLength(0);
    for (const [path, current] of [[w.ueber, null], [w.forschung, null], [w.anwendung, 'page']] as const) {
      const header = site(path, '.app-site-header');
      expect([...header.querySelectorAll('.app-site-brand, .app-site-nav a, .app-site-language-button, .app-site-try')].map((x) => x.getAttribute('href')), path).toEqual([w.anwendung, w.ueber, w.forschung, null, w.anwendung]);
      const button = header.querySelector('.app-site-try')!;
      expect(button.textContent!.trim()).toBe(siteTexts(language).nav.anwendung);
      expect(button.getAttribute('aria-current')).toBe(current);
    }
    const link = professionals.querySelector('.uh-kurz + p a[href^="#"]')!;
    expect(link.textContent).toBe(professionals.querySelector(link.getAttribute('href')!)!.textContent);
    expect([...professionals.querySelectorAll('.uh-kurz li')].map((x) => x.textContent!.trim())).toEqual(PUBLIC_TEXTS[language].professionals.principles);
  });

  it('has its own wording in every language, never English', () => {
    const sentences = (value: unknown): string[] => (typeof value === 'string' ? [value] : Object.values(value as object).flatMap(sentences));
    const english = new Set(sentences(PUBLIC_TEXTS.en));
    for (const language of LANGUAGES.filter((x) => x !== 'en')) {
      const own = sentences(PUBLIC_TEXTS[language]);
      expect(own.filter((x) => x.trim() === '' || (x.includes(' ') && english.has(x))), language).toEqual([]);
    }
  });
});

describe('Column beside the app: hints fit the open screen', () => {
  const besideTheApp = (path: string) => new DOMParser().parseFromString(page(path), 'text/html').querySelector('.app-column')!;
  it.each(LANGUAGES)('beside the card, code and link say that they open the free card without personal details (%s)', (language) => {
    const f = appContent(language);
    const c = CARD_TEXTS[language];
    const column = besideTheApp(f.pfade.karte);
    expect(column.querySelector('.app-column-qr-title')!.textContent).toBe(c.qrTitle);
    expect(column.querySelector('.app-column-qr-hint')!.textContent).toBe(c.qrHint);
    // One sentence says what the card is for, not two that say nearly the same.
    expect([...column.querySelectorAll('.app-column-description, .app-column-subline, .app-column-try')].map((p) => p.textContent)).toEqual([c.entryText]);
    expect(column.querySelector<HTMLElement>('[data-app-copy]')!.dataset.appCopy).toBe(`${new URL(f.url).origin}${f.pfade.karte}`);
    expect(besideTheApp(f.pfade.tafel).textContent).not.toContain(c.qrTitle);
  });

  it.each(LANGUAGES)('only the selection of boards asks to choose a situation (%s)', (language) => {
    const hint = (path: string) => besideTheApp(path).querySelector('.app-column-try');
    const text = `← ${BOARD_TEXTS[language].choose}`;
    expect(hint(boardsPath(language))!.textContent).toBe(text);
    expect(hint(boardsPath(language))!.hasAttribute('data-empty')).toBe(false);
    expect(hint(boardPath(language, 'hospital'))).toBeNull();
    for (const path of [appContent(language).pfade.tafel, boardsPrintPath(language)]) expect(hint(path)!.textContent, path).not.toBe(text);
    if (language !== 'en') expect(BOARD_TEXTS[language].choose).not.toBe(BOARD_TEXTS.en.choose);
  });
});

describe('Tap for Words: information pages in the app', () => {
  it.each(LANGUAGES)('shows only purpose, product, approach and access, two groups and the version under „Über“ (%s)', (language) => {
    const f = appContent(language);
    const u = aboutAppTexts(language);
    const legal = legalPaths(language);
    const info = mainPart(f.pfade.info);
    // The empty place for a partner is hidden and stays so without one (partner-context.ts).
    const partner = info.querySelector('[data-app-partner]')!;
    expect(partner.hasAttribute('hidden')).toBe(true);
    partner.remove();
    expect(info.querySelector('.app-partner-status')!.textContent).toBe('');
    info.querySelector('.app-partner-status')!.remove();
    expect([...info.querySelectorAll('.app-article > :is(h2, p):not(.app-info-footer, .app-info-status)')].map((p) => p.textContent)).toEqual([u.purpose, u.paragraph1, u.approach, u.paragraph2]);
    expect(info.textContent).toContain(versionsText(language));
    expect(info.querySelectorAll('details, h3, img')).toHaveLength(0);
    expect(info.querySelectorAll('.app-paths')).toHaveLength(2);
    const groups = [...info.querySelectorAll('.app-paths')].map((g) => [...g.querySelectorAll('a')]);
    expect(groups.map((g) => g.map((a) => a.getAttribute('href')))).toEqual([[f.pfade.geschichte, f.pfade.fachkraefte, f.pfade.rueckmeldung], [f.pfade.technik, legal.privacy, legal.impressum]]);
    const labels = groups.flat().map((a) => a.textContent!.trim());
    expect(labels).toEqual([STORY_TEXTS[language].title, u.nav.fachkraefte, u.nav.rueckmeldung, u.nav.technik, u.nav.datenschutzerklaerung, f.helpPage.links.impressum]);
    // Every page is called what its row says, and no row repeats the product name.
    const heading = (path: string) => new DOMParser().parseFromString(page(path), 'text/html').querySelector('h1')!.textContent!.trim();
    expect(groups.flat().map((a) => heading(a.getAttribute('href')!))).toEqual(labels);
    expect([heading(f.pfade.info), ...labels].join(' ')).not.toContain('Tap for Words');
    // Recommending is the last row of the first group and passes on the public address only.
    const recommend = info.querySelector('.app-paths > li:last-child > button')!;
    expect(recommend.textContent!.trim()).toBe(u.nav.recommend);
    expect(recommend.getAttribute('data-app-recommend')).toBe(`Tap for Words: ${PUBLIC_TEXTS[language].tryIt.subline} ${f.url}`);
    expect(info.querySelector('.app-info-maker')!.textContent).toBe(`${STORY_TEXTS[language].developedBy}${MAKER}${MAKER_ROLE}`);
  });

  const texts = (path: string) => [...mainPart(path).querySelectorAll('.app-article > :is(h2, p), .app-article > ul:not([role]) > li')].map((e) => {
    e.querySelectorAll('.sr-only').forEach((x) => x.remove());
    return e.textContent!.trim();
  });

  it.each(LANGUAGES)('says under „Für Fachpersonen“ what the app is for and what is open, with only existing targets (%s)', (language) => {
    const f = appContent(language);
    const n = aboutAppTexts(language).nav;
    const t = PROFESSIONAL_TEXTS[language].overview;
    expect(texts(f.pfade.fachkraefte)).toEqual([
      ...t.intro, t.use.title, ...t.use.text, t.principles.title, ...t.principles.text, ...t.principles.list, t.research.title, ...t.research.text,
      t.evaluation.title, ...t.evaluation.text, t.resources.title, ...t.resources.text, CARD_TEXTS[language].together, t.exchange.title, ...t.exchange.text,
    ]);
    expect(t.evaluation.text).toContain(notEvaluated(language));
    const inApp = [f.pfade.forschung, boardsPrintPath(language), f.pfade.karte, f.pfade.angehoerige, f.pfade.kontakt];
    const routes = routesFrom(f.pfade.fachkraefte) as string[];
    expect(routes).toEqual([f.pfade.forschung, backgroundTexts(language).path, boardsPrintPath(language), f.pfade.karte, cardPdfPath(language), f.pfade.angehoerige, f.pfade.kontakt]);
    const labels = [...mainPart(f.pfade.fachkraefte).querySelectorAll('.app-paths a')].filter((a) => !a.hasAttribute('target')).map((a) => a.textContent!.trim());
    // Every page is called what its row says, and leads back here when it was opened here.
    const docs = inApp.map((path) => new DOMParser().parseFromString(page(path), 'text/html'));
    expect(docs.map((d) => (d.querySelector('h1 .app-daily') ?? d.querySelector('h1'))!.textContent!.trim())).toEqual(labels);
    for (const [i, d] of docs.entries()) {
      const back = d.querySelector<HTMLElement>('.app-back')!;
      expect([back.getAttribute('href'), ...JSON.parse(back.dataset.appBackToo ?? '[]')], inApp[i]).toContain(f.pfade.fachkraefte);
    }
    expect(labels[0]).toBe(n.design);
    expect(new Set(Object.values(n)).size).toBe(Object.values(n).length);
  });

  it.each(LANGUAGES)('shows the design decisions with one single link, to the scientific documentation (%s)', (language) => {
    const f = appContent(language);
    const t = PROFESSIONAL_TEXTS[language].design;
    expect(texts(f.pfade.forschung)).toEqual([t.intro, ...t.sections.flat(), ...t.references, t.link]);
    expect([...mainPart(f.pfade.forschung).querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([backgroundTexts(language).path]);
    // Without internet the link must not lead nowhere.
    expect(offlinePages(language)).toContain(backgroundTexts(language).path);
  });

  it.each(LANGUAGES)('keeps the former addresses and anchors alive without a redirect (%s)', (language) => {
    const f = appContent(language);
    for (const [former, now] of [[f.pfade.einsatz, f.pfade.fachkraefte], [f.pfade.grundlagen, f.pfade.forschung], [f.pfade.entstehung, f.pfade.geschichte], [f.pfade.hilfeAnordnen, f.pfade.hilfeEigene]] as const) {
      expect(texts(former), former).toEqual(texts(now));
      expect(offlinePages(language)).toContain(former);
    }
    for (const id of ['uh-aphasia-card', 'uh-first-use', 'uh-word-finding']) for (const path of [f.pfade.forschung, f.pfade.grundlagen]) expect(mainPart(path).querySelector(`h2#${id}`), `${path}#${id}`).not.toBeNull();
  });

  it.each(LANGUAGES)('names no study, no figure and no effect on the three pages (%s)', (language) => {
    const { overview, design, contact } = PROFESSIONAL_TEXTS[language];
    // The two sections that deny a clinical effect have to use the word.
    const denied = [...overview.research.text.slice(2), ...overview.evaluation.text.slice(1, 3)];
    const leaves = (x: unknown): string[] => (typeof x === 'string' ? [x] : Object.values(x as object).flatMap(leaves));
    const every = leaves([overview, design, contact]);
    expect(every.join(' ')).not.toMatch(/\d|et al|[—–]/);
    const all = every.filter((t) => !denied.includes(t)).join(' ');
    expect(all).not.toMatch(/klinisch|nachweislich|wirksam|validiert|clinical|proven|effective|validated|clinique|clinic|klini|клин|临床/i);
  });

  it.each(LANGUAGES)('shows every source on the research page as one entry, word for word (%s)', (language) => {
    const plain = (s: string) => s.replace(/\s+/g, ' ').trim();
    const dok = new DOMParser().parseFromString(page(backgroundTexts(language).path), 'text/html');
    const entries = [...dok.querySelectorAll('.uh-literatur > li')];
    expect(entries.map((li) => plain([...li.querySelectorAll('p:not(:has(a))')].map((p) => p.textContent).join(' ')))).toEqual(
      [...studiesByKind().flat(), ...PRACTICE].map((q) => plain(`${q.quote}${q.quelle ? ` ${q.quelle}.` : ''}`)),
    );
    expect(entries.map((li) => [...li.querySelectorAll('a')].map((a) => a.getAttribute('href')))).toEqual([...studiesByKind().flat(), ...PRACTICE].map((q) => [q.href]));
    expect([...studiesByKind().flat()].sort((x, y) => STUDIES.indexOf(x) - STUDIES.indexOf(y))).toEqual(STUDIES);
    expect([...dok.querySelectorAll('.uh-quellen-gruppe')].map((x) => x.textContent).slice(0, 3)).toEqual([...aboutAppTexts(language).sources]);
    for (const li of entries) expect(li.querySelector(`[id="${li.querySelector('a')!.getAttribute('aria-describedby')}"]`)!.textContent).not.toBe('');
    for (const q of STUDIES) expect(citationParts(q.quote)[0], q.quote).toMatch(/\(\d{4}\)\.$/);
    for (const id of ['petroi2014', 'mckelvey2010', 'azevedo2023', 'knollman2022', 'kagan2001', 'worrall2011', 'thiessen2022', 'ashaAac', 'coga']) expect(sourceById(id), id).toBeDefined();
  });

  it.each(LANGUAGES)('keeps who the app suits, its limits and what is open on the research page (%s)', (language) => {
    const text = new DOMParser().parseFromString(page(backgroundTexts(language).path), 'text/html').querySelector('main, article')!.textContent!;
    const s = SCOPE_TEXTS[language];
    for (const t of [...s.fitsList, ...s.notForList, s.setUpText, s.unknownText, s.trialText, notEvaluated(language)]) expect(text).toContain(t);
  });

  it.each(LANGUAGES)('sets every text page in the shared editorial layout (%s)', (language) => {
    const p = appContent(language).pfade;
    const pages = [p.info, p.geschichte, p.fachkraefte, p.forschung, p.technik, p.kontakt, p.lizenzen, p.tonhilfe, p.install, p.stimmenNeu, p.wortFinden,
      p.hilfeKacheln, p.hilfeEigene, p.hilfeThemen, p.hilfeAnordnen, p.hilfeSchreiben, p.hilfeZeichnen, p.hilfeKarte, p.angehoerige];
    for (const path of pages) {
      expect(mainPart(path).querySelectorAll('.app-article'), path).toHaveLength(1);
      expect(mainPart(path).querySelector('.app-fieldtitle, h1'), path).toBeNull();
    }
  });

  it.each(LANGUAGES)('takes technology and origin from the shared content data (%s)', (language) => {
    const f = appContent(language);
    const u = aboutSiteTexts(language);
    const technology = mainPart(f.pfade.technik);
    for (const text of [...u.accessShort.split(/(?<=[.。])\s*/).filter(Boolean), u.voiceNotice]) expect(technology.textContent).toContain(text);
    const { intro, limit, statistics } = aboutAppTexts(language).technology;
    for (const text of [...intro, limit, ...WEB_TEXTS[language].ueber.daten, statistics]) expect(technology.textContent).toContain(text);
    expect(routesFrom(f.pfade.technik)).toEqual(['https://github.com/marcschraepler/tapforwords', f.pfade.lizenzen]);
  });

  it.each(LANGUAGES)('tells story and purpose in four sections, then leads to the feedback and the profile of the maker (%s)', (language) => {
    const f = appContent(language);
    const t = STORY_TEXTS[language];
    const maker = makerLink(language);
    expect(texts(f.pfade.geschichte)).toEqual(t.sections.flat());
    const rows = [...mainPart(f.pfade.geschichte).querySelectorAll('a')];
    expect(rows.map((a) => [a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('hreflang')])).toEqual([[f.pfade.rueckmeldung, null, null], [maker.href, '_blank', maker.hreflang ?? null]]);
    expect(rows[1]!.querySelector('.sr-only')!.textContent).toContain(f.frame.newWindow);
    expect(rows.map((a) => a.querySelector('.app-entry-inner > span')!.textContent)).toEqual([t.share, `${t.creator} ${MAKER}`]);
    expect(JSON.parse(new DOMParser().parseFromString(page(f.pfade.rueckmeldung), 'text/html').querySelector<HTMLElement>('.app-back')!.dataset.appBackToo!)).toContain(f.pfade.geschichte);
    expect(offlinePages(language)).toContain(f.pfade.geschichte);
  });

  it.each(LANGUAGES)('links the Schlaganfall Navigator nowhere in the About area, in no language (%s)', (language) => {
    const p = appContent(language).pfade;
    const w = siteTexts(language).pfade;
    for (const path of [p.info, p.geschichte, p.fachkraefte, p.forschung, p.kontakt, p.technik, p.rueckmeldung, w.ueber, w.forschung, w.kontakt]) expect(page(path), path).not.toMatch(/schlaganfall-navigator\.de|Schlaganfall[- ]Navigator/i);
  });

  it.each(LANGUAGES)('the website summarises in its own words and keeps everything the app says reachable (%s)', (language) => {
    const p = appContent(language).pfade;
    const w = siteTexts(language).pfade;
    const u = aboutAppTexts(language);
    const n = u.nav;
    const { overview, design, contact } = PROFESSIONAL_TEXTS[language];
    const t = PUBLIC_TEXTS[language];
    const website = (path: string) => new DOMParser().parseFromString(page(path), 'text/html').querySelector('article')!;
    const about = website(w.ueber);
    const professionals = website(w.forschung);
    // Said in short form only, or leading to this very page.
    const madeBy = `${STORY_TEXTS[language].developedBy}${MAKER}${MAKER_ROLE}`; // the website names the maker with its story
    const elsewhere = [madeBy, u.paragraph2, ...design.references, design.link, contact.privacy, u.technology.intro[1]];
    for (const [path, site] of [[p.info, about], [p.geschichte, about], [p.technik, about], [p.fachkraefte, professionals], [p.forschung, professionals], [p.kontakt, professionals]] as const) {
      const all = site.textContent!.replace(/\s+/g, ' ');
      expect(texts(path).filter((x) => !elsewhere.includes(x) && !all.includes(x)), path).toEqual([]);
    }
    const open = visible(about);
    for (const x of [u.purpose, u.paragraph2, t.about.helps, t.about.examples, ...t.about.benefits.flat(), t.about.origin, t.about.features]) expect(open).toContain(x);
    for (const x of [u.paragraph1, STORY_TEXTS[language].sections[1]![1]]) expect(open).not.toContain(x);
    // Limits stay in sight; the long overview does not come back into the opening.
    const brief = visible(professionals);
    for (const x of [...t.professionals.intro, ...t.professionals.principles, ...t.professionals.use.flat(), ...t.professionals.limits.flat(), t.professionals.research]) expect(brief).toContain(x);
    for (const x of [...overview.intro, ...overview.use.text, ...overview.research.text]) expect(brief).not.toContain(x);
    for (const path of [boardsPath(language), boardsPrintPath(language), p.karte, cardPdfPath(language), p.angehoerige]) expect(professionals.querySelector(`.uh-material a[href="${path}"]`), path).not.toBeNull();
    expect(website(w.kontakt).textContent).toContain(contact.privacy);
    expect(website(w.kontakt).textContent).toContain(PROFESSIONAL_TEXTS[language].overview.exchange.text[0]);
    expect([...about.querySelectorAll('.us-welt-hinter a')].map((x) => x.getAttribute('href'))).toEqual([makerLink(language).href]);
    expect(about.querySelector(`#us-geschichte a[href="${w.kontakt}"]`)).not.toBeNull();
    // One name per page: heading and navigation of the website, row and title in the app.
    const header = [...new DOMParser().parseFromString(page(w.ueber), 'text/html').querySelectorAll('.app-site-nav a')].map((x) => x.textContent!.trim());
    expect(header).toEqual([appContent(language).helpPage.areas.info.titel, n.fachkraefte]);
    expect([about, professionals].map((x) => x.querySelector('h1')!.textContent)).toEqual(header);
  });

  it.each(LANGUAGES)('has the whole story in every language, the maker named once, and claims no effect (%s)', (language) => {
    const t = STORY_TEXTS[language];
    expect(t.sections.flat().join(' ').split(MAKER)).toHaveLength(2);
    const flat = [t.title, ...t.sections.flat(), t.share, t.creator];
    expect(flat.join(' ')).not.toMatch(/\d|[—–]|klinisch|nachweislich|wirksam|validiert|clinical|proven|effective|validated/i);
    const en = STORY_TEXTS.en;
    if (language !== 'en') for (const [i, text] of [en.title, ...en.sections.flat(), en.share, en.creator].entries()) expect(flat[i], text).not.toBe(text);
  });

  it.each(LANGUAGES)('puts the professional exchange behind „Für Fachpersonen“ and leaves it out of the feedback (%s)', (language) => {
    const f = appContent(language);
    expect(page(f.pfade.kontakt)).toContain(`href="${f.pfade.fachkraefte}" class="app-back"`);
    const t = PROFESSIONAL_TEXTS[language].contact;
    expect(texts(f.pfade.kontakt)).toEqual([t.topics, ...t.topicsList, t.privacy]);
    // The notice on patient data is read before the form, not after typing.
    expect(mainPart(f.pfade.kontakt).querySelector('.app-article > p:last-of-type + div form')).not.toBeNull();
    const back = mainPart(f.pfade.rueckmeldung);
    expect(back.querySelector('form [name="art"]')).not.toBeNull();
    expect(back.querySelectorAll('input[name="art"]')).toHaveLength(3);
    expect(back.querySelector('.app-article')).toBeNull();
    expect([...back.querySelectorAll('.app-intro')].map((x) => x.textContent)).toEqual([...aboutAppTexts(language).feedback]);
    expect([...back.querySelectorAll('a')].map((a) => a.getAttribute('href'))).not.toContain(f.pfade.kontakt);
  });
});

describe('Legal notice and privacy policy', () => {
  it.each(LANGUAGES)('are pages of the app like all others: same header, same layout, no new window (%s)', (language) => {
    const f = appContent(language);
    const own = ['de', 'en', 'fr'].includes(language);
    for (const path of [f.pfade.datenschutz, f.pfade.impressum]) {
      const dok = new DOMParser().parseFromString(page(path), 'text/html');
      expect(dok.querySelector('.app-back')!.getAttribute('href'), path).toBe(f.pfade.info);
      expect(dok.querySelectorAll('h1'), path).toHaveLength(1);
      expect(dok.querySelector('h1')!.textContent, path).not.toMatch(/[()]/);
      const text = dok.querySelector('.app-content > .app-article')!;
      expect(text.getAttribute('lang'), path).toBe(own ? null : 'en');
      expect(text.textContent, path).toContain('Tagwerkerstraße 32');
      expect(dok.querySelector('meta[name="robots"]')!.getAttribute('content')!.includes('noindex'), path).toBe(!own || path === f.pfade.impressum);
      if (!own) expect(text.innerHTML, path).toContain(`href="${f.pfade.rueckmeldung}"`);
    }
    for (const a of mainPart(f.pfade.info).querySelectorAll('.app-paths a')) expect(a.hasAttribute('target')).toBe(false);
  });
});

describe('_redirects', () => {
  it('has all static rules before the placeholder rules, otherwise Cloudflare does not evaluate them', () => {
    const rules = readFileSync('public/_redirects', 'utf8').split('\n').filter((z) => z && !z.startsWith('#')).map((z) => z.split(/\s+/)[0]);
    const placeholder = rules.map((q) => /\*|\/:/.test(q));
    expect(placeholder.slice(placeholder.indexOf(true)).every(Boolean)).toBe(true);
  });
});
