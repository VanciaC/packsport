import { channels, ink, newCanvas, ORIGIN_X, ORIGIN_Y, WORLD_H, WORLD_W } from './canvas';
import { fragment, SHADER_H, SHADER_W, VERTEX } from './matter.glsl';
import type { Ctx, Palette, Plate } from './types';

/** A matter ready to be computed. */
type Program = {
  program: WebGLProgram;
  t: WebGLUniformLocation | null;
  k: (WebGLUniformLocation | null)[];
};

type Matter = {
  gl: WebGLRenderingContext;
  canvas: HTMLCanvasElement;
  /** Tells whether a program is ready without waiting for it, where the browser can. */
  parallel: { COMPLETION_STATUS_KHR: number } | null;
  /** By number: null while it is being prepared, or for good if it cannot be. */
  programs: Map<number, Program | null>;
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
  // One triangle that covers the whole drawing.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return {
    gl,
    canvas,
    parallel: gl.getExtension('KHR_parallel_shader_compile'),
    programs: new Map(),
    cut: newCanvas(SHADER_W, SHADER_H),
  };
}

/** Who painted a card without a matter that was not ready: told once it is. */
const listeners = new Set<() => void>();

/** Calls back at the next matter that gets ready. Gives what stops it. */
export function onMatterReady(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** How often a program being prepared is looked at, in ms. */
const CHECK = 40;

/**
 * Prepares the program of a matter. Asking for its result at once would hold the page until it is
 * there (#338), so the browser is left to it, on its side, and asked now and then.
 */
function prepare(source: Matter, m: number) {
  const { gl, parallel, programs } = source;
  programs.set(m, null);
  const program = gl.createProgram();
  for (const [type, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment(m)],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'a');
  gl.linkProgram(program);
  const look = () => {
    // Taken back meanwhile: the next painting starts again with another one.
    if (matter !== source || gl.isContextLost()) return;
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      setTimeout(look, CHECK);
      return;
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    programs.set(m, {
      program,
      t: gl.getUniformLocation(program, 't'),
      k: ['k1', 'k2', 'k3'].map((name) => gl.getUniformLocation(program, name)),
    });
    const told = [...listeners];
    listeners.clear();
    told.forEach((listener) => listener());
  };
  setTimeout(look, CHECK);
}

/** Computes a matter into `matter.canvas`; false when it is not ready: the card goes without. */
function compute(source: Matter, m: number, t: number, palette?: Palette): boolean {
  const ready = source.programs.get(m);
  if (!ready) {
    if (ready === undefined) prepare(source, m);
    ink.missing = true;
    return false;
  }
  const { gl } = source;
  gl.useProgram(ready.program);
  gl.uniform1f(ready.t, t % 600);
  if (palette)
    ready.k.forEach((uniform, i) =>
      gl.uniform3fv(uniform, vivid(palette[Math.min(i, palette.length - 1)])),
    );
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return true;
}

const TEXTURES: Record<string, { canvas: HTMLCanvasElement; frame: number }> = {};

/** A matter in its own colours, for a background, in the card's tint if it has one. */
function live(m: number, t: number): HTMLCanvasElement {
  const key = m + (ink.tint?.join() ?? '');
  const texture = (TEXTURES[key] ??= { canvas: newCanvas(SHADER_W, SHADER_H), frame: -1 });
  const source = getMatter();
  if (texture.frame === ink.frame || !source) return texture.canvas;
  if (!compute(source, m, t)) return texture.canvas;
  texture.frame = ink.frame;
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
  if (!source || !compute(source, m, t, p)) return;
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
