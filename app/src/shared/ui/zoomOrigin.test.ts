import { markZoom, takeZoom, ZOOM_PULL, ZOOM_SCALE, ZOOM_TTL_MS, zoomEntrance } from './zoomOrigin';

describe('zoom origin (#291)', () => {
  it('gives the tap once', () => {
    markZoom({ x: 10, y: 20 }, 1000);
    expect(takeZoom(1100)).toEqual({ x: 10, y: 20 });
    expect(takeZoom(1200)).toBeNull();
  });

  it('forgets a tap that opened nothing in time', () => {
    markZoom({ x: 10, y: 20 }, 1000);
    expect(takeZoom(1000 + ZOOM_TTL_MS + 1)).toBeNull();
  });

  it('starts the page small, shifted towards the tap', () => {
    expect(zoomEntrance({ x: 400, y: 100 }, { width: 400, height: 800 })).toEqual({
      x: Math.round(200 * ZOOM_PULL),
      y: Math.round(-300 * ZOOM_PULL),
      scale: ZOOM_SCALE,
    });
  });

  it('only grows from the centre when the tap was there', () => {
    expect(zoomEntrance({ x: 200, y: 400 }, { width: 400, height: 800 })).toEqual({
      x: 0,
      y: 0,
      scale: ZOOM_SCALE,
    });
  });
});
