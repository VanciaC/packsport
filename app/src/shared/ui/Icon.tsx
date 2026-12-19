import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** The line icons of the mock-ups, 24-unit grid, drawn with the text colour passed in. */
export type IconName =
  | 'home'
  | 'calendar'
  | 'star'
  | 'card'
  | 'trophy'
  | 'shield'
  | 'team'
  | 'check'
  | 'arrow-right'
  | 'logout'
  | 'chevron-right'
  | 'clock'
  | 'ball'
  | 'assist'
  | 'boot'
  | 'user-plus'
  | 'more'
  | 'close'
  | 'plus'
  | 'share'
  | 'download'
  | 'trash'
  | 'settings'
  | 'flip'
  | 'pencil'
  | 'eye-off'
  | 'trend-up'
  | 'target'
  | 'pin'
  | 'frame'
  | 'picture'
  | 'aura'
  | 'drop'
  | 'plate'
  | 'photo-left'
  | 'photo-center'
  | 'photo-right'
  | 'crest'
  | 'spark'
  | 'heart'
  | 'undo'
  | 'shuffle'
  | 'pause'
  | 'veil'
  | 'play'
  | 'send'
  | 'bell';

/** The icons made of one line: the card editor's (#319). */
const LINES: Partial<Record<IconName, string>> = {
  frame: 'M5 3h14l2 3v12l-9 4-9-4V6zM8 7h8v8l-4 2-4-2z',
  picture: 'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 5M15.5 8.5h.01',
  aura: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1',
  drop: 'M12 2.5s7 7.5 7 12a7 7 0 0 1-14 0c0-4.500 7-12 7-12z',
  plate: 'M4 5h17l-3 14H1zM10 9l-1 6M14 9l-1 6',
  'photo-left': 'M4 3h16v18H4zM9 6.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4M15.500 7v3M8 14h8M8 17.500h8',
  'photo-center':
    'M4 3h16v18H4zM12.500 6.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4M7.500 6.500v2.500M8 14h8M8 17.500h8',
  'photo-right': 'M4 3h16v18H4zM15 6.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4M8.500 7v3M8 14h8M8 17.500h8',
  crest:
    'M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5zM12 7.5l1.3 2.7 3 .4-2.2 2 .6 3-2.700-1.500-2.700 1.500.6-3-2.200-2 3-.4z',
  spark:
    'M12 2l2.600 6.600L21.500 9l-5.300 4.500L18 20.500 12 16.700 6 20.500l1.800-7L2.500 9l6.900-.4z',
  heart:
    'M12 20.500 4 12.700a5.200 5.200 0 0 1 0-7.400 5.200 5.200 0 0 1 7.300 0l.7.8.7-.8a5.200 5.200 0 0 1 7.300 0 5.200 5.200 0 0 1 0 7.400z',
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  shuffle: 'M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5',
  pause: 'M8 5v14M16 5v14',
  veil: 'M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0',
  play: 'M7 4l12 8-12 8z',
};

