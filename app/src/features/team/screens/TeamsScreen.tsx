import { router } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { useTheme } from '@/shared/theme';
import {
  Button,
  EqualGrid,
  NewsPanel,
  PageHeader,
  Screen,
  ScrollAnchor,
  SectionTitle,
  Title,
  useWideLayout,
} from '@/shared/ui';
import { anchors } from '@/shared/links';

import { useMyTeams, type TeamDetails } from '../api/useTeams';
import { TeamCard } from '../components/TeamCard';
import { TeamInvitations } from '../components/TeamInvitations';
import { splitByRole } from '../model/teamPage';

/**
 * "Mes équipes" (US-07, US-11): "Créer une équipe" on top (its own page), the invitations
 * received, then the teams as cards (crest, colour, faces, record and form) in two groups: the
 * ones the player runs as captain or manager, and the ones they play in.
 */
export function TeamsScreen() {
  return (
    <Screen insideTabs>
      <PageHeader action={<MyAvatarLink />}>
        <Title subtitle="Tes équipes, leurs joueurs et leurs résultats">Mes équipes</Title>
      </PageHeader>
      {/* #392: team invitations and challenges to answer. */}
      <NewsPanel pages={['teams']} />
      <TeamsContent />
    </Screen>
  );
}

/**
 * The page without its frame and title: the "Équipes" side of "Social" (#233). `invitations:
 * false` when the page shows the invitations received elsewhere ("À traiter").
 */
export function TeamsContent({ invitations = true }: { invitations?: boolean } = {}) {
  const { colors } = useTheme();
  const teams = useMyTeams();
  const { managed, played } = splitByRole(teams.data ?? []);

  return (
    <>
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        {/* At least 220 px wide: on a phone the button wraps under the text instead of
            squeezing it into a narrow column. */}
        <Text
          style={{ flexGrow: 1, flexShrink: 1, flexBasis: 220 }}
          className="min-w-0 font-body text-sm text-ink-muted"
        >
          Crée ton équipe : tu choisis son blason, sa couleur et qui tu invites.
        </Text>
        <Button label="Créer une équipe" onPress={() => router.push('/new-team')} />
      </View>

      {invitations ? <TeamInvitationsAnchor /> : null}

      {teams.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de tes équipes" />
      ) : managed.length + played.length === 0 ? (
        <Text className="font-body text-sm text-ink-muted">
          Tu n’es dans aucune équipe. Crée la tienne, ou accepte l’invitation d’une équipe.
        </Text>
      ) : (
        <>
          <TeamGroup
            title="Capitaine ou responsable"
            hint="Tu gères l’effectif, les invitations et l’identité de ces équipes"
            teams={managed}
          />
          <TeamGroup title="Membre" hint="Tu joues dans ces équipes" teams={played} />
        </>
      )}
    </>
  );
}

/** A group of teams as cards, two by row on a wide window; nothing when the group is empty. */
function TeamGroup({ title, hint, teams }: { title: string; hint: string; teams: TeamDetails[] }) {
  const wide = useWideLayout();
  if (teams.length === 0) return null;
  return (
    <View className="gap-3">
      <View className="gap-1">
        <SectionTitle>{`${title} (${teams.length})`}</SectionTitle>
        <Text className="font-body text-sm text-ink-muted">{hint}</Text>
      </View>
      <EqualGrid columns={wide ? 2 : 1}>
        {teams.map((team) => (
          <TeamCard key={team.id} team={team} />
        ))}
      </EqualGrid>
    </View>
  );
}

/** The invitations received, where "Du nouveau !" scrolls to (#232). */
export function TeamInvitationsAnchor() {
  return (
    <ScrollAnchor id={anchors.teamInvitations}>
      <TeamInvitations />
    </ScrollAnchor>
  );
}
