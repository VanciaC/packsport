import { Text } from 'react-native';

import { MyAvatarLink, useMe, useResendConfirmation } from '@/features/account';
import { CardPreview, ProgressPanel } from '@/features/rating';
import { DEFAULT_SPORT } from '@/shared/config';
import {
  Button,
  Columns,
  Logo,
  NewsRows,
  Notice,
  PageHeader,
  Panel,
  Screen,
  Title,
  useNews,
  useWideLayout,
} from '@/shared/ui';

/**
 * Home of a logged-in player, after the "Accueil" mock-up: the greeting, the email reminder,
 * the player card in short and "Du nouveau !" (#221): only what is new or waiting (ratings, a
 * new card, challenges, invitations, friend requests), each row opening the page where it is
 * answered, or "Rien à signaler". On a wide window (#146) the card and
 * the shortcuts sit in the two columns every page shares; the logout is in the sidebar and in
 * "Réglages". Under them, the progress match after match (US-31). Each main page shows its own
 * share of the news under its title (#392); here "Du nouveau !" gathers all of it. The mock-up's next match
 * and badge blocks come with their stories (#39, #56).
 */
export function HomeScreen() {
  const me = useMe();
  const resend = useResendConfirmation();
  const wide = useWideLayout();
  // #392: worked out once by the signed-in layout; here the whole list, each page its own rows.
  const news = useNews();
  const name = me.data?.displayName ?? '';
  const greeting = <Title subtitle={me.data?.handle}>Salut {name || '…'}</Title>;

  return (
    <Screen insideTabs>
      {wide ? (
        greeting
      ) : (
        <>
          <PageHeader action={<MyAvatarLink />}>
            <Logo />
          </PageHeader>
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

      <Columns>
        {/* The overall rating opens the card (#221). */}
        <CardPreview playerId={me.data?.playerId} sportCode={DEFAULT_SPORT} href="/card" />
        <Panel title="Du nouveau !">
          {news.length === 0 ? (
            <Text className="font-body text-sm text-ink-muted">
              Rien à signaler : tout est à jour.
            </Text>
          ) : (
            <NewsRows items={news} />
          )}
        </Panel>
      </Columns>

      {/* US-31: the overall rating, or one category, match after match. */}
      <ProgressPanel sportCode={DEFAULT_SPORT} historyHref="/card?section=history" />
    </Screen>
  );
}
