import { useRef, useState } from 'react';
import {
  Image,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';

import { useTheme } from '@/shared/theme';
import { Button, Slider } from '@/shared/ui';

import {
  CENTERED,
  cropArea,
  dragged,
  MAX_ZOOM,
  MIN_ZOOM,
  photoRect,
  zoomed,
  type CropArea,
  type Framing,
  type Size,
} from '../model/framing';

/**
 * Frames the chosen photo before it is sent (US-03, #20), as on Facebook or LinkedIn: drag it
 * to put the face in the circle, zoom with the slider. Outside the circle is dimmed: that is
 * what the round avatar cuts off; the square card shows the corners too.
 *
 * The drag uses the responder system, which a mouse drives on the web too. The move is counted
 * from where the drag started (`pageX`, `pageY` and the framing then), so the photo follows the
 * finger however many events come in between, even outside the frame.
 */
export function PhotoFramer({
  uri,
  photo,
  saving,
  onCancel,
  onConfirm,
  shape = 'circle',
  hint = 'Fais glisser ta photo pour centrer ton visage dans le cercle.',
  frameLabel = 'Cadrage de ta photo',
  confirmLabel = 'Enregistrer ma photo',
}: {
  uri: string;
  /** The photo's size, upright, in pixels. */
  photo: Size;
  saving: boolean;
  onCancel: () => void;
  onConfirm: (crop: CropArea) => void;
  /** What the image will be cut to: a round avatar, or a team's crest, a rounded square (#175). */
  shape?: 'circle' | 'square';
  hint?: string;
  frameLabel?: string;
  confirmLabel?: string;
}) {
  const { colors } = useTheme();
  const [frame, setFrame] = useState(0);
  const [framing, setFraming] = useState<Framing>(CENTERED);

  const start = useRef({ pageX: 0, pageY: 0, framing: CENTERED });

  const onGrant = (event: GestureResponderEvent) => {
    const { pageX, pageY } = event.nativeEvent;
    start.current = { pageX, pageY, framing };
  };
  const onMove = (event: GestureResponderEvent) => {
    const { pageX, pageY } = event.nativeEvent;
    const from = start.current;
    setFraming(dragged(from.framing, pageX - from.pageX, pageY - from.pageY, photo, frame));
  };

  const onLayout = (event: LayoutChangeEvent) => setFrame(event.nativeEvent.layout.width);
  const rect = frame > 0 ? photoRect(framing, photo, frame) : null;

  return (
    <View className="w-full items-center gap-5">
      <Text className="text-center font-body text-sm text-ink-muted">{hint}</Text>
      <View
        onLayout={onLayout}
        accessibilityLabel={frameLabel}
        className="aspect-square w-full max-w-[280px] overflow-hidden rounded-2xl bg-raised"
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        // Keep the drag when the finger moves: the page would otherwise take it to scroll.
        onResponderTerminationRequest={() => false}
        onResponderGrant={onGrant}
        onResponderMove={onMove}
      >
        {rect ? (
          <>
            <Image
              source={{ uri }}
              accessibilityIgnoresInvertColors
              style={{
                position: 'absolute',
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
              }}
            />
            {shape === 'circle' ? (
              // A ring as thick as the corners: it dims everything outside the circle.
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: -frame / 2,
                  top: -frame / 2,
                  width: frame * 2,
                  height: frame * 2,
                  borderRadius: frame,
                  borderWidth: frame / 2,
                  borderColor: colors.canvas,
                  opacity: 0.65,
                }}
              />
            ) : null}
            <View
              pointerEvents="none"
              className={`absolute inset-0 border-2 border-highlight ${shape === 'circle' ? 'rounded-full' : 'rounded-2xl'}`}
            />
          </>
        ) : null}
      </View>
      <View className="w-full max-w-[280px]">
        <Slider
          label="Zoom"
          valueText={`${Math.round(framing.zoom * 100)} %`}
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.05}
          value={framing.zoom}
          onChange={(zoom) => setFraming(zoomed(framing, zoom, photo, frame))}
        />
      </View>
      <View className="w-full gap-3">
        <Button
          label={confirmLabel}
          onPress={() => onConfirm(cropArea(framing, photo, frame))}
          loading={saving}
          disabled={saving || frame === 0}
        />
        <Button label="Annuler" variant="secondary" onPress={onCancel} disabled={saving} />
      </View>
    </View>
  );
}
