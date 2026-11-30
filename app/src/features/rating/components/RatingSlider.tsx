import { Text, View } from 'react-native';

import { Slider } from '@/shared/ui';

import { categoryLabel } from '../model/categoryLabel';
import { formatRating } from '../model/cardDisplay';
import { RATING_MAX, RATING_MIN, RATING_STEP, verdict } from '../model/rateMatch';

/**
 * One category of the rating form (#128): its name, the value with a verdict ("7.5 · Solide"),
 * and the slider. Fair play is rated apart from the radar (§4.1), so it is drawn in its own
 * colour and marked "Hors graphe".
 */
export function RatingSlider({
  code,
  apiName,
  inRadar,
  value,
  onChange,
}: {
  code: string;
  apiName?: string;
  inRadar: boolean;
  value: number;
  onChange: (value: number) => void;
}) {
  const { name } = categoryLabel(code, apiName);
  const said = verdict(value);
  return (
    <View className="gap-1">
      <View className="flex-row items-baseline justify-between gap-3">
        <View className="flex-row items-baseline gap-2">
          <Text className="font-body-semibold text-sm text-ink">{name}</Text>
          {inRadar ? null : (
            <Text className="font-body-bold text-[10px] uppercase tracking-widest text-fair-play">
              Hors graphe
            </Text>
          )}
        </View>
        <Text className="font-body text-sm text-ink-muted">
          <Text
            className={`font-display-bold text-lg ${inRadar ? 'text-brand' : 'text-fair-play'}`}
          >
            {formatRating(value)}
          </Text>
          {` · ${said}`}
        </Text>
      </View>
      <Slider
        value={value}
        onChange={onChange}
        min={RATING_MIN}
        max={RATING_MAX}
        step={RATING_STEP}
        label={name}
        valueText={said}
        tone={inRadar ? 'brand' : 'fair-play'}
      />
    </View>
  );
}
