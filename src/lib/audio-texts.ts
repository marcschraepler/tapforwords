import { sentenceFrom, appContent, type Language } from './app';
import { cardSpeech } from './card';

/** Everything the Sprechhilfe speaks on its own. Custom sentences and free text are never part of it. */
export function fixedTexts(language: Language): string[] {
  const f = appContent(language);
  const texts = [
    ...f.antworten,
    ...f.library.phrases,
    ...f.esGehtUm,
    ...f.skala,
    ...f.situationen.flatMap((s) => [...s.felder, ...s.saetze]),
  ].map((s) => s.text);
  texts.push(f.karte.text, f.client.voiceTest, ...cardSpeech(f.karte));
  texts.push(...f.satzanfaenge.flatMap((a) => a.additions.map((e) => sentenceFrom(a, e))));
  return [...new Set(texts)];
}

/**
 * Former wording of sentences whose text has changed. People may have saved them as their own tiles, and without a
 * device voice only the recording makes those audible. Never offered any more, only kept.
 */
export const EARLIER_TEXTS: Partial<Record<Language, readonly string[]>> = {
  es: [
    'Estoy cansado.', 'Estoy contento.', 'Estoy enfadado.', 'Hagamos algo juntos.', 'Me siento cansado.', 'Me siento inseguro.', 'Me siento solo.',
    'Por favor, déme los documentos por escrito.', 'Por favor, déme una nueva cita.',
    'Me siento tranquilo.', 'Necesito descansar tranquilo.', 'No quiero estar solo.', 'Quiero decidir por mí mismo.', 'Quiero estar solo.',
  ],
  fr: ['Je me réjouis.', 'Je me sens faible.', 'Je me sens fragile.', 'Je me sens triste.'],
  it: ['Mi sento in ansia.', 'Mi sento triste.'],
  pt: [
    'Estou cansado.', 'Estou me sentindo calmo.', 'Estou me sentindo cansado.', 'Estou me sentindo inseguro.', 'Estou me sentindo sozinho.', 'Não quero ficar sozinho.',
    'Não quero ser incomodado.', 'Onde fica a saída?', 'Onde fica meu celular?', 'Onde fica meu filho?', 'Onde fica minha filha?', 'Onde fica o médico?', 'Obrigado pela atenção.', 'Obrigado pela paciência.', 'Quero ficar sozinho.', 'Vamos fazer algo juntos.',
  ],
  pl: ['Chcę sam decydować.', 'Czuję się zmęczony.', 'Nie chcę by mi przeszkadzano.', 'Nie chcę być sam.', 'Otrzymałem lub otrzymałam pismo i go nie rozumiem.'],
};

/** Every sentence that has a recording. */
export const recordedTexts = (language: Language): string[] => [...fixedTexts(language), ...(EARLIER_TEXTS[language] ?? [])];
