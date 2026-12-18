import { alpha, mix, NAVY, WHITE } from './canvas';
import type { CardArt } from './pieces';
import type { EffectName } from './types';

/**
 * How the selected point of the radar shines (#367), after the card's aura: a twinkle for the
 * lights of the night, a flame for the fire, a crystal for the cold, rings for the pulses, a soft
 * orb otherwise.
 */
export type RadarSpark = 'twinkle' | 'flame' | 'crystal' | 'rings' | 'orb';

const SPARKS: Partial<Record<EffectName, RadarSpark>> = {
  stars: 'twinkle',
  galaxy: 'twinkle',
  genie: 'twinkle',
  foil: 'twinkle',
  shine: 'twinkle',
  laurel: 'twinkle',
  spots: 'twinkle',
  fire: 'flame',
  plume: 'flame',
  frost: 'crystal',
  caustic: 'crystal',
  hex: 'crystal',
  speed: 'rings',
  ecg: 'rings',
  impact: 'rings',
  flare: 'rings',
  halo: 'rings',
};

/** The player's own view, as the dark theme's `self`: it reads on the badge's night inside. */
const SELF = '#4FC3FF';

/** The gem of a card with no colour picked: the yellow of the app. */
const DEFAULT_GEM = ['#FFD23F', '#E08A12'];

/** The colours of the radar badge, all from the card's pieces. */
export type RadarArt = {
  /** The badge's metal edge, from its light to its shadow: the card's frame. */
  rim: readonly string[];
  /** Inside the badge, from the light to the corners: a night pitch like the card's. */
  inside: readonly [string, string, string];
  /** The gem, one colour from its top (`light`) to its bottom (`shade`), the same on every face. */
  light: string;
  shade: string;
  /** Its glow, its ridges and its edge. */
  glow: string;
  ridge: string;
  edge: string;
  /** The rings and spokes of the scale, faint on the night inside. */
  scale: string;
  /** The player's own view (RG-15), dashed over the gem: a light sky blue on the night inside. */
  self: string;
  /** The luminous point: its colours and its way of shining. */
  spark: { core: string; halo: string; kind: RadarSpark };
};

/**
 * #367: the radar dressed like the player's card. The gem is in the colour the player picked
 * (else the frame's), the edge in the frame's metal, the sheen and the point in the aura's
 * colours, the point shining after the aura's effect.
 */
export function radarArt(art: CardArt): RadarArt {
  // A card with no colour picked writes in the app's yellow: so does its gem.
  const [main, deep = main, bright] = art.dyed ? art.palette : DEFAULT_GEM;
  const [metal, metalDeep = metal] = art.metal;
  const glow = art.glow[0] ?? main;
  return {
    rim: [
      mix(metal, WHITE, 0.7),
      metal,
      mix(metalDeep, NAVY, 0.35),
      mix(metal, WHITE, 0.4),
      metalDeep,
    ],
    inside: [mix(NAVY, main, 0.22), mix(NAVY, WHITE, 0.06), NAVY],
    light: mix(bright ?? main, WHITE, 0.15),
    shade: mix(main, deep, 0.6),
    glow,
    ridge: alpha(WHITE, 0.14),
    edge: mix(main, WHITE, 0.75),
    scale: alpha(mix(WHITE, main, 0.3), 0.16),
    self: SELF,
    spark: { core: WHITE, halo: glow, kind: SPARKS[art.fx] ?? 'orb' },
  };
}
