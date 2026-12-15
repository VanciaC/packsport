import { channels, ink, newCanvas, ORIGIN_X, ORIGIN_Y, WORLD_H, WORLD_W } from './canvas';
import { FRAGMENT, SHADER_H, SHADER_W, VERTEX } from './matter.glsl';
import type { Ctx, Palette, Plate } from './types';

type Matter = {
  gl: WebGLRenderingContext;
  canvas: HTMLCanvasElement;
  t: WebGLUniformLocation | null;
  m: WebGLUniformLocation | null;
  k: (WebGLUniformLocation | null)[];
  /** Where an aura is cut out before it is laid on the card. */
  cut: HTMLCanvasElement;
};

let matter: Matter | null | undefined;

/** One for all the cards, made with the first one; null without WebGL: no matter, the rest shows. */
function getMatter(): Matter | null {
  if (matter === undefined) matter = createMatter();
  return matter && !matter.gl.isContextLost() ? matter : null;
}

function createMatter(): Matter | null {
  const canvas = newCanvas(SHADER_W, SHADER_H);
  // The browser may take the graphics card back, e.g. in the background: made again when needed.
  canvas.addEventListener('webglcontextlost', () => {
    matter = undefined;
  });
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  // One triangle that covers the whole drawing.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  return {
    gl,
    canvas,
    t: gl.getUniformLocation(program, 't'),
    m: gl.getUniformLocation(program, 'm'),
    k: ['k1', 'k2', 'k3'].map((name) => gl.getUniformLocation(program, name)),
    cut: newCanvas(SHADER_W, SHADER_H),
  };
}

/** Computes a matter into `matter.canvas`. */
function compute({ gl, t: time, m: mode }: Matter, m: number, t: number) {
  gl.uniform1f(time, t % 600);
  gl.uniform1i(mode, m);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

const TEXTURES: Record<string, { canvas: HTMLCanvasElement; frame: number }> = {};

/** A matter in its own colours, for a background, in the card's tint if it has one. */
function live(m: number, t: number): HTMLCanvasElement {
  const key = m + (ink.tint?.join() ?? '');
  const texture = (TEXTURES[key] ??= { canvas: newCanvas(SHADER_W, SHADER_H), frame: -1 });
  const source = getMatter();
  if (texture.frame === ink.frame || !source) return texture.canvas;
  texture.frame = ink.frame;
  compute(source, m, t);
  const c = texture.canvas.getContext('2d')!;
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.clearRect(0, 0, SHADER_W, SHADER_H);
  c.drawImage(source.canvas, 0, 0);
  const tint = ink.tint;
  if (tint) {
    c.globalCompositeOperation = 'color';
    const g = c.createLinearGradient(0, 0, SHADER_W, SHADER_H);
    tint.forEach((colour, i) => g.addColorStop(i / Math.max(1, tint.length - 1), colour));
    c.fillStyle = g;
    c.fillRect(0, 0, SHADER_W, SHADER_H);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(source.canvas, 0, 0);
  }
  return texture.canvas;
}

/** The saturated hue: a pale colour turns grey once added to the navy page. */
const vivid = (hex: string): number[] => {
  const rgb = channels(hex);
  const low = Math.min(...rgb) * 0.8;
  const high = Math.max(...rgb);
  return high - low < 60
    ? rgb.map((x) => (x / 255) * 0.8)
    : rgb.map((x) => (x - low) / (high - low));
};

/**
 * A matter in the card's palette, kept only where `mask` is: the card's blurred silhouette, so an
 * aura follows the outline, or its metal.
 */
export function aura(
  c: Ctx,
  m: number,
  t: number,
  p: Palette,
  mask: HTMLCanvasElement,
  strength: number,
) {
  const source = getMatter();
  if (!source) return;
  source.k.forEach((uniform, i) =>
    source.gl.uniform3fv(uniform, vivid(p[Math.min(i, p.length - 1)])),
  );
  compute(source, m, t);
  const cut = source.cut.getContext('2d')!;
  cut.globalCompositeOperation = 'copy';
  cut.drawImage(source.canvas, 0, 0);
  cut.globalCompositeOperation = 'destination-in';
  cut.drawImage(mask, 0, 0, SHADER_W, SHADER_H);
  c.save();
  c.globalCompositeOperation = 'lighter';
  // Over 1, laid twice.
  for (let left = strength; left > 0; left -= 1) {
    c.globalAlpha = Math.min(1, left);
    c.drawImage(source.cut, -ORIGIN_X, -ORIGIN_Y, WORLD_W, WORLD_H);
  }
  c.restore();
}

/** A matter over the whole background. */
export function wash(
  c: Ctx,
  m: number,
  t: number,
  strength = 1,
  mode: GlobalCompositeOperation = 'lighter',
) {
  c.save();
  c.globalCompositeOperation = mode;
  c.globalAlpha *= strength;
  c.drawImage(live(m, t), -ORIGIN_X, -ORIGIN_Y, WORLD_W, WORLD_H);
  c.restore();
}

/** An aura around the card: `wide`, or close to it. */
export const smoke = (
  c: Ctx,
  m: number,
  t: number,
  p: Palette,
  R: Plate,
  strength: number,
  wide?: number,
) => aura(c, m, t, p, wide ? R.B : R.A, strength);
