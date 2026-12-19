import { Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon } from '@/shared/ui';

import { passwordRules } from '../model/signUp';

/**
 * Under a new password (#369): each rule of the policy, ticked in green once met. A rule still
 * missing is grey while the player types, red once they tried to send the form, so they always
 * see why it is refused.
 */
export function PasswordRules({ password, strict }: { password: string; strict: boolean }) {
  const { colors } = useTheme();
  return (
    <View className="-mt-2 gap-1" accessibilityLabel="Règles du mot de passe">
      {passwordRules(password).map(({ label, met }) => {
        const missing = !met && strict;
        const tone = met ? 'text-success' : missing ? 'text-danger' : 'text-ink-muted';
        const color = met ? colors.success : missing ? colors.danger : colors['ink-muted'];
        return (
          <View
            key={label}
            className="flex-row items-center gap-1.5"
            accessibilityLabel={`${label} : ${met ? 'ok' : 'manquant'}`}
          >
            <Icon name={met ? 'check' : 'close'} size={14} color={color} strokeWidth={2.6} />
            <Text className={`font-body-semibold text-xs ${tone}`}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}
