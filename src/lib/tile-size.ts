export const TILE_SIZES = [
  { wert: 'standard', per: 6 },
  { wert: 'gross', per: 4 },
  { wert: 'sehr-gross', per: 2 },
] as const;
export type TileSize = (typeof TILE_SIZES)[number]['wert'];
export const checkSize = (value: unknown): TileSize => TILE_SIZES.find((g) => g.wert === value)?.wert ?? 'standard';
export const perPage = (value: unknown): number => TILE_SIZES.find((g) => g.wert === checkSize(value))!.per;
