import sharp from 'sharp';
import { calls, expect, test } from './helpers';

for (const plattformName of ['android', 'ios'] as const)
  test.describe(plattformName, () => {
    test.use({ plattformName });

    test('Drawing on a photo: stays after a restart and is not written into the recovery copy', async ({ page, dateien }) => {
      const buffer = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#1e3cc8' } }).jpeg().toBuffer();
      const button = page.locator('[data-app-draw-photo]');
      const middle = () =>
        page.locator('[data-app-canvas]').evaluate((c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(c.width / 2, c.height / 2, 1, 1).data]);

      await page.goto('/de/draw/');
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button.click()]);
      await chooser.setFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer });
      await expect(button).toHaveText('Foto wechseln');
      const r = (await page.locator('[data-app-canvas]').boundingBox())!;
      await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
      await expect.poll(async () => (await middle())[0]).toBeGreaterThan(180);

      await page.waitForTimeout(500);
      await page.reload();
      await expect(button).toHaveText('Foto wechseln');
      await expect.poll(async () => (await middle())[0]).toBeGreaterThan(180);
      expect(Object.values(dateien).filter((d) => d.includes('/9j/'))).toEqual([]);
      expect((await calls(page, 'Share')).length + (await calls(page, 'Save')).length).toBe(0);
    });
  });
