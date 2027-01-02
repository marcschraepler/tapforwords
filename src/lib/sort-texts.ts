/**
 * How things change places, in the same words everywhere: the first sentence stands above the list, the help adds the second.
 * Only the noun differs (docs/ios-hig-audit-and-design-system.md, section 41).
 */
import type { Language } from './bases';

export type Sortable = 'tiles' | 'topics' | 'statements';
type SortText = [swap: string, drag: string];

export const SORT_TEXTS: Record<Language, Record<Sortable, SortText>> = {
  de: {
    tiles: ['Tippen Sie nacheinander auf die sechs Punkte zweier Kacheln, um ihre Plätze zu tauschen.', 'Sie können die Kacheln auch ziehen.'],
    topics: ['Tippen Sie nacheinander auf die sechs Punkte zweier Themen, um ihre Plätze zu tauschen.', 'Sie können die Themen auch ziehen.'],
    statements: ['Tippen Sie nacheinander auf die sechs Punkte zweier Aussagen, um ihre Plätze zu tauschen.', 'Sie können die Aussagen auch ziehen.'],
  },
  en: {
    tiles: ['Tap the six dots on one tile, then on another, to swap their places.', 'You can also drag the tiles.'],
    topics: ['Tap the six dots on one topic, then on another, to swap their places.', 'You can also drag the topics.'],
    statements: ['Tap the six dots on one statement, then on another, to swap their places.', 'You can also drag the statements.'],
  },
  fr: {
    tiles: ['Touchez les six points d’une case, puis ceux d’une autre, pour échanger leurs places.', 'Vous pouvez aussi faire glisser les cases.'],
    topics: ['Touchez les six points d’un thème, puis ceux d’un autre, pour échanger leurs places.', 'Vous pouvez aussi faire glisser les thèmes.'],
    statements: ['Touchez les six points d’une phrase, puis ceux d’une autre, pour échanger leurs places.', 'Vous pouvez aussi faire glisser les phrases.'],
  },
  it: {
    tiles: ['Tocchi i sei punti di una casella e poi quelli di un’altra per scambiarle di posto.', 'Può anche trascinare le caselle.'],
    topics: ['Tocchi i sei punti di un tema e poi quelli di un altro per scambiarli di posto.', 'Può anche trascinare i temi.'],
    statements: ['Tocchi i sei punti di una frase e poi quelli di un’altra per scambiarle di posto.', 'Può anche trascinare le frasi.'],
  },
  sv: {
    tiles: ['Tryck på de sex prickarna på två rutor, en i taget, så byter de plats.', 'Du kan också dra rutorna.'],
    topics: ['Tryck på de sex prickarna på två ämnen, ett i taget, så byter de plats.', 'Du kan också dra ämnena.'],
    statements: ['Tryck på de sex prickarna på två meningar, en i taget, så byter de plats.', 'Du kan också dra meningarna.'],
  },
  es: {
    tiles: ['Toque los seis puntos de una casilla y luego los de otra para intercambiar sus lugares.', 'También puede arrastrar las casillas.'],
    topics: ['Toque los seis puntos de un tema y luego los de otro para intercambiar sus lugares.', 'También puede arrastrar los temas.'],
    statements: ['Toque los seis puntos de una frase y luego los de otra para intercambiar sus lugares.', 'También puede arrastrar las frases.'],
  },
  pt: {
    tiles: ['Toque nos seis pontos de um bloco e depois nos de outro para trocá-los de lugar.', 'Você também pode arrastar os blocos.'],
    topics: ['Toque nos seis pontos de um tema e depois nos de outro para trocá-los de lugar.', 'Você também pode arrastar os temas.'],
    statements: ['Toque nos seis pontos de uma frase e depois nos de outra para trocá-las de lugar.', 'Você também pode arrastar as frases.'],
  },
  nl: {
    tiles: ['Tik na elkaar op de zes puntjes van twee tegels om ze van plaats te wisselen.', 'U kunt de tegels ook slepen.'],
    topics: ['Tik na elkaar op de zes puntjes van twee onderwerpen om ze van plaats te wisselen.', 'U kunt de onderwerpen ook slepen.'],
    statements: ['Tik na elkaar op de zes puntjes van twee zinnen om ze van plaats te wisselen.', 'U kunt de zinnen ook slepen.'],
  },
  pl: {
    tiles: ['Dotknij kolejno sześciu kropek przy dwóch kafelkach, aby zamienić je miejscami.', 'Możesz też przeciągać kafelki.'],
    topics: ['Dotknij kolejno sześciu kropek przy dwóch tematach, aby zamienić je miejscami.', 'Możesz też przeciągać tematy.'],
    statements: ['Dotknij kolejno sześciu kropek przy dwóch zdaniach, aby zamienić je miejscami.', 'Możesz też przeciągać zdania.'],
  },
  tr: {
    tiles: ['Yerlerini değiştirmek için iki kutucuğun altı noktasına art arda dokunun.', 'Kutucukları sürükleyebilirsiniz de.'],
    topics: ['Yerlerini değiştirmek için iki konunun altı noktasına art arda dokunun.', 'Konuları sürükleyebilirsiniz de.'],
    statements: ['Yerlerini değiştirmek için iki cümlenin altı noktasına art arda dokunun.', 'Cümleleri sürükleyebilirsiniz de.'],
  },
  uk: {
    tiles: ['Торкніться по черзі шести крапок біля двох плиток, щоб поміняти їх місцями.', 'Плитки можна також перетягувати.'],
    topics: ['Торкніться по черзі шести крапок біля двох тем, щоб поміняти їх місцями.', 'Теми можна також перетягувати.'],
    statements: ['Торкніться по черзі шести крапок біля двох фраз, щоб поміняти їх місцями.', 'Фрази можна також перетягувати.'],
  },
  ru: {
    tiles: ['Коснитесь по очереди шести точек у двух плиток, чтобы поменять их местами.', 'Плитки можно также перетаскивать.'],
    topics: ['Коснитесь по очереди шести точек у двух тем, чтобы поменять их местами.', 'Темы можно также перетаскивать.'],
    statements: ['Коснитесь по очереди шести точек у двух фраз, чтобы поменять их местами.', 'Фразы можно также перетаскивать.'],
  },
  zh: {
    tiles: ['先后点两张图卡的六个圆点，就能交换它们的位置。', '也可以拖动图卡。'],
    topics: ['先后点两个主题的六个圆点，就能交换它们的位置。', '也可以拖动主题。'],
    statements: ['先后点两句话的六个圆点，就能交换它们的位置。', '也可以拖动句子。'],
  },
};
