import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** The line icons of the mock-ups, 24-unit grid, drawn with the text colour passed in. */
export type IconName =
  | 'home'
  | 'calendar'
  | 'star'
  | 'card'
  | 'player-card'
  | 'paw'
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
  | 'share'
  | 'download'
  | 'trash';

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
      {/* A collectible player card: a portrait frame, the player's head and shoulders, the rating
          strip at the bottom ("Ma carte", #233). */}
      {name === 'player-card' ? (
        <>
          <Rect {...stroke} x={4.5} y={2.5} width={15} height={19} rx={3} />
          <Circle {...stroke} cx={12} cy={9} r={2.6} />
          <Path {...stroke} d="M7.8 15.5c.9-1.8 2.4-2.7 4.2-2.7s3.3.9 4.2 2.7M8 18.5h8" />
        </>
      ) : null}
      {/* A paw print: the pack (#233), teams and friends. */}
      {name === 'paw' ? (
        <>
          <Path
            {...stroke}
            d="M12 12.5c-2.6 0-5 2.6-5 5 0 1.6 1.2 2.5 2.6 2.5 1 0 1.6-.5 2.4-.5s1.4.5 2.4.5c1.4 0 2.6-.9 2.6-2.5 0-2.4-2.4-5-5-5z"
          />
          <Circle {...stroke} cx={8.6} cy={6.2} r={1.9} />
          <Circle {...stroke} cx={15.4} cy={6.2} r={1.9} />
          <Circle {...stroke} cx={4.6} cy={10.6} r={1.7} />
          <Circle {...stroke} cx={19.4} cy={10.6} r={1.7} />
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
      {name === 'download' ? <Path {...stroke} d="M12 3v12M7 10l5 5 5-5M4 21h16" /> : null}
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
      {/* A football boot seen from the side, studs under the sole (assists, #54). */}
      {name === 'boot' ? (
        <>
          <Path
            {...stroke}
            d="M3 16.5V14c0-1.4 1-2.3 2.4-2.3H8l2.4-5.2h3.4l1 4.3c3.3.3 6.2 1.5 6.2 3.6v2.1z"
          />
          <Path {...stroke} d="M11 9l2.4.9M10.2 10.8l2.4.9" />
          <Path {...stroke} d="M5.5 16.5v2.3M9.5 16.5v2.3M13.5 16.5v2.3M17.5 16.5v2.3" />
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
