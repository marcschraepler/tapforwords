import { aufrufe, expect, test } from './hilfen';

test('Statusleiste, Dialoge und Tastatur folgen der Wahl', async ({ page }) => {
  await page.goto('/de/help/appearance/');
  const letzte = async (plugin: string) => (await aufrufe(page, plugin)).filter((a) => a.methode !== 'addListener').at(-1)?.optionen;
  await expect.poll(() => letzte('Darstellung')).toEqual({ wahl: 'hell' });
  await expect.poll(() => letzte('SystemBars')).toEqual({ style: 'LIGHT' });
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await expect.poll(() => letzte('Darstellung')).toEqual({ wahl: 'dunkel' });
  await expect.poll(() => letzte('SystemBars')).toEqual({ style: 'DARK' });
});
