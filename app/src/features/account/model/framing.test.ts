import { CENTERED, clamped, cropArea, dragged, MAX_ZOOM, photoRect, zoomed } from './framing';

// A landscape photo shown in a 200-point frame: at zoom 1 it is 400 x 200 points.
const wide = { width: 4000, height: 2000 };
const FRAME = 200;

describe('photoRect', () => {
  test('fits the shorter side to the frame and centers the photo', () => {
    expect(photoRect(CENTERED, wide, FRAME)).toEqual({
      left: -100,
      top: 0,
      width: 400,
      height: 200,
    });
  });

  test('zooms in from the center', () => {
    expect(photoRect({ zoom: 2, offsetX: 0, offsetY: 0 }, wide, FRAME)).toEqual({
      left: -300,
      top: -100,
      width: 800,
      height: 400,
    });
  });
});

describe('clamped', () => {
  test('keeps the photo over the whole frame', () => {
    // 100 points of photo stick out on each side: no further.
    expect(clamped({ zoom: 1, offsetX: 500, offsetY: -30 }, wide, FRAME)).toEqual({
      zoom: 1,
      offsetX: 100,
      offsetY: 0,
    });
  });

  test('keeps the zoom between 1 and the maximum', () => {
    expect(clamped({ zoom: 0.5, offsetX: 0, offsetY: 0 }, wide, FRAME).zoom).toBe(1);
    expect(clamped({ zoom: 10, offsetX: 0, offsetY: 0 }, wide, FRAME).zoom).toBe(MAX_ZOOM);
  });
});

describe('dragged', () => {
  test('moves the photo with the finger, up to its edge', () => {
    expect(dragged(CENTERED, 40, 0, wide, FRAME).offsetX).toBe(40);
    expect(dragged(CENTERED, 400, 0, wide, FRAME).offsetX).toBe(100);
  });
});

describe('zoomed', () => {
  test('keeps what is in the middle of the frame', () => {
    // Moved 50 points right at zoom 1; twice closer, the same point is 100 points away.
    expect(zoomed({ zoom: 1, offsetX: 50, offsetY: 0 }, 2, wide, FRAME)).toEqual({
      zoom: 2,
      offsetX: 100,
      offsetY: 0,
    });
  });

  test('zooming out pulls the photo back over the frame', () => {
    expect(zoomed({ zoom: 2, offsetX: 300, offsetY: 0 }, 1, wide, FRAME).offsetX).toBe(100);
  });
});

describe('cropArea', () => {
  test('centered, it is the square the API would crop without framing', () => {
    expect(cropArea(CENTERED, wide, FRAME)).toEqual({ x: 0.25, y: 0, width: 0.5, height: 1 });
  });

  test('dragged to the right, the frame shows the left of the photo', () => {
    expect(cropArea({ zoom: 1, offsetX: 100, offsetY: 0 }, wide, FRAME)).toEqual({
      x: 0,
      y: 0,
      width: 0.5,
      height: 1,
    });
  });

  test('zoomed in, a smaller area', () => {
    const area = cropArea({ zoom: 2, offsetX: 0, offsetY: 0 }, wide, FRAME);
    expect(area).toEqual({ x: 0.375, y: 0.25, width: 0.25, height: 0.5 });
  });

  test('a portrait photo', () => {
    const tall = { width: 1000, height: 1500 };
    // Pushed up to its bottom edge: the frame shows the bottom square.
    const area = cropArea({ zoom: 1, offsetX: 0, offsetY: -1000 }, tall, FRAME);
    expect(area.x).toBe(0);
    expect(area.width).toBe(1);
    expect(area.y).toBeCloseTo(1 / 3);
    expect(area.y + area.height).toBeCloseTo(1);
  });
});
