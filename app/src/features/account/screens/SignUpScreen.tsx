import { type Href, Link, Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Logo, Notice, Screen, Segmented, TextField, Title } from '@/shared/ui';

import { useAuth } from '../api/AuthProvider';
import { useGuestClaim } from '../api/useGuestClaim';
import { claimPath } from '../model/guestClaim';
import { PasswordRules } from '../components/PasswordRules';
import {
  FULL_NAME_MAX,
  NICKNAME_MAX,
  confirmationProblem,
  signUpErrors,
  signUpProblem,
  type SignUpForm,
} from '../model/signUp';
import { safeNext } from '../model/next';
import { SEXES } from '../model/sex';

/** "Non défini" is a choice at sign-up (#183): sent as no value, settable later in the profile. */
const SIGN_UP_SEXES = [...SEXES, { value: 'UNDEFINED' as const, label: 'Non défini' }];

/**
 * "Créer un compte" (US-01, #18): email, password typed twice (#182), and a nickname or a real name. The API logs
 * the player in at once and sends the confirmation email; the app then opens the
 * self-assessment (US-04), so the card can show "how I see myself" from day one. With
 * `?next=/join/…` (US-08), the new player goes back to that page instead, to join the team.
 * With `?claim=<token>` (US-52), the account takes back a guest's profile: the guest's name is
 * offered, and their matches and ratings follow.
 */
export function SignUpScreen() {
  const { status, signUp } = useAuth();
  const params = useLocalSearchParams();
  const next = safeNext(params.next);
  const claimToken = typeof params.claim === 'string' && params.claim ? params.claim : null;
  const claim = useGuestClaim(claimToken);
  // Only a link that still works is sent: a dead one would refuse the whole sign-up.
  const claimable = claim.data ? claimToken : null;
  const [form, setForm] = useState<SignUpForm>({
    email: '',
    password: '',
    confirmation: '',
    nickname: '',
    fullName: '',
    sex: null,
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // #369: once the player pressed "Créer mon compte", every field at fault says so in red.
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState(false);
  const offered = useRef(false);

  // The guest's name, offered once: the player may change it before signing up.
  const guestName = claim.data?.guestName;
  useEffect(() => {
    if (!guestName || offered.current) return;
    offered.current = true;
    setForm((current) =>
      current.nickname || current.fullName ? current : { ...current, fullName: guestName },
    );
  }, [guestName]);

  if (done) return <Redirect href={(next ?? '/self-assessment') as Href} />;
  // Already logged in (a returning player who opened this page): straight home.
  if (status === 'signedIn' && !submitting) {
    return <Redirect href={(next ?? (claimToken ? claimPath(claimToken) : '/')) as Href} />;
  }

  const problem = signUpProblem(form);
  const errors = tried ? signUpErrors(form) : null;
  const set = (change: Partial<SignUpForm>) => {
    setError(null);
    setForm({ ...form, ...change });
  };

  async function submit() {
    if (problem) {
      setTried(true);
      return;
    }
    setSubmitting(true);
    const refused = await signUp(form, claimable ?? undefined);
    setSubmitting(false);
    if (refused) setError(refused);
    else setDone(true);
  }

  return (
    <Screen>
      <View className="gap-2 pb-4 pt-8">
        <Logo size="lg" />
        <Text className="font-body-medium text-base text-ink-muted">
          Crée ta carte de joueur, notée par les autres joueurs.
        </Text>
      </View>
      <Title>Créer un compte</Title>
      {claimToken && claim.data ? (
        <Notice
          tone="success"
          message={`Tu récupères le profil « ${claim.data.guestName} » : tes matchs, tes stats et tes notes te suivent.`}
        />
      ) : null}
      {claimToken && claim.isFetched && !claim.data ? (
        <Notice
          tone="info"
          message="Ce lien de récupération ne marche plus : ton compte sera créé sans les matchs de l’invité. Demande un nouveau lien pour les retrouver."
        />
      ) : null}
      {error ? <Notice tone="error" message={error} /> : null}
      <TextField
        label="Email"
        value={form.email}
        onChangeText={(email) => set({ email })}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        inputMode="email"
        error={errors?.email}
      />
      <TextField
        label="Mot de passe"
        value={form.password}
        onChangeText={(password) => set({ password })}
        error={errors?.password ? 'Il manque encore une règle ci-dessous.' : null}
        secureTextEntry
        autoComplete="new-password"
      />
      <PasswordRules password={form.password} strict={tried} />
      <TextField
        label="Confirme le mot de passe"
        value={form.confirmation}
        onChangeText={(confirmation) => set({ confirmation })}
        error={errors?.confirmation ?? confirmationProblem(form.password, form.confirmation)}
        secureTextEntry
        autoComplete="new-password"
      />
      <TextField
        label="Pseudo"
        hint="Le nom que verront les autres joueurs. Un tag de 3 caractères est ajouté pour te distinguer (Zizou#K7Q)."
        value={form.nickname}
        maxLength={NICKNAME_MAX}
        onChangeText={(nickname) => set({ nickname })}
        error={errors?.name}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextField
        label="Nom (facultatif si tu as un pseudo)"
        value={form.fullName}
        maxLength={FULL_NAME_MAX}
        onChangeText={(fullName) => set({ fullName })}
        autoComplete="name"
        onSubmitEditing={submit}
      />
      <View className="gap-1.5">
        <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
          Sexe
        </Text>
        <Segmented
          label="Sexe"
          options={SIGN_UP_SEXES}
          value={form.sex ?? 'UNDEFINED'}
          onChange={(sex) => set({ sex: sex === 'UNDEFINED' ? null : sex })}
        />
        <Text className="font-body text-xs text-ink-muted">
          Sert à accorder les textes de l’app. Homme ou Femme ne pourra plus changer ; « Non défini
          » se précise plus tard dans ton profil.
        </Text>
      </View>
      {/* #369: the button stays pressable; pressed too early, it says what to fix, in red. */}
      {tried && problem ? (
        <Text accessibilityLiveRegion="polite" className="font-body-semibold text-sm text-danger">
          {problem}
        </Text>
      ) : null}
      <Button label="Créer mon compte" onPress={submit} loading={submitting} />
      <Link
        href={next ? { pathname: '/login', params: { next } } : '/login'}
        className="self-center font-body-semibold text-base text-brand underline"
      >
        J’ai déjà un compte
      </Link>
    </Screen>
  );
}
