import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { palette } from '@/shared/theme';

/**
 * public/ is served as is, outside the theme and its ESLint rule: these checks keep the
 * manifest and the page template in line with the palette and the icons on disk.
 */
const PUBLIC = join(__dirname, '../../../public');
const read = (file: string) => readFileSync(join(PUBLIC, file));

type Icon = { src: string; sizes: string; purpose: string };
const manifest = JSON.parse(read('manifest.webmanifest').toString('utf8')) as {
  display: string;
  start_url: string;
  background_color: string;
  theme_color: string;
  icons: Icon[];
};

/** Width and height from the PNG header (IHDR chunk). */
function pngSize(file: string) {
  const png = read(file);
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
}

describe('web app manifest', () => {
  test('opens like an app, on the home screen', () => {
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
  });

  test('uses the dark canvas, the colour of the mock-ups', () => {
    expect(manifest.background_color).toBe(palette.dark.canvas);
    expect(manifest.theme_color).toBe(palette.dark.canvas);
  });

  test('has the icons browsers ask for, at their real size', () => {
    const sizes = manifest.icons.map((icon) => `${icon.sizes} ${icon.purpose}`);
    expect(sizes).toEqual(
      expect.arrayContaining(['192x192 any', '512x512 any', '512x512 maskable']),
    );
    for (const icon of manifest.icons) {
      expect(pngSize(icon.src)).toBe(icon.sizes);
    }
  });
});

describe('page template', () => {
  const html = read('index.html').toString('utf8');

  test('links the manifest and the iOS icon', () => {
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
    expect(html).toContain('href="/icons/apple-touch-icon.png"');
    expect(pngSize('icons/apple-touch-icon.png')).toBe('180x180');
  });

  test('colours the browser bar with each theme canvas', () => {
    expect(html).toContain(`content="${palette.light.canvas}"`);
    expect(html).toContain(`content="${palette.dark.canvas}"`);
    expect(html.toLowerCase()).toContain(`background-color: ${palette.dark.canvas.toLowerCase()}`);
    expect(html.toLowerCase()).toContain(`background-color: ${palette.light.canvas.toLowerCase()}`);
  });
});
