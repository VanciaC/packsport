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
  inline = false,
  disabled = false,
}: {
  code: string;
  apiName?: string;
  inRadar: boolean;
  value: number;
  onChange: (value: number) => void;
  /** Name, slider and value on one line (#45): the rating sheet holds in one screen. */
  inline?: boolean;
  /** Locked, e.g. once the player is validated, until "Modifier" (#245). */
  disabled?: boolean;
}) {
  const { name } = categoryLabel(code, apiName);
  const said = verdict(value);
  const tone = inRadar ? 'text-brand' : 'text-fair-play';
  const slider = (
    <Slider
      value={value}
      onChange={onChange}
      min={RATING_MIN}
      max={RATING_MAX}
      step={RATING_STEP}
      label={name}
      valueText={said}
      tone={inRadar ? 'brand' : 'fair-play'}
      disabled={disabled}
    />
  );
  if (inline) {
    // Name and verdict on the left, the slider, the value on the right: one line per category,
    // so the whole sheet holds in one screen, on a phone too.
    return (
      <View className="flex-row items-center gap-3">
        <View className="w-28">
          <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
            {name}
          </Text>
          <Text numberOfLines={1} className="font-body text-[11px] text-ink-muted">
            {inRadar ? null : <Text className="font-body-bold text-fair-play">Hors graphe · </Text>}
            {said}
          </Text>
        </View>
        <View className="min-w-0 flex-1">{slider}</View>
        <Text className={`w-10 text-right font-display-bold text-xl ${tone}`}>
          {formatRating(value)}
        </Text>
      </View>
    );
  }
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
          <Text className={`font-display-bold text-lg ${tone}`}>{formatRating(value)}</Text>
          {` · ${said}`}
        </Text>
      </View>
      {slider}
    </View>
  );
}
