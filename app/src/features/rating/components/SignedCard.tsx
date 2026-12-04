import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, FlipCard, Icon, Notice, SectionTitle } from '@/shared/ui';

import { formatRating } from '../model/cardDisplay';
import { signedRatingTitle, signedScoreRows, signersLabel } from '../model/signedRatings';
import { IdentityCard } from './IdentityCard';

type PlayerCard = components['schemas']['PlayerCardResponse'];
type SignedRating = components['schemas']['SignedRatingResponse'];

/** Avatars stacked on the front before the label takes over. */
const STACKED = 3;

/**
 * The card, and who signed their rating (US-58, #222). Without a signed rating, the card alone.
 * With some, the bottom of the front shows the signers' avatars stacked, "Signé par
 * Bob, Chloé +2" and a flip icon; a tap turns the card over, and its back lists who signed and the
 * rating they gave, per category. "Retourner la carte", at the same place on the back as the
 * signers on the front, turns it back; on the web, so do Escape and a click beside the card.
 * This replaced a list under the card, which took too much room.
 */
export function SignedCard({
  card,
  selected,
  onSelect,
}: {
  card: PlayerCard;
  selected?: number;
  onSelect?: (index: number) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const signed = card.signedRatings ?? [];
  const label = signersLabel(signed);

  const frame = useRef<ComponentRef<typeof View>>(null);

  // On the web, Escape or a click beside the card turns it back, like closing a dialog.
  useEffect(() => {
    if (Platform.OS !== 'web' || !flipped) return;
    // react-native-web renders a View as a DOM element.
    const node = frame.current as unknown as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFlipped(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (node && !node.contains(event.target as Node)) setFlipped(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [flipped]);

  if (!label) return <IdentityCard card={card} selected={selected} onSelect={onSelect} />;

  return (
    <View ref={frame}>
      <FlipCard
        flipped={flipped}
        front={
          <IdentityCard
            card={card}
            selected={selected}
            onSelect={onSelect}
            signers={
              <SignersStrip signed={signed} label={label} onPress={() => setFlipped(true)} />
            }
          />
        }
        back={<SignedBack signed={signed} onBack={() => setFlipped(false)} />}
      />
    </View>
  );
}

/**
 * When the match's only anonymous rating waits for another one (RG-05): the player is told why
 * it does not count yet. Under the card, since it is no signer's.
 */
export function AnonymousWaitingNotice({ card }: { card: PlayerCard }) {
  if (!card.anonymousWaiting) return null;
  return (
    <Notice
      tone="info"
      message="Une note anonyme attend une deuxième note anonyme avant de compter : à côté des notes signées, elle serait reconnaissable."
    />
  );
}

/**
 * The bar at the bottom of both faces, the same size at the same place: on the front it names
 * the signers, on the back it turns the card back, so the finger does not move.
 */
function FlipBar({
  label,
  accessibilityLabel,
  onPress,
  children,
}: {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  /** Before the label, as tall as the avatars: the signers' faces on the front. */
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className="h-12 flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 active:opacity-80"
    >
      {children}
      <Text numberOfLines={1} className="min-w-0 flex-1 font-body-semibold text-sm text-ink">
        {label}
      </Text>
      <Icon name="flip" size={18} color={colors.brand} />
    </Pressable>
  );
}

/** On the front: the signers' faces, who they are, and the way to the back. */
function SignersStrip({
  signed,
  label,
  onPress,
}: {
  signed: SignedRating[];
  label: string;
  onPress: () => void;
}) {
  return (
    <FlipBar
      label={label}
      accessibilityLabel={`${label}. Retourner la carte pour voir leurs notes`}
      onPress={onPress}
    >
      <View className="flex-row">
        {signed.slice(0, STACKED).map((rating, index) => (
          <View key={rating.raterId ?? index} style={{ marginLeft: index === 0 ? 0 : -10 }}>
            <Avatar
              name={rating.raterName ?? ''}
              photoUri={apiUrl(rating.raterPhotoUrl)}
              size={28}
              ring="surface"
            />
          </View>
        ))}
      </View>
    </FlipBar>
  );
}

/** The back: every signer, the overall they gave and their rating per category. */
function SignedBack({ signed, onBack }: { signed: SignedRating[]; onBack: () => void }) {
  return (
    <View className="flex-1 gap-3 overflow-hidden rounded-3xl border border-line bg-surface p-4">
      <SectionTitle>Notes signées</SectionTitle>
      <Text className="font-body text-sm text-ink-muted">
        Ces joueurs ont choisi de signer leur note.
      </Text>
      {/* As tall as the front: more signers scroll inside. */}
      {/* On the web, a thin scrollbar in the border colour, like the page's lines, rather than the
          browser's own. Phones show their own discreet indicator. */}
      <ScrollView
        nestedScrollEnabled
        className="flex-1 [scrollbar-color:rgb(var(--color-line))_transparent] [scrollbar-width:thin]"
        contentContainerClassName="gap-2.5"
      >
        {signed.map((rating, index) => (
          <SignedRow key={rating.raterId ?? index} rating={rating} />
        ))}
      </ScrollView>
      <FlipBar
        label="Retourner la carte"
        accessibilityLabel="Retourner la carte"
        onPress={onBack}
      />
    </View>
  );
}

function SignedRow({ rating }: { rating: SignedRating }) {
  const name = rating.raterName ?? '';
  return (
    <View
      accessible
      accessibilityLabel={`${signedRatingTitle(rating)}. ${signedScoreRows(rating)
        .map((row) => `${row.name} ${row.value}`)
        .join(', ')}`}
      className="gap-2 rounded-xl border border-line bg-canvas p-3"
    >
      <View className="flex-row items-center gap-3">
        <Avatar name={name} photoUri={apiUrl(rating.raterPhotoUrl)} size={36} />
        <Text numberOfLines={1} className="min-w-0 flex-1 font-body-semibold text-base text-ink">
          <Text className="font-body-bold">{name}</Text> t’a donné
        </Text>
        <View className="rounded-lg bg-highlight px-2.5 py-0.5">
          <Text className="font-display text-xl text-on-highlight">
            {formatRating(rating.overall)}
          </Text>
        </View>
      </View>
      <View className="flex-row flex-wrap gap-1.5">
        {signedScoreRows(rating).map((row) => (
          <View
            key={row.code}
            className="min-w-[48px] flex-1 items-center rounded-lg bg-surface px-1.5 py-1"
          >
            <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
              {row.short}
            </Text>
            <Text className="font-display text-base text-ink">{row.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
