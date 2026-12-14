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
 * ("À confirmer") and when; then what it is about, and the actions, the decline first.
 * On a phone the actions go under it, the main one taking the rest of the line; when both labels
 * do not fit whole side by side, the main one goes on top and each takes the whole width, so no
 * label breaks beside one that does not. On a wide window they sit on the right of what it is
 * about, at their own size, level with its last line: no empty line under it.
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
  const actions = Boolean(decline || action);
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
      {wide && actions ? (
        <View className="flex-row items-end gap-4">
          <View className="min-w-0 flex-1 gap-3">{children}</View>
          <View className="shrink-0 flex-row gap-2">
            {decline}
            {action}
          </View>
        </View>
      ) : (
        <>
          {children}
          {actions ? (
            // Wrapped in reverse: when the two do not fit on one line, the main action is on top.
            // Its weight against the decline's 1 leaves a cross its own size beside it, and lets a
            // decline alone on its line take the whole width.
            <View className="flex-row flex-wrap-reverse gap-2">
              {decline ? <View className="grow">{decline}</View> : null}
              {action ? <View className="grow-[1000]">{action}</View> : null}
            </View>
          ) : null}
        </>
      )}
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
