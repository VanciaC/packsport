import { Image, View } from 'react-native';

import type { CropArea } from '@/features/account';
import { teamColor, useTheme } from '@/shared/theme';

/**
 * The square a captain framed in a chosen image, before it is sent (#175): the whole image,
 * scaled and moved so only the crop shows, in the crest's rounded square.
 */
export function CroppedCrest({
  uri,
  crop,
  color,
  size,
}: {
  uri: string;
  crop: CropArea;
  color?: string | null;
  size: number;
}) {
  const { colors } = useTheme();
  const border = Math.max(2, Math.round(size * 0.04));
  const inner = size - border * 2;
  // The crop is in fractions of the image: its width fills the square, so does its height.
  const width = inner / crop.width;
  const height = inner / crop.height;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.26),
        borderWidth: border,
        borderColor: teamColor(color)?.fill ?? colors.line,
      }}
      className="overflow-hidden"
    >
      <View style={{ width: inner, height: inner }} className="overflow-hidden">
        <Image
          source={{ uri }}
          accessibilityIgnoresInvertColors
          style={{
            position: 'absolute',
            width,
            height,
            left: -crop.x * width,
            top: -crop.y * height,
          }}
        />
      </View>
    </View>
  );
}
