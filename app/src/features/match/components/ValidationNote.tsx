import { Text, View } from 'react-native';

import { matchWhen } from '../model/matchDisplay';

/**
 * A quiet reminder (#45) that a validated match's score can no longer change: a wrong score then
 * means creating the match again. Rating opens at the validation (#269); the stats stay open
 * until the match closes: the end of the rating window, or everyone having rated (#373, #396).
 * Before creating it, while it can still change (with the
 * deadline), or once it is validated.
 */
export function ValidationNote({
  stage,
  validatesAt,
  statsCloseAt,
}: {
  /** agreed: both teams settled a contested score (#297); the stats still change. */
  stage: 'new' | 'open' | 'agreed' | 'validated';
  validatesAt?: string | null;
  /** #373: when the stats close at the latest, at the end of the rating window; none once closed. */
  statsCloseAt?: string | null;
}) {
  const text = {
    new: 'Une fois le match enregistré, saisis le score puis valide-le : les notes s’ouvrent à ce moment-là, sinon d’elles-mêmes 72 h après. Jusque-là, tes amis inscrits peuvent se retirer. Ensuite le score ne bouge plus : en cas d’erreur, il faudra enregistrer le match à nouveau. Les stats, elles, se remplissent jusqu’à la fin des notes, même après la validation.',
    open: `Le score reste modifiable jusqu’à la validation du match${
      validatesAt ? `, au plus tard ${matchWhen(validatesAt)}` : ''
    }. Les notes s’ouvrent à la validation ; ensuite le score ne bouge plus. Les stats restent modifiables jusqu’à la fin des notes.`,
    agreed: `Les deux équipes se sont mises d’accord : le score ne change plus. Les notes s’ouvrent à la validation du match${
      validatesAt ? `, au plus tard ${matchWhen(validatesAt)}` : ''
    }, et les stats restent modifiables jusqu’à la fin des notes.`,
    validated: statsCloseAt
      ? `Score validé · stats modifiables jusqu’au ${matchWhen(statsCloseAt)}, ou dès que tout le monde a noté.`
      : 'Ce match est validé : son score et ses stats ne peuvent plus changer. En cas d’erreur, il faut enregistrer le match à nouveau.',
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
