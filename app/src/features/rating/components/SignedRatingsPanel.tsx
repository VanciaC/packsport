import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, Icon, Notice, Panel } from '@/shared/ui';

import { formatRating } from '../model/cardDisplay';
import { hasSignedBlock, signedRatingTitle, signedScoreRows } from '../model/signedRatings';

type PlayerCard = components['schemas']['PlayerCardResponse'];
type SignedRating = components['schemas']['SignedRatingResponse'];

/**
 * "Notes signées" (US-58), on a one-match card: who signed, "Hugo t’a donné 7.5", and on a tap
 * the rating they gave per category; several can be open at once, to compare them. When the match's only anonymous rating waits for another
 * one (RG-05), the player is told why it does not count yet. Nothing when neither applies.
 */
export function SignedRatingsPanel({ card }: { card: PlayerCard }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  if (!hasSignedBlock(card)) return null;
  const signed = card.signedRatings ?? [];

  return (
    <Panel dense title="Notes signées" hint="Ces joueurs ont choisi de signer leur note.">
      {signed.map((rating) => (
        <SignedRow
          key={rating.raterId}
          rating={rating}
          open={open.has(rating.raterId ?? '')}
          onToggle={() => setOpen(toggled(open, rating.raterId ?? ''))}
        />
      ))}
      {card.anonymousWaiting ? (
        <Notice
          tone="info"
          message="Une note anonyme attend une deuxième note anonyme avant de compter : à côté des notes signées, elle serait reconnaissable."
        />
      ) : null}
    </Panel>
  );
}

/** The open rows with this one opened, or closed if it was open: the others stay as they are. */
function toggled(open: ReadonlySet<string>, raterId: string): ReadonlySet<string> {
  const next = new Set(open);
  if (!next.delete(raterId)) next.add(raterId);
  return next;
}

function SignedRow({
  rating,
  open,
  onToggle,
}: {
  rating: SignedRating;
  open: boolean;
  onToggle: () => void;
}) {
  const { colors } = useTheme();
  const name = rating.raterName ?? '';
  return (
    <View className="gap-2 rounded-xl border border-line bg-canvas p-3">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${signedRatingTitle(rating)}, voir le détail`}
        onPress={onToggle}
        className="flex-row items-center gap-3"
      >
        <Avatar name={name} photoUri={apiUrl(rating.raterPhotoUrl)} size={40} />
        <Text className="min-w-0 flex-1 font-body-semibold text-base text-ink">
          <Text className="font-body-bold">{name}</Text> t’a donné
        </Text>
        <View className="rounded-lg bg-highlight px-2.5 py-0.5">
          <Text className="font-display text-xl text-on-highlight">
            {formatRating(rating.overall)}
          </Text>
        </View>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <Icon name="chevron-right" size={18} color={colors['ink-muted']} />
        </View>
      </Pressable>
      {open ? (
        <View className="flex-row flex-wrap gap-1.5">
          {signedScoreRows(rating).map((row) => (
            <View
              key={row.code}
              accessibilityLabel={`${row.name} ${row.value}`}
              className="min-w-[56px] flex-1 items-center rounded-lg bg-surface px-2 py-1.5"
            >
              <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
                {row.short}
              </Text>
              <Text className="font-display text-lg text-ink">{row.value}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
