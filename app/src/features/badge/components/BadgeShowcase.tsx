import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Button, Collapse, Icon, Panel, useWideLayout } from '@/shared/ui';

import { usePlayerBadges } from '../api/useBadges';
import {
  levelText,
  profileShowcase,
  TIER_LABELS,
  type Badge,
  type TierGroup,
} from '../model/badges';
import { BadgeEmblem } from './BadgeEmblem';
import { TIER_FILL } from './tierColors';

/**
 * A player's showcase on their profile (US-35, #56). Quiet at first (US-72, #328): their three
 * rarest badges, and the others one tap away, by level. On my own profile, a link to all of mine.
 * Nothing for a guest.
 */
export function BadgeShowcase({ playerId, mine }: { playerId: string; mine: boolean }) {
  const wide = useWideLayout();
  const badges = usePlayerBadges(playerId, DEFAULT_SPORT);
  const [open, setOpen] = useState(false);
  const list = badges.data;
  if (!list) return null;
  const { featured, others } = profileShowcase(list);
  const hidden = others.reduce((sum, group) => sum + group.badges.length, 0);
  return (
    <Panel
      title="Badges"
      hint={list.length > 0 ? `${list.length} débloqué${list.length > 1 ? 's' : ''}` : undefined}
      action={
        mine ? (
          <Button
            label="Tous mes badges"
            variant="secondary"
            size="xs"
            onPress={() => router.push('/card?section=badges')}
          />
        ) : undefined
      }
    >
      {list.length === 0 ? (
        <Text className="font-body text-sm text-ink-muted">
          {mine
            ? 'Pas encore de badge : ils arrivent avec tes matchs validés.'
            : 'Pas encore de badge.'}
        </Text>
      ) : (
        <View>
          <View className="flex-row gap-2.5">
            {featured.map((badge) => (
              <Featured key={badge.code ?? badge.title} badge={badge} wide={wide} />
            ))}
          </View>
          <Collapse open={open}>
            <View className="gap-5 pt-5">
              {others.map((group) => (
                <Group key={group.tier ?? 'SINGLE'} group={group} />
              ))}
            </View>
          </Collapse>
          {hidden > 0 ? (
            <More
              open={open}
              label={
                open ? 'Réduire' : `Voir ${hidden > 1 ? `les ${hidden} autres` : 'l’autre badge'}`
              }
              onPress={() => setOpen(!open)}
            />
          ) : null}
        </View>
      )}
    </Panel>
  );
}

/** One of the rarest: its emblem, its name and its level. */
function Featured({ badge, wide }: { badge: Badge; wide: boolean }) {
  return (
    <View
      accessible
      accessibilityLabel={`${badge.title}, ${levelText(badge)}`}
      className={`min-w-0 flex-1 items-center rounded-2xl border border-line bg-canvas ${
        wide ? 'flex-row gap-3 px-4 py-3' : 'gap-1.5 px-1.5 py-3'
      }`}
    >
      <BadgeEmblem badge={badge} size={wide ? 52 : 46} />
      <View className={`min-w-0 gap-1 ${wide ? 'flex-1' : 'items-center'}`}>
        <Text
          numberOfLines={2}
          className={`font-display-bold text-base uppercase leading-[18px] text-ink ${wide ? '' : 'text-center'}`}
        >
          {badge.title}
        </Text>
        {badge.tier ? (
          <View className="flex-row items-center gap-1.5">
            <Dot tier={badge.tier} />
            <Text className="font-body-semibold text-xs text-ink-muted">
              {TIER_LABELS[badge.tier]}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** The other badges of one level: small, since only their names matter here. */
function Group({ group: { tier, badges } }: { group: TierGroup }) {
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2" accessibilityRole="header">
        {tier ? <Dot tier={tier} /> : null}
        <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
          {tier ? TIER_LABELS[tier] : 'Sans niveau'} · {badges.length}
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {badges.map((badge) => (
          <View
            key={badge.code ?? badge.title}
            accessible
            accessibilityLabel={`${badge.title}, ${levelText(badge)}`}
            className="flex-row items-center gap-1 rounded-full border border-line bg-canvas py-1 pl-1.5 pr-3.5"
          >
            <BadgeEmblem badge={badge} size={24} />
            <Text className="font-body-semibold text-[13px] text-ink">{badge.title}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const Dot = ({ tier }: { tier: NonNullable<Badge['tier']> }) => (
  <View className={`h-2.5 w-2.5 rounded-full border border-ink/20 ${TIER_FILL[tier]}`} />
);

function More({ open, label, onPress }: { open: boolean; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      className="mt-3 min-h-11 flex-row items-center justify-center gap-2 rounded-full active:bg-raised"
    >
      <Text className="font-body-semibold text-sm text-ink">{label}</Text>
      <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
        <Icon name="chevron-right" size={16} color={colors['ink-muted']} />
      </View>
    </Pressable>
  );
}
