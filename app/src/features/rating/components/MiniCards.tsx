import { Text, View } from 'react-native';

import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { crestOf } from '@/shared/theme/cardArt';
import { Avatar, PlayerLink, SideScroll } from '@/shared/ui';

import { useMiniCards, type MiniCard } from '../api/useMiniCards';
import { formatRating } from '../model/cardDisplay';
import { CardSample } from './CardSample';

/** A player of a list, as the match sends them. */
export type ListedPlayer = {
  id?: string;
  displayName?: string;
  photoUrl?: string | null;
  guest?: boolean;
  deleted?: boolean;
};

const WIDTH = 94;
const HEIGHT = 132;

/**
 * The cards of the players of a side (US-73, #331), small and still, in a row that scrolls when it
 * is longer than its room. A tap opens the profile. A guest has a plain place: no card, no profile.
 */
export function MiniCards({
  players,
  everyone,
  label,
}: {
  players: readonly ListedPlayer[];
  /** All the players of the page: both sides are read in one request. */
  everyone: readonly ListedPlayer[];
  /** For screen readers: "Les cartes de Les Bleus". */
  label: string;
}) {
  const cards = useMiniCards(
    everyone.flatMap(({ id, guest }) => (id && !guest ? [id] : [])),
    DEFAULT_SPORT,
  );
  // The page says the same without them: no message when they can't be read.
  if (players.length === 0 || cards.isError) return null;
  return (
    <SideScroll on="surface" contentClassName="gap-1.5" accessibilityLabel={label}>
      {players.map((player) => (
        <PlayerLink
          key={player.id}
          playerId={player.guest ? null : player.id}
          name={player.displayName ?? ''}
          className="rounded-xl hover:bg-raised"
        >
          <Place player={player} card={cards.data?.[player.id ?? '']} />
        </PlayerLink>
      ))}
    </SideScroll>
  );
}

function Place({ player, card }: { player: ListedPlayer; card: MiniCard | undefined }) {
  const name = player.displayName ?? '';
  return (
    <View className="items-center gap-0.5 pb-1" style={{ width: WIDTH }}>
      <View className="items-center justify-center" style={{ width: WIDTH, height: HEIGHT }}>
        {card?.look ? (
          <CardSample
            look={card.look}
            badge={crestOf({
              title: card.atout,
              family: card.atoutFamily,
              tier: card.atoutTier,
              code: card.atoutCode,
            })}
            face={{
              name,
              value: formatRating(card.overallValue),
              title: card.atout ?? null,
              photoUri: apiUrl(card.photoUrl) ?? null,
            }}
            mini
            width={WIDTH}
            height={HEIGHT}
          />
        ) : (
          // A guest's place, or a card on its way: the same size, so nothing moves when it comes.
          <View
            className="items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line"
            style={{ width: WIDTH - 18, height: HEIGHT - 16 }}
          >
            {player.guest ? (
              <>
                <Avatar name={name || '?'} photoUri={apiUrl(player.photoUrl)} size={34} />
                {player.deleted ? null : (
                  <Text className="font-body text-[11px] text-ink-muted">Sans l’app</Text>
                )}
              </>
            ) : null}
          </View>
        )}
      </View>
      <Text numberOfLines={1} className="px-1 text-center font-body-semibold text-xs text-ink">
        {name}
      </Text>
    </View>
  );
}
