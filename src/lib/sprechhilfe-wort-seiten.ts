/** Texte rund um „Wort finden“ für Hilfeseite, Anleitung, Desktop-Spalte, „Über“ und „Forschung“. Der Anbieter steht nur als Platzhalter. */
import type { Sprache } from './sprechhilfe-basen';

export interface WortSeitenTexte {
  einstieg: string;
  schritte: { beschreiben: string; antippen: string; zeigen: string };
  beispielWort: string;
  gutZuWissen: string;
  oeffnen: string;
  anleitung: string;
  hilfe: string;
  desktop: { titel: string; text: string; hinweis: string };
  ueber: { titel: string; text: string; kurz: string; zugang: string };
  forschung: { bereich: string; titel: string; text: [string, string] };
}

export const WORT_SEITEN: Record<Sprache, WortSeitenTexte> = {
  de: {
    einstieg: 'Sie wissen, was Sie meinen, aber das Wort fehlt?',
    schritte: { beschreiben: 'Beschreiben', antippen: 'Wort antippen', zeigen: 'Zeigen und vorlesen' },
    beispielWort: 'Föhn',
    gutZuWissen: 'Gut zu wissen',
    oeffnen: 'Wort finden öffnen',
    anleitung: 'Ein Wort fehlt? Unter „Worte“ beschreiben.',
    hilfe: 'Hilfe zu „Wort finden“',
    desktop: {
      titel: 'Wenn ein Wort fehlt',
      text: 'Beschreiben Sie, was Sie meinen. {anbieter} schlägt passende Wörter vor, Tap for Words zeigt sie groß und liest sie vor.',
      hinweis: '← In der Anwendung: „Worte“, dann „Wort finden“.',
    },
    ueber: {
      titel: 'Fehlendes Wort finden',
      text: 'Beschreiben, was gemeint ist: {anbieter} schlägt bis zu drei Wörter vor. Das passende Wort anzeigen, vorlesen lassen und speichern.',
      kurz: 'Beschreiben und passende Wörter erhalten.',
      zugang: '„Wort finden“ braucht Internet und sendet Ihre Beschreibung an {anbieter}.',
    },
    forschung: {
      bereich: 'Wortfindung',
      titel: 'Umschreiben, wenn das Wort fehlt',
      text: [
        'Wer ein Wort nicht findet, kann beschreiben, was gemeint ist. Das Umschreiben wird auch in der Aphasietherapie als Strategie genutzt.',
        '„Wort finden“ übergibt die Beschreibung an {anbieter} und bekommt bis zu drei Vorschläge zurück. Die Auswahl trifft die Person selbst. Zum Einsatz von KI-Sprachmodellen bei Aphasie gibt es erste Studien.',
      ],
    },
  },
  en: {
    einstieg: 'You know what you mean, but the word is missing?',
    schritte: { beschreiben: 'Describe it', antippen: 'Tap the word', zeigen: 'Show it and hear it' },
    beispielWort: 'Hairdryer',
    gutZuWissen: 'Good to know',
    oeffnen: 'Open Find a word',
    anleitung: 'Missing a word? Describe it under “Words”.',
    hilfe: 'Help with “Find a word”',
    desktop: {
      titel: 'When a word is missing',
      text: 'Describe what you mean. {anbieter} suggests matching words, Tap for Words shows them large and reads them aloud.',
      hinweis: '← In the app: “Words”, then “Find a word”.',
    },
    ueber: {
      titel: 'Find a missing word',
      text: 'Describe what you mean: {anbieter} suggests up to three words. Show the right word, have it read aloud and save it.',
      kurz: 'Describe it and get matching words.',
      zugang: '“Find a word” needs the internet and sends your description to {anbieter}.',
    },
    forschung: {
      bereich: 'Word finding',
      titel: 'Describing when the word is missing',
      text: [
        'People who cannot find a word can describe what they mean. Describing is also used as a strategy in aphasia therapy.',
        '“Find a word” passes the description to {anbieter} and gets up to three suggestions back. The person makes the choice. First studies exist on the use of AI language models in aphasia.',
      ],
    },
  },
  fr: {
    einstieg: 'Vous savez ce que vous voulez dire, mais le mot vous manque ?',
    schritte: { beschreiben: 'Décrire', antippen: 'Toucher le mot', zeigen: 'Montrer et écouter' },
    beispielWort: 'Sèche-cheveux',
    gutZuWissen: 'Bon à savoir',
    oeffnen: 'Ouvrir Trouver un mot',
    anleitung: 'Un mot manque ? Décrivez-le sous « Mots ».',
    hilfe: 'Aide pour « Trouver un mot »',
    desktop: {
      titel: 'Quand un mot manque',
      text: 'Décrivez ce que vous voulez dire. {anbieter} propose des mots, Tap for Words les affiche en grand et les lit à voix haute.',
      hinweis: '← Dans l’application : « Mots », puis « Trouver un mot ».',
    },
    ueber: {
      titel: 'Trouver un mot manquant',
      text: 'Décrivez ce que vous voulez dire : {anbieter} propose jusqu’à trois mots. Affichez le bon mot, faites-le lire et enregistrez-le.',
      kurz: 'Décrire et recevoir des mots qui conviennent.',
      zugang: '« Trouver un mot » nécessite Internet et envoie votre description à {anbieter}.',
    },
    forschung: {
      bereich: 'Recherche du mot',
      titel: 'Décrire quand le mot manque',
      text: [
        'Une personne qui ne trouve pas un mot peut décrire ce qu’elle veut dire. Cette stratégie est aussi utilisée dans la thérapie de l’aphasie.',
        '« Trouver un mot » transmet la description à {anbieter} et reçoit jusqu’à trois propositions. C’est la personne qui choisit. Il existe de premières études sur l’usage des modèles de langage d’IA dans l’aphasie.',
      ],
    },
  },
  it: {
    einstieg: 'Sa che cosa intende, ma le manca la parola?',
    schritte: { beschreiben: 'Descrivere', antippen: 'Toccare la parola', zeigen: 'Mostrare e ascoltare' },
    beispielWort: 'Asciugacapelli',
    gutZuWissen: 'Buono a sapersi',
    oeffnen: 'Apri Trovare una parola',
    anleitung: 'Manca una parola? La descriva in «Parole».',
    hilfe: 'Guida a «Trovare una parola»',
    desktop: {
      titel: 'Quando manca una parola',
      text: 'Descriva che cosa intende. {anbieter} propone parole adatte, Tap for Words le mostra in grande e le legge ad alta voce.',
      hinweis: '← Nell’app: «Parole», poi «Trovare una parola».',
    },
    ueber: {
      titel: 'Trovare una parola che manca',
      text: 'Descriva che cosa intende: {anbieter} propone fino a tre parole. Mostri la parola giusta, la faccia leggere ad alta voce e la salvi.',
      kurz: 'Descrivere e ricevere parole adatte.',
      zugang: '«Trovare una parola» richiede internet e invia la sua descrizione a {anbieter}.',
    },
    forschung: {
      bereich: 'Ricerca della parola',
      titel: 'Descrivere quando manca la parola',
      text: [
        'Chi non trova una parola può descrivere che cosa intende. Questa strategia è usata anche nella terapia dell’afasia.',
        '«Trovare una parola» passa la descrizione a {anbieter} e riceve fino a tre proposte. È la persona a scegliere. Esistono primi studi sull’uso dei modelli linguistici di IA nell’afasia.',
      ],
    },
  },
  es: {
    einstieg: '¿Sabe lo que quiere decir, pero le falta la palabra?',
    schritte: { beschreiben: 'Describir', antippen: 'Tocar la palabra', zeigen: 'Mostrar y escuchar' },
    beispielWort: 'Secador',
    gutZuWissen: 'Conviene saber',
    oeffnen: 'Abrir Encontrar una palabra',
    anleitung: '¿Falta una palabra? Descríbala en «Palabras».',
    hilfe: 'Ayuda para «Encontrar una palabra»',
    desktop: {
      titel: 'Cuando falta una palabra',
      text: 'Describa lo que quiere decir. {anbieter} propone palabras adecuadas, Tap for Words las muestra en grande y las lee en voz alta.',
      hinweis: '← En la aplicación: «Palabras» y luego «Encontrar una palabra».',
    },
    ueber: {
      titel: 'Encontrar la palabra que falta',
      text: 'Describa lo que quiere decir: {anbieter} propone hasta tres palabras. Muestre la palabra adecuada, escúchela en voz alta y guárdela.',
      kurz: 'Describir y recibir palabras adecuadas.',
      zugang: '«Encontrar una palabra» necesita internet y envía su descripción a {anbieter}.',
    },
    forschung: {
      bereich: 'Búsqueda de palabras',
      titel: 'Describir cuando falta la palabra',
      text: [
        'Quien no encuentra una palabra puede describir lo que quiere decir. Esta estrategia también se utiliza en la terapia de la afasia.',
        '«Encontrar una palabra» pasa la descripción a {anbieter} y recibe hasta tres propuestas. La persona elige. Existen primeros estudios sobre el uso de modelos de lenguaje de IA en la afasia.',
      ],
    },
  },
  pt: {
    einstieg: 'Sabe o que quer dizer, mas falta a palavra?',
    schritte: { beschreiben: 'Descrever', antippen: 'Tocar na palavra', zeigen: 'Mostrar e ouvir' },
    beispielWort: 'Secador',
    gutZuWissen: 'Bom saber',
    oeffnen: 'Abrir Encontrar uma palavra',
    anleitung: 'Falta uma palavra? Descreva-a em “Palavras”.',
    hilfe: 'Ajuda para “Encontrar uma palavra”',
    desktop: {
      titel: 'Quando falta uma palavra',
      text: 'Descreva o que quer dizer. {anbieter} sugere palavras adequadas, o Tap for Words mostra-as em tamanho grande e lê-as em voz alta.',
      hinweis: '← No aplicativo: “Palavras” e depois “Encontrar uma palavra”.',
    },
    ueber: {
      titel: 'Encontrar a palavra que falta',
      text: 'Descreva o que quer dizer: {anbieter} sugere até três palavras. Mostre a palavra certa, ouça-a em voz alta e guarde-a.',
      kurz: 'Descrever e receber palavras adequadas.',
      zugang: '“Encontrar uma palavra” precisa de internet e envia a sua descrição para {anbieter}.',
    },
    forschung: {
      bereich: 'Procura de palavras',
      titel: 'Descrever quando falta a palavra',
      text: [
        'Quem não encontra uma palavra pode descrever o que quer dizer. Essa estratégia também é usada na terapia da afasia.',
        '“Encontrar uma palavra” passa a descrição para {anbieter} e recebe até três sugestões. A escolha é da própria pessoa. Existem primeiros estudos sobre o uso de modelos de linguagem de IA na afasia.',
      ],
    },
  },
  nl: {
    einstieg: 'U weet wat u bedoelt, maar het woord ontbreekt?',
    schritte: { beschreiben: 'Beschrijven', antippen: 'Op het woord tikken', zeigen: 'Laten zien en voorlezen' },
    beispielWort: 'Föhn',
    gutZuWissen: 'Goed om te weten',
    oeffnen: 'Woord zoeken openen',
    anleitung: 'Een woord kwijt? Beschrijf het onder “Woorden”.',
    hilfe: 'Hulp bij ‘Woord zoeken’',
    desktop: {
      titel: 'Als een woord ontbreekt',
      text: 'Beschrijf wat u bedoelt. {anbieter} stelt passende woorden voor, Tap for Words toont ze groot en leest ze voor.',
      hinweis: '← In de app: ‘Woorden’, daarna ‘Woord zoeken’.',
    },
    ueber: {
      titel: 'Een ontbrekend woord vinden',
      text: 'Beschrijf wat u bedoelt: {anbieter} stelt maximaal drie woorden voor. Toon het juiste woord, laat het voorlezen en sla het op.',
      kurz: 'Beschrijven en passende woorden krijgen.',
      zugang: '“Woord zoeken” heeft internet nodig en stuurt uw beschrijving naar {anbieter}.',
    },
    forschung: {
      bereich: 'Woordvinding',
      titel: 'Omschrijven als het woord ontbreekt',
      text: [
        'Wie een woord niet kan vinden, kan beschrijven wat hij of zij bedoelt. Omschrijven wordt ook in de afasietherapie als strategie gebruikt.',
        '“Woord zoeken” geeft de beschrijving door aan {anbieter} en krijgt maximaal drie suggesties terug. De persoon kiest zelf. Er zijn eerste studies naar het gebruik van AI-taalmodellen bij afasie.',
      ],
    },
  },
  pl: {
    einstieg: 'Wiesz, co masz na myśli, ale brakuje Ci słowa?',
    schritte: { beschreiben: 'Opisz', antippen: 'Dotknij słowa', zeigen: 'Pokaż i odtwórz' },
    beispielWort: 'Suszarka',
    gutZuWissen: 'Warto wiedzieć',
    oeffnen: 'Otwórz Znajdź słowo',
    anleitung: 'Brakuje słowa? Opisz je w zakładce „Słowa”.',
    hilfe: 'Pomoc: „Znajdź słowo”',
    desktop: {
      titel: 'Gdy brakuje słowa',
      text: 'Opisz, co masz na myśli. {anbieter} podpowie pasujące słowa, a Tap for Words pokaże je w dużym rozmiarze i odczyta na głos.',
      hinweis: '← W aplikacji: „Słowa”, potem „Znajdź słowo”.',
    },
    ueber: {
      titel: 'Znajdowanie brakującego słowa',
      text: 'Opisz, co masz na myśli: {anbieter} podpowie do trzech słów. Pokaż właściwe słowo, odtwórz je na głos i zapisz.',
      kurz: 'Opisz i otrzymaj pasujące słowa.',
      zugang: '„Znajdź słowo” wymaga internetu i wysyła Twój opis do {anbieter}.',
    },
    forschung: {
      bereich: 'Znajdowanie słów',
      titel: 'Opisywanie, gdy brakuje słowa',
      text: [
        'Osoba, która nie może znaleźć słowa, może opisać, co ma na myśli. Opisywanie jest też stosowane jako strategia w terapii afazji.',
        '„Znajdź słowo” przekazuje opis do {anbieter} i otrzymuje do trzech propozycji. Wyboru dokonuje sama osoba. Istnieją pierwsze badania nad użyciem modeli językowych AI w afazji.',
      ],
    },
  },
  sv: {
    einstieg: 'Vet du vad du menar, men ordet saknas?',
    schritte: { beschreiben: 'Beskriv', antippen: 'Tryck på ordet', zeigen: 'Visa och lyssna' },
    beispielWort: 'Hårtork',
    gutZuWissen: 'Bra att veta',
    oeffnen: 'Öppna Hitta ett ord',
    anleitung: 'Saknas ett ord? Beskriv det under ”Ord”.',
    hilfe: 'Hjälp med ”Hitta ett ord”',
    desktop: {
      titel: 'När ett ord saknas',
      text: 'Beskriv vad du menar. {anbieter} föreslår passande ord, Tap for Words visar dem stort och läser upp dem.',
      hinweis: '← I appen: ”Ord”, sedan ”Hitta ett ord”.',
    },
    ueber: {
      titel: 'Hitta ett ord som saknas',
      text: 'Beskriv vad du menar: {anbieter} föreslår upp till tre ord. Visa rätt ord, få det uppläst och spara det.',
      kurz: 'Beskriv och få passande ord.',
      zugang: '”Hitta ett ord” kräver internet och skickar din beskrivning till {anbieter}.',
    },
    forschung: {
      bereich: 'Ordfinnande',
      titel: 'Beskriva när ordet saknas',
      text: [
        'Den som inte hittar ett ord kan beskriva vad som menas. Att beskriva används också som strategi i afasiterapi.',
        '”Hitta ett ord” skickar beskrivningen till {anbieter} och får upp till tre förslag tillbaka. Personen väljer själv. Det finns första studier om användningen av AI-språkmodeller vid afasi.',
      ],
    },
  },
};
