import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, TextField, THIN_SCROLLBAR, useDebouncedValue } from '@/shared/ui';

import { useCenterSearch } from '../api/useCenterSearch';
import {
  centerDetail,
  centerLabel,
  highlight,
  searchableText,
  SUGGESTIONS_SHOWN,
  type PickedCenter,
} from '../model/centers';

/** The height of one suggestion, for the list to show five before it scrolls. */
const ROW_HEIGHT = 56;

/**
 * "Lieu" (#89): typing offers the centers of the list; picking one keeps it, typing on drops it.
 * A place that is not in the list stays as free text. Since #292: from 3 letters, up to 20
 * suggestions best first, in a list that scrolls past five, the letters typed in bold.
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
  const suggestions = found.data ?? [];

  return (
    <View className="gap-2">
      <TextField
        label="Lieu"
        hint={
          center
            ? 'Centre de la liste.'
            : 'Le nom du centre ou la ville, dès 3 lettres, puis choisis-le ; sinon, le lieu reste en texte libre.'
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
        <View className="gap-1.5">
          <View className="flex-row items-center gap-2 px-1">
            <Text className="font-body-bold text-[11px] uppercase tracking-widest text-ink-muted">
              {suggestions.length > 1 ? `${suggestions.length} centres` : '1 centre'}
            </Text>
            {found.isFetching ? (
              <ActivityIndicator size="small" color={colors.brand} accessibilityLabel="Recherche" />
            ) : null}
          </View>
          <View
            accessibilityRole="list"
            className="overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <ScrollView
              style={{ maxHeight: ROW_HEIGHT * SUGGESTIONS_SHOWN + ROW_HEIGHT / 2 }}
              nestedScrollEnabled
              className={THIN_SCROLLBAR}
              keyboardShouldPersistTaps="handled"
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
                  style={{ minHeight: ROW_HEIGHT }}
                  className={`flex-row items-center gap-3 px-4 py-2 active:bg-canvas ${
                    index > 0 ? 'border-t border-line' : ''
                  }`}
                >
                  <Icon name="pin" size={18} color={colors['ink-muted']} />
                  <View className="min-w-0 flex-1">
                    <Text className="font-body text-sm text-ink">
                      {highlight(found.name, query ?? '').map((piece, at) => (
                        <Text
                          key={at}
                          className={
                            piece.match ? 'font-body-bold text-brand' : 'font-body-semibold'
                          }
                        >
                          {piece.text}
                        </Text>
                      ))}
                    </Text>
                    <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
                      {centerDetail(found)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      ) : searching && found.isSuccess && !found.isPlaceholderData ? (
        <Text className="font-body text-xs text-ink-muted">
          Aucun centre de la liste : le lieu restera en texte libre.
        </Text>
      ) : null}
    </View>
  );
}
