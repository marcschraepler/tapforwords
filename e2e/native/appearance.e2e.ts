import { aufrufe, expect, test } from './helpers';

test('status bar, dialogs and keyboard follow the choice', async ({ page }) => {
  await page.goto('/de/help/appearance/');
  const letzte = async (plugin: string) => (await aufrufe(page, plugin)).filter((a) => a.methode !== 'addListener').at(-1)?.optionen;
  await expect.poll(() => letzte('Darstellung')).toEqual({ wahl: 'hell' });
  await expect.poll(() => letzte('SystemBars')).toEqual({ style: 'LIGHT' });
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await expect.poll(() => letzte('Darstellung')).toEqual({ wahl: 'dunkel' });
  await expect.poll(() => letzte('SystemBars')).toEqual({ style: 'DARK' });
});
