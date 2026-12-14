import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Button } from './Button';
import { useWideLayout } from './useWideLayout';

/** The colours of a tag: what stands out (to answer), what went well, what went wrong. */
const TAG = {
  brand: 'bg-brand text-on-brand',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  muted: 'bg-raised text-ink-muted',
} as const;

export type RequestTagTone = keyof typeof TAG;

/**
 * One request waiting for an answer (#303): team invitations, friend requests, match
 * invitations, challenges, matches to confirm all look the same. On top, an optional tag
 * ("À confirmer") and when; then what it is about; then one line of actions, the decline first.
 * On a phone the main action takes the rest of the line; on a wide window both keep their size,
 * on the right.
 */
export function RequestCard({
  tag,
  tone = 'brand',
  aside,
  accessibilityLabel,
  decline,
  action,
  children,
}: {
  tag?: string;
  tone?: RequestTagTone;
  /** On the right of the tag: when it is, or by when to answer. */
  aside?: string | null;
  accessibilityLabel?: string;
  /** A cross on a phone, see `DeclineButton`; or a labelled button when a cross would say too little. */
  decline?: ReactNode;
  /** The main answer, filled. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const wide = useWideLayout();
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      className="gap-3 rounded-2xl border border-line bg-canvas p-4"
    >
      {tag || aside ? (
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          {tag ? (
            <Text
              className={`rounded-full px-2.5 font-body-bold text-[10px] uppercase leading-5 tracking-wider ${TAG[tone]}`}
            >
              {tag}
            </Text>
          ) : (
            <View />
          )}
          {aside ? (
            <Text className="font-body-semibold text-xs text-ink-muted">{aside}</Text>
          ) : null}
        </View>
      ) : null}
      {children}
      {decline || action ? (
        <View className={`flex-row gap-2 ${wide ? 'justify-end' : ''}`}>
          {decline}
          {action ? <View className={wide ? '' : 'flex-1'}>{action}</View> : null}
        </View>
      ) : null}
    </View>
  );
}

/**
 * The decline of a request (#303): a cross on a phone, so the main action gets the line; its
 * label on a wide window. Screen readers always hear `accessibilityLabel`.
 */
export function DeclineButton({
  label,
  accessibilityLabel,
  disabled,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const wide = useWideLayout();
  return (
    <Button
      label={label}
      accessibilityLabel={accessibilityLabel}
      icon={wide ? undefined : 'close'}
      iconOnly={!wide}
      variant="secondary"
      size="sm"
      disabled={disabled}
      onPress={onPress}
    />
  );
}

/** What a request is about, as a line: a picture (crest, photo), a name and a line under it. */
export function RequestSubject({
  picture,
  title,
  detail,
}: {
  picture: ReactNode;
  title: string;
  detail?: string | null;
}) {
  return (
    <View className="flex-row items-center gap-3">
      {picture}
      <View className="min-w-0 flex-1 gap-0.5">
        {/* Never cut: a long name goes on a second line. */}
        <Text className="font-body-semibold text-base leading-5 text-ink">{title}</Text>
        {detail ? (
          <Text className="font-body text-sm leading-5 text-ink-muted">{detail}</Text>
        ) : null}
      </View>
    </View>
  );
}
