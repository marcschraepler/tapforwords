import { checkSize, type TileSize } from '../tile-size';
import { remove, read, write, STORAGE_KEYS } from './storage';

export const readSize = (): TileSize => checkSize(read(STORAGE_KEYS.TILE_SIZE));

/** `false` if the browser refuses to store. */
export function saveSize(choice: TileSize): boolean {
  if (choice === 'standard') remove(STORAGE_KEYS.TILE_SIZE);
  else write(STORAGE_KEYS.TILE_SIZE, choice);
  return readSize() === choice;
}
