import { useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { ThemeScope, useTheme } from '@/shared/theme';

import { Icon, type IconName } from './Icon';
import { searchOptions } from './optionSearch';
import { THIN_SCROLLBAR } from './PickList';
import { useWideLayout } from './useWideLayout';

/** `detail`: a figure on the right of the row, e.g. how many matches. */
export type FilterOption = { value: string; label: string; detail?: string };

/** Height of one row, in points: fixed, so a list of hundreds only draws the rows in sight. */
const ROW = 48;
/** Rows seen at once; the half row says the list goes on. */
const ROWS_SEEN = 7.5;

/**
 * A filter with any number of values (teams, places), closed to one button that says what is
 * chosen. It opens a window with a search field over the list, which scrolls inside the window:
 * hundreds of values never make the page longer. Lit in the brand colour while it narrows the
 * list. For a handful of fixed values, `Segmented` shows them all at once.
 */
export function FilterSelect({
  label,
  icon,
  options,
  value,
  allValue,
  searchPlaceholder,
  onChange,
}: {
  /** What the filter is about, e.g. "Lieu": the window's title. */
  label: string;
  icon: IconName;
  options: readonly FilterOption[];
  value: string;
  /** The value that filters nothing. */
  allValue: string;
  searchPlaceholder: string;
  onChange: (value: string) => void;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const active = value !== allValue;
  const chosen = options.find((option) => option.value === value);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${chosen?.label ?? ''}`}
        aria-expanded={open}
        onPress={() => setOpen(true)}
        className={`min-h-[46px] flex-row items-center gap-2 rounded-full border px-4 active:bg-raised ${
          active ? 'border-brand bg-raised' : 'border-line bg-surface'
        }`}
      >
        <Icon name={icon} size={18} color={active ? colors.brand : colors['ink-muted']} />
        <Text
          numberOfLines={1}
          className={`min-w-0 flex-1 font-body-semibold text-sm ${active ? 'text-brand' : 'text-ink'}`}
        >
          {chosen?.label}
        </Text>
        <View style={{ transform: [{ rotate: '90deg' }] }}>
          <Icon name="chevron-right" size={16} color={colors['ink-muted']} />
        </View>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        {/* The theme's colours again: on the web the Modal is drawn outside the app's root. */}
        <ThemeScope>
          <Choices
            label={label}
            options={options}
            value={value}
            searchPlaceholder={searchPlaceholder}
            onClose={() => setOpen(false)}
            onPick={(next) => {
              setOpen(false);
              if (next !== value) onChange(next);
            }}
          />
        </ThemeScope>
      </Modal>
    </>
  );
}

/** The window: drawn only while open, so each opening starts with an empty search. */
function Choices({
  label,
  options,
  value,
  searchPlaceholder,
  onClose,
  onPick,
}: {
  label: string;
  options: readonly FilterOption[];
  value: string;
  searchPlaceholder: string;
  onClose: () => void;
  onPick: (value: string) => void;
}) {
  const { colors } = useTheme();
  const wide = useWideLayout();
  const window = useWindowDimensions();
  const [query, setQuery] = useState('');
  const found = searchOptions(options, query);
  // From all the options, not those found: the window keeps its size while the player types.
  const height = Math.min(options.length * ROW, ROWS_SEEN * ROW, window.height * 0.5);

  return (
    // Near the top on a phone, where the keyboard covers the bottom.
    <View className={`flex-1 items-center p-4 ${wide ? 'justify-center' : 'justify-start pt-16'}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fermer"
        onPress={onClose}
        className="absolute inset-0 bg-canvas/80"
      />
      <View className="w-full max-w-md gap-3 rounded-2xl border border-line bg-surface p-4">
        <View className="flex-row items-center justify-between">
          <Text
            accessibilityRole="header"
            className="font-display-bold text-2xl uppercase text-ink"
          >
            {label}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Fermer la liste : ${label}`}
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full active:bg-raised"
          >
            <Icon name="close" size={20} color={colors['ink-muted']} />
          </Pressable>
        </View>
        <TextInput
          accessibilityLabel={searchPlaceholder}
          placeholder={searchPlaceholder}
          placeholderTextColor={colors['ink-muted']}
          value={query}
          onChangeText={setQuery}
          // With a mouse, straight to typing; on a phone the keyboard would hide the list.
          autoFocus={wide}
          autoCorrect={false}
          className="min-h-12 rounded-2xl border border-line bg-canvas px-4 font-body text-base text-ink focus:border-brand"
        />
        <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ height }}>
          <FlatList
            data={found}
            keyExtractor={(option) => option.value}
            getItemLayout={(_data, index) => ({ length: ROW, offset: ROW * index, index })}
            keyboardShouldPersistTaps="handled"
            className={THIN_SCROLLBAR}
            ListEmptyComponent={
              <Text
                accessibilityLiveRegion="polite"
                className="px-3 py-3 font-body text-sm text-ink-muted"
              >
                Aucun résultat pour « {query.trim()} ».
              </Text>
            }
            renderItem={({ item }) => (
              <Row
                option={item}
                selected={item.value === value}
                onPress={() => onPick(item.value)}
              />
            )}
          />
        </View>
      </View>
    </View>
  );
}

function Row({
  option,
  selected,
  onPress,
}: {
  option: FilterOption;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={[option.label, option.detail].filter(Boolean).join(', ')}
      aria-checked={selected}
      onPress={onPress}
      style={{ height: ROW }}
      className={`flex-row items-center gap-3 rounded-xl px-3 active:bg-raised ${selected ? 'bg-raised' : ''}`}
    >
      <View className="w-5">
        {selected ? <Icon name="check" size={18} color={colors.brand} strokeWidth={3} /> : null}
      </View>
      <Text
        numberOfLines={1}
        className={`min-w-0 flex-1 font-body-semibold text-sm ${selected ? 'text-brand' : 'text-ink'}`}
      >
        {option.label}
      </Text>
      {option.detail ? (
        <Text className="font-display-bold text-base text-ink-muted">{option.detail}</Text>
      ) : null}
    </Pressable>
  );
}
