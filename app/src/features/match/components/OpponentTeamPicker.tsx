import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useTeamsByHandle } from '@/features/team';
import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Button, Crest, TextField } from '@/shared/ui';

import type { OpponentTeam } from '../model/newMatch';

/**
 * A team of the app picked by its full code, never by a part of its name (US-53, #270): "Les
 * Lions#K7Q", or a player's handle for their teams. Once picked, the team shows with "Changer".
 * `excluded` (my own teams) is never offered.
 */
export function OpponentTeamPicker({
  value,
  onChange,
  excluded,
  pickLabel,
}: {
  value: OpponentTeam | null;
  onChange: (team: OpponentTeam | null) => void;
  excluded: ReadonlySet<string>;
  /** Read by screen readers before the team's code: "Défier", "Choisir". */
  pickLabel: string;
}) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const found = useTeamsByHandle(query);
  const results = (found.data ?? []).filter((candidate) => !excluded.has(candidate.id ?? ''));

  if (value) {
    return (
      <View className="flex-row items-center gap-3 rounded-xl border-2 border-brand bg-raised px-3 py-2">
        <Crest name={value.name} uri={apiUrl(value.crestUrl)} color={value.color} size={40} />
        <View className="min-w-0 flex-1">
          <Text className="font-display-bold text-base uppercase leading-5 text-ink">
            {value.name}
          </Text>
          <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
            {value.handle ? `@${value.handle}` : 'Invitée à dire qui a joué'}
          </Text>
        </View>
        <Button label="Changer" variant="secondary" size="xs" onPress={() => onChange(null)} />
      </View>
    );
  }
  return (
    <View className="gap-2">
      <TextField
        label="Identifiant d’une équipe ou d’un joueur"
        hint="Complet, avec le # : Les Bleus#X4K ou Hugo#K7Q."
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {found.handle && found.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Recherche" />
      ) : null}
      {found.handle && found.data && results.length === 0 ? (
        <Text className="font-body text-sm text-ink-muted">Aucune équipe pour {found.handle}.</Text>
      ) : null}
      {results.map((candidate) => (
        <Pressable
          key={candidate.id}
          accessibilityRole="button"
          accessibilityLabel={`${pickLabel} ${candidate.handle}`}
          onPress={() => {
            onChange({
              id: candidate.id ?? '',
              name: candidate.name ?? '',
              handle: candidate.handle ?? '',
              crestUrl: candidate.crestUrl ?? null,
              color: candidate.color ?? null,
            });
            setQuery('');
          }}
          className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2 active:border-brand active:bg-raised"
        >
          <Crest
            name={candidate.name ?? ''}
            uri={apiUrl(candidate.crestUrl)}
            color={candidate.color}
            size={40}
          />
          <View className="min-w-0 flex-1">
            <Text className="font-body-semibold text-sm text-ink">{candidate.name}</Text>
            <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
              @{candidate.handle} · {candidate.memberCount ?? 0} membre
              {(candidate.memberCount ?? 0) > 1 ? 's' : ''}
            </Text>
          </View>
          <Text className="font-body-bold text-sm text-brand">Choisir</Text>
        </Pressable>
      ))}
    </View>
  );
}
