import { cardArt } from './pieces';
import { radarArt } from './radarArt';

const HEX = /^#[0-9a-f]{6}$/i;

describe('radarArt (#367)', () => {
  it('a plain card: a soft orb, the colours of its frame', () => {
    const art = radarArt(cardArt());
    expect(art.spark.kind).toBe('orb');
    expect(art.rim).toHaveLength(5);
    [...art.rim, ...art.inside, art.light, art.shade, art.edge].forEach((c) =>
      expect(c).toMatch(HEX),
    );
  });

  it('follows the colour the player picked', () => {
    const red = radarArt(cardArt({ accent: 'RED' }));
    const blue = radarArt(cardArt({ accent: 'BLUE' }));
    expect(red.light).not.toBe(blue.light);
    expect(red.shade).not.toBe(blue.shade);
  });

  it('shines after the aura', () => {
    expect(radarArt(cardArt({ aura: 'DERBY' })).spark.kind).toBe('flame');
    expect(radarArt(cardArt({ aura: 'COLD_BLOOD' })).spark.kind).toBe('crystal');
    expect(radarArt(cardArt({ aura: 'BIG_NIGHT' })).spark.kind).toBe('twinkle');
    expect(radarArt(cardArt({ aura: 'COUNTER' })).spark.kind).toBe('rings');
    expect(radarArt(cardArt({ aura: 'DERBY' })).spark.halo).toBe('#FF4D42');
  });
});
