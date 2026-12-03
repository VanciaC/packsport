import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, TextField, useDebouncedValue } from '@/shared/ui';

import { useCenterSearch } from '../api/useCenterSearch';
import {
  centerDetail,
  centerLabel,
  searchableText,
  SUGGESTIONS,
  type PickedCenter,
} from '../model/centers';

/**
 * "Lieu" (#89): typing offers the centers of the list; picking one keeps it, typing on drops it.
 * A place that is not in the list stays as free text.
 */
export function CenterField({
  location,
  center,
  onChange,
  maxLength,
}: {
  location: string;
  center: PickedCenter | null;
  onChange: (value: { location: string; center: PickedCenter | null }) => void;
  maxLength: number;
}) {
  const { colors } = useTheme();
  const text = searchableText(location, center);
  const query = useDebouncedValue(text);
  const searching = text !== null;
  const found = useCenterSearch(searching ? query : null);
  const suggestions = (found.data ?? []).slice(0, SUGGESTIONS);

  return (
    <View className="gap-2">
      <TextField
        label="Lieu"
        hint={
          center
            ? 'Centre de la liste.'
            : 'Le nom du centre ou la ville, puis choisis-le ; sinon, le lieu reste en texte libre.'
        }
        value={location}
        maxLength={maxLength}
        autoCorrect={false}
        onChangeText={(text) => onChange({ location: text, center: null })}
      />
      {center ? (
        <View className="flex-row items-center gap-1.5">
          <Icon name="check" color={colors.brand} size={16} />
          <Text className="font-body-semibold text-xs text-brand">Dans la liste des centres</Text>
        </View>
      ) : searching && suggestions.length > 0 ? (
        <View
          accessibilityRole="list"
          className="overflow-hidden rounded-2xl border border-line bg-surface"
        >
          {suggestions.map((found, index) => (
            <Pressable
              key={found.id}
              accessibilityRole="button"
              accessibilityLabel={`${found.name}, ${centerDetail(found)}`}
              onPress={() => {
                const label = centerLabel(found);
                onChange({ location: label, center: { id: found.id, label } });
              }}
              className={`px-4 py-2.5 active:bg-canvas ${index > 0 ? 'border-t border-line' : ''}`}
            >
              <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
                {found.name}
              </Text>
              <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
                {centerDetail(found)}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : searching && found.isSuccess && !found.isPlaceholderData ? (
        <Text className="font-body text-xs text-ink-muted">
          Aucun centre de la liste : le lieu restera en texte libre.
        </Text>
      ) : null}
    </View>
  );
}
