import { calls, expect, test } from './helpers';

test('status bar, dialogs and keyboard follow the choice', async ({ page }) => {
  await page.goto('/de/help/appearance/');
  const last = async (plugin: string) => (await calls(page, plugin)).filter((a) => a.method !== 'addListener').at(-1)?.optionen;
  await expect.poll(() => last('Appearance')).toEqual({ choice: 'system' });
  await expect.poll(() => last('SystemBars')).toEqual({ style: 'LIGHT' });
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await expect.poll(() => last('Appearance')).toEqual({ choice: 'dunkel' });
  await expect.poll(() => last('SystemBars')).toEqual({ style: 'DARK' });
});