export function Icon({
  name,
  color,
  size = 22,
  strokeWidth = 2,
}: {
  name: IconName;
  color: string;
  size?: number;
  strokeWidth?: number;
}) {
  const stroke = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {LINES[name] ? <Path {...stroke} d={LINES[name]} /> : null}
      {name === 'eye-off' ? (
        // An eye crossed out: a player not seen enough to be rated (US-21).
        <Path
          {...stroke}
          d="M3 3l18 18M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-2.6 3.6M6.6 6.6C4.3 8 2.7 10.2 2 12c1 2.5 5 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"
        />
      ) : null}
      {name === 'pencil' ? (
        // Edit what it sits on (a team's crest, #175).
        <Path {...stroke} d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z M14.5 5.5l3 3" />
      ) : null}
      {name === 'trend-up' ? (
        // A line going up: a category in progress (US-36).
        <Path {...stroke} d="M4 17l6-6 4 4 6-7M14 8h6v6" />
      ) : null}
      {name === 'target' ? (
        // Two rings: the point to work on (US-36).
        <>
          <Circle {...stroke} cx={12} cy={12} r={8} />
          <Circle {...stroke} cx={12} cy={12} r={3} />
        </>
      ) : null}
      {name === 'flip' ? (
        // Two arrows chasing each other: turn the card over (#222).
        <Path {...stroke} d="M4 12a8 8 0 0 1 14-5.3M20 3v4h-4M20 12a8 8 0 0 1-14 5.3M4 21v-4h4" />
      ) : null}
      {name === 'home' ? (
        <Path {...stroke} d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
      ) : null}
      {name === 'calendar' ? (
        <>
          <Rect {...stroke} x={3} y={5} width={18} height={16} rx={2} />
          <Path {...stroke} d="M3 10h18M8 3v4M16 3v4" />
        </>
      ) : null}
      {name === 'star' ? (
        <Path
          {...stroke}
          d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"
        />
      ) : null}
      {name === 'card' ? (
        <>
          <Rect {...stroke} x={5} y={3} width={14} height={18} rx={2} />
          <Path {...stroke} d="M9 8h6M9 12h6M9 16h3" />
        </>
      ) : null}
      {name === 'team' ? (
        <>
          <Circle {...stroke} cx={9} cy={8} r={4} />
          <Path {...stroke} d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5" />
        </>
      ) : null}
      {name === 'user-plus' ? (
        <>
          <Circle {...stroke} cx={10} cy={8} r={4} />
          <Path {...stroke} d="M3 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6" />
        </>
      ) : null}
      {/* A cross: decline (a request, an invitation), #289. */}
      {name === 'close' ? <Path {...stroke} d="M6 6l12 12M18 6L6 18" /> : null}
      {name === 'plus' ? <Path {...stroke} d="M12 5v14M5 12h14" /> : null}
      {/* Three dots: more actions, in a window that names them (#289). */}
      {name === 'more' ? (
        <>
          <Circle cx={5} cy={12} r={1.8} fill={color} />
          <Circle cx={12} cy={12} r={1.8} fill={color} />
          <Circle cx={19} cy={12} r={1.8} fill={color} />
        </>
      ) : null}
      {name === 'download' ? <Path {...stroke} d="M12 3v12M7 10l5 5 5-5M4 21h16" /> : null}
      {/* A cog: the settings (#254). */}
      {name === 'settings' ? (
        <>
          <Path
            {...stroke}
            d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
          />
          <Circle {...stroke} cx={12} cy={12} r={3} />
        </>
      ) : null}
      {name === 'trash' ? (
        <Path {...stroke} d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" />
      ) : null}
      {name === 'share' ? (
        <>
          <Circle {...stroke} cx={18} cy={5} r={3} />
          <Circle {...stroke} cx={6} cy={12} r={3} />
          <Circle {...stroke} cx={18} cy={19} r={3} />
          <Path {...stroke} d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
        </>
      ) : null}
      {name === 'check' ? <Path {...stroke} d="M5 12.5l4.5 4.5L19 7.5" /> : null}
      {/* A paper plane: a request sent to a player (#373). */}
      {name === 'send' ? <Path {...stroke} d="M22 2L11 13M22 2l-7 20-4-9-9-4z" /> : null}
      {/* A bell: the notifications of this device (#381). */}
      {name === 'bell' ? (
        <Path
          {...stroke}
          d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"
        />
      ) : null}
      {name === 'arrow-right' ? <Path {...stroke} d="M4 12h15M13 6l6 6-6 6" /> : null}
      {name === 'chevron-right' ? <Path {...stroke} d="M9 5l7 7-7 7" /> : null}
      {/* A football: the pentagon in the middle and its seams (goals, #54). */}
      {name === 'ball' ? (
        <>
          <Circle {...stroke} cx={12} cy={12} r={9} />
          <Path {...stroke} d="M12 8l3.3 2.4-1.3 3.9h-4l-1.3-3.9z" />
          <Path
            {...stroke}
            d="M12 8V3.5M15.3 10.4l4.2-1.4M14 14.3l2.6 3.5M10 14.3l-2.6 3.5M8.7 10.4L4.5 9"
          />
        </>
      ) : null}
      {/*
        A modern low-cut football boot seen from the side (#254): the heel on the left, the collar
        dipping to the laces, a long vamp tapering to the toe; a speed stripe and studs under the
        sole (assists, #54).
      */}
      {name === 'boot' ? (
        <>
          <Path
            {...stroke}
            d="M3.5 16.5c-.6 0-1-.4-1-1v-4c0-.8.6-1.4 1.4-1.4h1.3c1 0 1.8-.6 2.2-1.5l.6-1.4c.3-.7 1-1.2 1.8-1.2h.8c.6 0 1 .5 1.1 1.1.2 1.4 1.5 2.5 3.4 2.9l3.5.7c1.7.3 2.9 1.6 2.9 3.2v.6c0 1.1-.9 2-2 2z"
          />
          <Path {...stroke} d="M12.6 9.4l1.3-1.5M14.8 10.2l1.3-1.5" />
          <Path {...stroke} d="M6.5 13.6c3.2.3 6.6-.1 9.5-1.4" />
          <Path {...stroke} d="M5 16.5v2M8.5 16.5v2M15 16.5v2M18.5 16.5v2" />
        </>
      ) : null}
      {/* A pass: the ball's curved path to a teammate, an arrow at its end (assists, #54). */}
      {name === 'assist' ? (
        <>
          <Circle {...stroke} cx={5} cy={18} r={2} />
          <Path {...stroke} d="M7 16.5C10 9 14 6.5 20 6" />
          <Path {...stroke} d="M16.5 3.5L20 6l-2.6 3.3" />
        </>
      ) : null}
      {name === 'pin' ? (
        <>
          <Path
            {...stroke}
            d="M12 21s-6.5-6.1-6.5-11.2A6.5 6.5 0 0 1 18.5 9.8C18.5 14.9 12 21 12 21z"
          />
          <Circle {...stroke} cx={12} cy={9.8} r={2.4} />
        </>
      ) : null}
      {name === 'clock' ? (
        <>
          <Circle {...stroke} cx={12} cy={13} r={8} />
          <Path {...stroke} d="M12 9v4l2.5 2.5M9 2h6" />
        </>
      ) : null}
      {name === 'logout' ? (
        <>
          <Path {...stroke} d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
          <Path {...stroke} d="M10 16l-4-4 4-4M6 12h10" />
        </>
      ) : null}
      {name === 'shield' ? (
        <Path {...stroke} d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" />
      ) : null}
      {name === 'trophy' ? (
        <>
          <Path {...stroke} d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
          <Path {...stroke} d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
        </>
      ) : null}
    </Svg>
  );
}
