import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { MyAvatarLink, useMe, useResendConfirmation } from '@/features/account';
import { agreeAll } from '@/shared/grammar';
import { useFriends } from '@/features/friend';
import { ChallengesPanel, MatchInvitations } from '@/features/match';
import { CardPreview, ProgressPanel, useLeftToRate, useLeftToRateSexes } from '@/features/rating';
import { TeamInvitations } from '@/features/team';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  Button,
  Columns,
  CountBadge,
  Icon,
  Logo,
  Notice,
  Panel,
  Screen,
  Title,
  useWideLayout,
  type IconName,
} from '@/shared/ui';

/**
 * Home of a logged-in player, after the "Accueil" mock-up: the greeting, the email reminder,
 * the player card in short and the next things to do. On a wide window (#146) the card and
 * the shortcuts sit in the two columns every page shares; the logout is in the sidebar and in
 * "Mon profil". Under them, the progress match after match (US-31). The mock-up's next match
 * and badge blocks come with their stories (#39, #56).
 */
export function HomeScreen() {
  const me = useMe();
  const resend = useResendConfirmation();
  const leftToRate = useLeftToRate(true);
  // #183: the texts agree with the teammates waiting, "joueuses" when they are all women.
  const leftSexes = useLeftToRateSexes(true);
  const wide = useWideLayout();
  const friendRequests = useFriends().data?.incoming?.length ?? 0;
  const name = me.data?.displayName ?? '';
  const greeting = <Title subtitle={me.data?.handle}>Salut {name || '…'}</Title>;

  return (
    <Screen insideTabs>
      {wide ? (
        greeting
      ) : (
        <>
          <View className="flex-row items-center justify-between">
            <Logo />
            <MyAvatarLink />
          </View>
          {greeting}
        </>
      )}

      {me.data && !me.data.emailVerified ? (
        <Notice
          tone="info"
          message={
            resend.data
              ? `Email envoyé à ${me.data.email}. Clique sur le lien pour confirmer.`
              : `Confirme ton email (${me.data.email}) avec le lien reçu à l’inscription.`
          }
          action={
            resend.data ? undefined : (
              <Button
                label="Renvoyer l’email"
                variant="secondary"
                size="sm"
                loading={resend.isPending}
                onPress={() => resend.mutate()}
              />
            )
          }
        />
      ) : null}

      {/* #86: what friends asked, answered right here. */}
      <MatchInvitations />
      <TeamInvitations />
      {/* US-53: another team challenges one of mine. */}
      <ChallengesPanel />

      <Columns>
        <CardPreview playerId={me.data?.playerId} sportCode={DEFAULT_SPORT} />
        <Panel title="À faire">
          <Shortcut
            icon="star"
            label={agreeAll(leftSexes, 'Noter mes coéquipiers', 'Noter mes coéquipières')}
            detail={
              leftToRate > 0
                ? `${leftToRate} ${
                    leftToRate > 1
                      ? agreeAll(leftSexes, 'joueurs attendent', 'joueuses attendent')
                      : agreeAll(leftSexes, 'joueur attend', 'joueuse attend')
                  } ta note`
                : 'Rien à noter pour l’instant'
            }
            badge={leftToRate}
            href="/rate"
          />
          <Shortcut
            icon="card"
            label="Voir ma carte"
            detail="Ton radar et tes stats"
            href="/card"
          />
          <Shortcut
            icon="user-plus"
            label="Mes amis"
            detail={
              friendRequests > 0
                ? `${friendRequests} demande${friendRequests > 1 ? 's' : ''} à accepter`
                : 'Ajoute tes coéquipiers pour les inviter'
            }
            badge={friendRequests}
            href="/friends"
          />
          <Shortcut
            icon="team"
            label="Mes équipes"
            detail="Tes équipes, inviter tes amis"
            href="/teams"
          />
          <Shortcut
            icon="check"
            label="Mon auto-évaluation"
            detail="Comment tu te vois, sur le graphique de ta carte"
            href="/self-assessment"
          />
        </Panel>
      </Columns>

      {/* US-31: the overall rating, or one category, match after match. */}
      <ProgressPanel sportCode={DEFAULT_SPORT} />
    </Screen>
  );
}

/** One row of "À faire": an icon, what to do, a line about it, and a chevron. */
function Shortcut({
  icon,
  label,
  detail,
  badge = 0,
  href,
}: {
  icon: IconName;
  label: string;
  detail: string;
  badge?: number;
  href: Href;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${label}. ${detail}`}
      onPress={() => router.push(href)}
      className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-3 active:border-brand active:bg-raised"
    >
      <View className="h-10 w-10 items-center justify-center rounded-lg bg-raised">
        <Icon name={icon} color={colors.brand} size={20} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-display-bold text-lg uppercase leading-5 text-ink">{label}</Text>
        <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
          {detail}
        </Text>
      </View>
      {badge > 0 ? <CountBadge count={badge} /> : null}
      <Icon name="chevron-right" color={colors['ink-muted']} size={18} />
    </Pressable>
  );
}
