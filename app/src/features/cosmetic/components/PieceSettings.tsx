import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { cardArt, cardInk, COLOURS, SHIRT_COLOURS } from '@/shared/theme/cardArt';
import { Segmented, Slider, TogglePill } from '@/shared/ui';

import type { CardSettings, MyCardLook } from '../model/cardRewards';
import {
  shirtNumber,
  titleGroups,
  type CardTitle,
  type Category,
  type TitleLevel,
} from '../model/editor';

/** The settings that go with a category, on one line above its options (#319); null for none. */
export function PieceSettings({
  category,
  look,
  titles,
  level,
  onLevel,
  onChange,
}: {
  category: Category;
  look: MyCardLook;
  titles: readonly CardTitle[];
  /** The level the titles are filtered by. */
  level: TitleLevel | 'ALL';
  onLevel: (level: TitleLevel | 'ALL') => void;
  /** `merge`: the name of a gesture, undone in one go. */
  onChange: (change: Partial<CardSettings>, merge?: string) => void;
}) {
  const { settings } = look;
  // The switches light up in the colour of the card.
  const { block, onBlock } = cardInk(cardArt(look));
  const tint = { fill: block, on: onBlock };
  if (category === 'FRAME' && look.frame === 'NUMBER_TEN') {
    return (
      <ShirtNumber
        value={settings.shirtNumber}
        onChange={(value) => onChange({ shirtNumber: value }, 'shirt')}
      />
    );
  }
  if (category === 'BACKGROUND') {
    return (
      <View className="h-11 flex-row items-center gap-5">
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          <Text className="font-body text-sm text-ink">Présence</Text>
          <View className="min-w-0 flex-1">
            <Slider
              label="Présence du fond"
              valueText={`${settings.opacity} %`}
              value={settings.opacity}
              min={10}
              max={100}
              step={5}
              onChange={(opacity) => onChange({ opacity }, 'opacity')}
            />
          </View>
        </View>
        <TogglePill
          icon="veil"
          label="Voile"
          tint={tint}
          value={settings.veil}
          onChange={(veil) => onChange({ veil })}
        />
      </View>
    );
  }
  if (category === 'ACCENT') {
    // Nothing to dye the frame with until a colour is picked.
    const coloured = !!COLOURS[look.accent];
    return (
      <View className="h-11 flex-row items-center gap-3">
        <TogglePill
          icon="frame"
          label="Colorer aussi le cadre"
          tint={tint}
          value={coloured && settings.frameDyed}
          disabled={!coloured}
          onChange={(frameDyed) => onChange({ frameDyed })}
        />
        {coloured ? null : (
          <Text className="min-w-0 flex-1 font-body text-[13px] leading-4 text-ink-muted">
            Choisis d’abord une couleur
          </Text>
        )}
      </View>
    );
  }
  if (category === 'RATING') {
    return (
      <View className="h-11 flex-row items-center">
        <TogglePill
          icon="trend-up"
          label="Montrer son évolution"
          tint={tint}
          value={settings.trend}
          onChange={(trend) => onChange({ trend })}
        />
      </View>
    );
  }
  if (category === 'AURA' && look.aura === 'TEAM') {
    return <TeamColours settings={settings} onChange={onChange} />;
  }
  if (category === 'TITLE') {
    return (
      <View className="h-12 flex-row items-center gap-4">
        <View className="min-w-0 flex-1">
          <Segmented
            fit="content"
            label="Niveau des titres"
            options={[
              { value: 'ALL' as const, label: 'Tous' },
              ...titleGroups(titles).map((group) => ({
                value: group.level,
                label: group.label,
                detail: `${group.titles.length}`,
              })),
            ]}
            value={level}
            onChange={onLevel}
          />
        </View>
        <TogglePill
          icon="crest"
          label="Écusson"
          tint={tint}
          value={settings.crest}
          onChange={(crest) => onChange({ crest })}
        />
      </View>
    );
  }
  return null;
}

function ShirtNumber({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const { colors } = useTheme();
  // What is typed, until it is a number: an empty field is not a shirt without a number.
  const [text, setText] = useState<string | null>(null);
  return (
    <View className="h-11 flex-row items-center gap-3">
      <Text className="font-body text-sm text-ink">Ton numéro</Text>
      <TextInput
        accessibilityLabel="Ton numéro, de 1 à 99"
        value={text ?? `${value}`}
        onChangeText={(typed) => {
          setText(typed.replace(/\D/g, '').slice(0, 2));
          const number = shirtNumber(typed);
          if (number !== null) onChange(number);
        }}
        onBlur={() => setText(null)}
        inputMode="numeric"
        maxLength={2}
        selectTextOnFocus
        placeholderTextColor={colors['ink-muted']}
        className="h-11 w-20 rounded-xl border border-line bg-canvas text-center font-display text-2xl text-ink"
      />
    </View>
  );
}

const TEAM = ['teamColour1', 'teamColour2'] as const;

/** The two colours of the team's aura: choose which one, then its colour. */
function TeamColours({
  settings,
  onChange,
}: {
  settings: CardSettings;
  onChange: (change: Partial<CardSettings>) => void;
}) {
  const [side, setSide] = useState<(typeof TEAM)[number]>('teamColour1');
  return (
    <View className="h-11 flex-row items-center gap-3">
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Couleur à changer"
        className="flex-row gap-1 rounded-full border border-line p-0.5"
      >
        {TEAM.map((which, index) => (
          <Pressable
            key={which}
            accessibilityRole="radio"
            accessibilityLabel={`Couleur ${index + 1}`}
            accessibilityState={{ checked: side === which }}
            onPress={() => setSide(which)}
            className={`h-10 flex-row items-center gap-1.5 rounded-full px-2.5 ${side === which ? 'bg-raised' : ''}`}
          >
            <View
              className="h-5 w-5 rounded-full border border-ink"
              style={{ backgroundColor: settings[which] }}
            />
            <Text className="font-display-bold text-base text-ink">{index + 1}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="min-w-0 flex-1 [scrollbar-width:none]"
        accessibilityRole="radiogroup"
        accessibilityLabel={`Couleur ${TEAM.indexOf(side) + 1}`}
      >
        {SHIRT_COLOURS.map(({ name, value }) => {
          const chosen = settings[side].toUpperCase() === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityLabel={name}
              accessibilityState={{ checked: chosen }}
              onPress={() => onChange({ [side]: value })}
              className="h-11 w-11 items-center justify-center"
            >
              <View
                className={`h-8 w-8 rounded-full ${chosen ? 'border-[3px] border-brand' : 'border border-line'}`}
                style={{ backgroundColor: value }}
              />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
