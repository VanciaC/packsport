import { Text } from 'react-native';

/**
 * The PackSport word mark, in text until the real logo exists. "SPORT" takes the brand colour:
 * yellow in the dark theme, night blue in the light one (yellow text is unreadable there).
 */
export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <Text
      accessibilityLabel="PackSport"
      className={`font-display tracking-wide text-ink ${size === 'lg' ? 'text-5xl' : 'text-2xl'}`}
    >
      PACK<Text className="text-brand">SPORT</Text>
    </Text>
  );
}
