import { Text, View } from 'react-native';

import { matchWhen } from '../model/matchDisplay';

/**
 * A quiet reminder (#45) that a validated match can no longer change: a wrong score or wrong
 * stats then mean creating the match again. Before creating it, while it can still change (with
 * the deadline), or once it is validated.
 */
export function ValidationNote({
  stage,
  validatesAt,
}: {
  stage: 'new' | 'open' | 'validated';
  validatesAt?: string | null;
}) {
  const text = {
    new: 'Une fois le match enregistré, tu as 72 h pour saisir et corriger le score et les stats. Le match est ensuite validé et plus rien ne bouge : en cas d’erreur, il faudra enregistrer le match à nouveau.',
    open: `Le score et les stats restent modifiables jusqu’à la validation du match${
      validatesAt ? `, au plus tard ${matchWhen(validatesAt)}` : ''
    }. Ensuite plus rien ne bouge : en cas d’erreur, il faudra enregistrer le match à nouveau.`,
    validated:
      'Ce match est validé : son score et ses stats ne peuvent plus changer. En cas d’erreur, il faut enregistrer le match à nouveau.',
  }[stage];
  return (
    <View className="flex-row gap-2.5 rounded-xl border border-dashed border-line px-3 py-2.5">
      <View className="mt-px h-4 w-4 items-center justify-center rounded-full border border-ink-muted">
        <Text className="font-body-bold text-[10px] leading-3 text-ink-muted">i</Text>
      </View>
      <Text className="min-w-0 flex-1 font-body text-xs leading-4 text-ink-muted">{text}</Text>
    </View>
  );
}
