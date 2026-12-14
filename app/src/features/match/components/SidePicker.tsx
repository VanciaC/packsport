import { router } from 'expo-router';
import { type ReactNode, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { pickableFriends, useFriends } from '@/features/friend';
import { HandleLookup } from '@/features/player';
import { useMyTeams } from '@/features/team';
import { apiUrl } from '@/shared/config';
import { agreeAll } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import {
  Avatar,
  Button,
  Crest,
  Icon,
  Panel,
  Segmented,
  TextField,
  type TextFieldInput,
} from '@/shared/ui';

import {
  SIDE_NAME_MAX,
  sideFromTeam,
  sideSize,
  withGuest,
  withPlayer,
  type PickedPlayer,
  type SideDraft,
} from '../model/newMatch';
import { sideCandidates } from '../model/candidates';
import { invitationText, needsInvitation } from '../model/registration';
import { OpponentTeamPicker } from './OpponentTeamPicker';

/**
 * One side of "Enregistrer un match" (US-14, #33): who played on it. The side is filled with one of the
 * player's teams, members and guests at once, or composed by hand (US-19, #207); either way it
 * stays editable, and so does its name. People are picked among the
 * player's friends and the members of their teams, a team's guests included (US-60, US-52),
 * filtered by a part of the name; another player of the app is added by their full handle, and
 * someone new without the app as a guest by name (US-12). The count shows against the format,
 * so the captain sees when the side is complete. Since #293 it reads as two numbered steps: the
 * team (one of mine, or a name by hand), then the players, the free places shown, with one way to
 * add at a time: from my friends and teammates, by handle, or as a guest, each said in a line.
 */

export function SidePicker({
  title,
  defaultName,
  meId,
  withMyTeams = true,
  side,
  onChange,
  taken,
  playersPerSide,
  maxPlayers,
}: {
  /** "Ton équipe", "Adversaire" (#269): the side seen from the player recording the match. */
  title: string;
  /** The name the side gets when left blank: "Équipe A". */
  defaultName: string;
  /** The logged-in player: registered, never invited. */
  meId?: string;
  /**
   * My teams are offered to fill the side; not for the opponent (#269): a team of mine does not
   * play against me.
   */
  withMyTeams?: boolean;
  side: SideDraft;
  onChange: (side: SideDraft) => void;
  /** Players already in the other side: not offered here. */
  taken: ReadonlySet<string>;
  playersPerSide: number;
  maxPlayers: number;
}) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [guest, setGuest] = useState('');
  const guestInput = useRef<TextFieldInput>(null);
  const friends = useFriends();
  const teams = useMyTeams();
  const size = sideSize(side);
  const full = size >= maxPlayers;
  const picked = new Set(side.players.map((player) => player.id));
  // Friends and teammates, guests included; the ones already on either side are left out.
  const candidates = sideCandidates(
    friends.data?.friends ?? [],
    teams.data ?? [],
    new Set([...picked, ...taken]),
  );
  const results = pickableFriends(candidates, query);
  const loading = friends.isPending || teams.isPending;

  // #183: "joueuses" when every one on the side is a woman; a guest has no sex, so masculine.
  const sexes = [...side.players.map((player) => player.sex), ...side.guests.map(() => null)];

  // The field keeps the focus, so the next guest is typed straight away.
  const addGuest = () => {
    onChange(withGuest(side, guest));
    setGuest('');
    guestInput.current?.focus();
  };

  const myTeams = withMyTeams ? (teams.data ?? []) : [];
  const chosenTeam = myTeams.find((team) => team.id === side.teamId);
  // #269: who will be asked "As-tu joué ce match ?" rather than put in it. Unknown while the
  // friends load, so nobody shows as invited for a moment.
  const invited = friends.isPending
    ? []
    : side.players.filter((player) =>
        needsInvitation(player, {
          meId,
          friendIds: new Set((friends.data?.friends ?? []).map((friend) => friend.playerId ?? '')),
          teamMemberIds: new Set(
            (chosenTeam?.members ?? []).map((member) => member.playerId ?? ''),
          ),
        }),
      );
  const invitedIds = new Set(invited.map((player) => player.id));
  const invitationNote = invitationText(invited.map((player) => player.displayName));
  // A short list stays open; a longer one folds into the current choice until "Changer".
  const [picking, setPicking] = useState(false);
  const [teamQuery, setTeamQuery] = useState('');
  const listOpen = myTeams.length <= TEAM_LIST_FOLD_FROM || picking;
  const shownTeams = myTeams.filter((team) => matchesName(team.name, teamQuery));
  const teamCrest = (team: (typeof myTeams)[number]) => (
    <Crest name={team.name ?? ''} uri={apiUrl(team.crestUrl)} color={team.color} size={36} />
  );
  const pencil = (
    <View className="h-9 w-9 items-center justify-center rounded-[10px] border-2 border-dashed border-line">
      <Icon name="pencil" size={16} color={colors['ink-muted']} />
    </View>
  );
  const byHand = (first: boolean) => (
    <TeamChoice
      first={first}
      name="À la main"
      label="Composer à la main"
      detail="Un nom et des joueurs au choix"
      crest={pencil}
      selected={!side.teamId}
      // The players stay; the team's name goes, it is no longer that team.
      onPress={() => {
        if (side.teamId) onChange({ ...side, teamId: null, name: '' });
        setPicking(false);
      }}
    />
  );

  // #293: one way to add a player at a time, the list first when there is one.
  const [mode, setMode] = useState<AddMode | null>(null);
  const addMode: AddMode = mode ?? (loading || candidates.length > 0 ? 'list' : 'guest');
  const free = Math.max(0, playersPerSide - size);

  // #270: the opponent may be a team of the app, picked by its code, that says who played.
  const [byTeam, setByTeam] = useState(Boolean(side.opponentTeam));
  const opponentChoice = withMyTeams ? null : (
    <View className="gap-2">
      <StepTitle step={1} title="L’adversaire" done={Boolean(side.opponentTeam)} />
      <Segmented
        label="Qui est l’adversaire"
        options={[
          { value: 'hand', label: 'À la main' },
          { value: 'team', label: 'Équipe de l’app' },
        ]}
        value={byTeam ? 'team' : 'hand'}
        onChange={(choice) => {
          setByTeam(choice === 'team');
          if (choice === 'hand' && side.opponentTeam) onChange({ ...side, opponentTeam: null });
        }}
      />
    </View>
  );
  if (!withMyTeams && byTeam) {
    return (
      <Panel title={side.opponentTeam?.name || title}>
        {opponentChoice}
        <OpponentTeamPicker
          value={side.opponentTeam ?? null}
          onChange={(team) =>
            onChange({ players: [], guests: [], name: '', teamId: null, opponentTeam: team })
          }
          excluded={new Set((teams.data ?? []).map((team) => team.id ?? ''))}
          pickLabel="Choisir"
        />
        <View className="flex-row gap-2 rounded-xl bg-raised px-3 py-2.5">
          <Icon name="team" size={16} color={colors.brand} />
          <Text className="min-w-0 flex-1 font-body text-xs leading-4 text-ink">
            Son capitaine ou un responsable reçoit la demande et coche qui a joué, sous 2 jours. Le
            match compte alors dans le bilan des deux équipes. Sans réponse, ce côté est rempli
            d’invités et le match reste « non vérifié ».
          </Text>
        </View>
      </Panel>
    );
  }

  const add = (player: PickedPlayer) => {
    onChange(withPlayer(side, player));
    setQuery('');
  };

  return (
    <Panel title={side.name?.trim() || title}>
      {myTeams.length > 0 ? (
        // A list, one row per team of mine, then "À la main". A team gives the side its name: the
        // field only shows for a side composed by hand. Past a few teams the list folds into the
        // current choice, "Changer" opens it with a search field, and it scrolls.
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Choix de l’équipe"
          className="gap-2"
        >
          <StepTitle step={1} title="L’équipe" />
          {listOpen ? (
            <>
              {myTeams.length > TEAM_SEARCH_FROM ? (
                <TextField
                  label="Chercher une de mes équipes"
                  value={teamQuery}
                  onChangeText={setTeamQuery}
                  autoCorrect={false}
                />
              ) : null}
              <View className="overflow-hidden rounded-2xl border border-line">
                <ScrollView style={{ maxHeight: TEAM_ROWS_SHOWN * 57 }} nestedScrollEnabled>
                  {shownTeams.map((team, index) => (
                    <TeamChoice
                      key={team.id}
                      first={index === 0}
                      name={team.name ?? ''}
                      label={`Avec ${team.name ?? ''}, ${membersText(team.members?.length ?? 0)}`}
                      detail={membersText(team.members?.length ?? 0)}
                      crest={teamCrest(team)}
                      selected={side.teamId === team.id}
                      // The whole side is replaced: its members, guests included, and its name.
                      onPress={() => {
                        onChange(sideFromTeam(team, taken));
                        setPicking(false);
                      }}
                    />
                  ))}
                  {shownTeams.length === 0 ? (
                    <Text className="px-3 py-3 font-body text-sm text-ink-muted">
                      Aucune de tes équipes à ce nom.
                    </Text>
                  ) : null}
                  {byHand(shownTeams.length === 0)}
                </ScrollView>
              </View>
            </>
          ) : (
            // Folded: the current choice, and "Changer" to open the list.
            <View className="overflow-hidden rounded-2xl border border-line">
              {chosenTeam ? (
                <TeamChoice
                  first
                  name={chosenTeam.name ?? ''}
                  label={`Avec ${chosenTeam.name ?? ''}. Changer d’équipe`}
                  detail={membersText(chosenTeam.members?.length ?? 0)}
                  crest={teamCrest(chosenTeam)}
                  selected
                  trailing="Changer"
                  onPress={() => setPicking(true)}
                />
              ) : (
                <TeamChoice
                  first
                  name="À la main"
                  label="À la main. Changer d’équipe"
                  detail="Un nom et des joueurs au choix"
                  crest={pencil}
                  selected
                  trailing="Changer"
                  onPress={() => setPicking(true)}
                />
              )}
            </View>
          )}
        </View>
      ) : null}

      {opponentChoice}
      {myTeams.length === 0 && withMyTeams ? (
        <StepTitle step={1} title="Le nom de l’équipe" />
      ) : null}
      {side.teamId ? null : (
        <TextField
          label="Nom de l’équipe"
          hint={`Facultatif : sans nom, c’est « ${defaultName} ».`}
          value={side.name ?? ''}
          maxLength={SIDE_NAME_MAX}
          onChangeText={(name) => onChange({ ...side, name })}
        />
      )}

      {/* #293: who is on the side, the free places shown, then one way at a time to add. */}
      <View className="gap-2 border-t border-line pt-4">
        <StepTitle
          step={2}
          title={agreeAll(sexes, 'Les joueurs', 'Les joueuses')}
          aside={`${Math.min(size, playersPerSide)} / ${playersPerSide}${
            size > playersPerSide ? ` + ${size - playersPerSide} rempl.` : ''
          }`}
          done={size >= playersPerSide}
        />
        <View className="flex-row flex-wrap gap-2">
          {side.players.map((player) => (
            <Chip
              key={player.id}
              name={player.displayName}
              photoUrl={player.photoUrl}
              guest={player.guest}
              invited={invitedIds.has(player.id)}
              onRemove={() =>
                onChange({ ...side, players: side.players.filter((p) => p.id !== player.id) })
              }
            />
          ))}
          {side.guests.map((name, index) => (
            <Chip
              key={`guest-${index}`}
              name={name}
              guest
              onRemove={() =>
                onChange({ ...side, guests: side.guests.filter((_, i) => i !== index) })
              }
            />
          ))}
          {Array.from({ length: free }, (_, index) => (
            <View
              key={`free-${index}`}
              className="h-[36px] flex-row items-center gap-2 rounded-full border border-dashed border-line py-1 pl-1 pr-3"
            >
              <View className="h-[26px] w-[26px] items-center justify-center rounded-full bg-raised">
                <Icon name="plus" size={14} color={colors['ink-muted']} />
              </View>
              <Text className="font-body text-sm text-ink-muted">Place libre</Text>
            </View>
          ))}
        </View>
      </View>

      {invitationNote ? (
        <View className="flex-row gap-2 rounded-xl bg-raised px-3 py-2">
          <Icon name="clock" size={16} color={colors.brand} />
          <Text className="min-w-0 flex-1 font-body text-xs leading-4 text-ink">
            {invitationNote}
          </Text>
        </View>
      ) : null}

      {full ? (
        <Text className="font-body-semibold text-sm text-ink-muted">
          Équipe complète, remplaçants compris.
        </Text>
      ) : (
        <View className="gap-3 rounded-2xl border border-line bg-canvas p-3">
          <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
            Ajouter un joueur
          </Text>
          <Segmented
            label="Comment ajouter un joueur"
            options={[
              { value: 'list', label: 'Mes potes' },
              { value: 'handle', label: 'Sur l’app' },
              { value: 'guest', label: 'Invité' },
            ]}
            value={addMode}
            onChange={setMode}
          />
          <Text className="font-body text-xs leading-4 text-ink-muted">{ADD_HINT[addMode]}</Text>

          {addMode === 'list' ? (
            <View className="gap-2">
              {loading ? (
                <ActivityIndicator
                  color={colors.brand}
                  accessibilityLabel="Chargement de tes amis"
                />
              ) : null}
              {!loading &&
              (friends.data?.friends?.length ?? 0) === 0 &&
              (teams.data ?? []).length === 0 ? (
                <View className="flex-row flex-wrap items-center gap-2">
                  <Text className="min-w-[200px] flex-1 font-body text-sm text-ink">
                    Pas encore d’amis ni d’équipe sur l’app.
                  </Text>
                  <Button
                    label="Mes amis"
                    variant="secondary"
                    size="xs"
                    onPress={() => router.push('/friends')}
                  />
                </View>
              ) : null}
              {!loading &&
              candidates.length === 0 &&
              (friends.data?.friends?.length ?? 0) + (teams.data ?? []).length > 0 ? (
                <Text className="font-body text-sm text-ink">
                  Tes amis et tes coéquipiers sont déjà dans le match.
                </Text>
              ) : null}
              {!loading && candidates.length > 0 ? (
                <>
                  {candidates.length > SEARCH_FROM ? (
                    <TextField
                      label="Chercher par son nom"
                      value={query}
                      onChangeText={setQuery}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  ) : null}
                  <ScrollView style={{ maxHeight: 5 * 54 }} nestedScrollEnabled>
                    <View className="gap-1.5">
                      {results.length === 0 ? (
                        <Text className="font-body text-sm text-ink-muted">
                          Personne de ce nom. Pas sur l’app ? Ajoute-le comme invité.
                        </Text>
                      ) : null}
                      {results.map((player) => (
                        <Pressable
                          key={player.playerId}
                          accessibilityRole="button"
                          accessibilityLabel={`Ajouter ${player.handle ?? player.displayName}`}
                          onPress={() =>
                            add({
                              id: player.playerId!,
                              displayName: player.displayName ?? '',
                              photoUrl: player.photoUrl,
                              sex: player.sex,
                              guest: player.guest,
                            })
                          }
                          className="flex-row items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2 active:border-brand active:bg-raised"
                        >
                          <Avatar
                            name={player.displayName ?? '?'}
                            photoUri={apiUrl(player.photoUrl)}
                            size={32}
                          />
                          <View className="min-w-0 flex-1">
                            <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
                              {player.displayName}
                            </Text>
                            <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
                              {player.guest
                                ? `Sans l’app · ${player.from}`
                                : `@${player.handle} · ${player.from}`}
                            </Text>
                          </View>
                          <View className="h-8 w-8 items-center justify-center rounded-lg bg-brand">
                            <Icon
                              name="plus"
                              size={16}
                              strokeWidth={3}
                              color={colors['on-brand']}
                            />
                          </View>
                        </Pressable>
                      ))}
                    </View>
                  </ScrollView>
                </>
              ) : null}
            </View>
          ) : null}

          {addMode === 'handle' ? (
            <HandleLookup label="Son identifiant complet">
              {(player, clear) =>
                player.id && (picked.has(player.id) || taken.has(player.id)) ? (
                  <Text className="font-body text-sm text-ink-muted">
                    {player.displayName} est déjà dans le match.
                  </Text>
                ) : (
                  <View className="self-start">
                    <Button
                      label={`Ajouter ${player.handle}`}
                      size="sm"
                      onPress={() => {
                        add({
                          id: player.id!,
                          displayName: player.displayName ?? '',
                          photoUrl: player.photoUrl,
                          sex: player.sex,
                        });
                        clear();
                      }}
                    />
                  </View>
                )
              }
            </HandleLookup>
          ) : null}

          {addMode === 'guest' ? (
            <View className="flex-row items-end gap-2">
              <View className="flex-1">
                <TextField
                  ref={guestInput}
                  label="Son prénom ou son surnom"
                  value={guest}
                  onChangeText={setGuest}
                  submitBehavior="submit"
                  onSubmitEditing={addGuest}
                />
              </View>
              <Button label="Ajouter" size="sm" disabled={!guest.trim()} onPress={addGuest} />
            </View>
          ) : null}
        </View>
      )}
    </Panel>
  );
}

/** The ways to add a player to a side (#293). */
type AddMode = 'list' | 'handle' | 'guest';

/** What each way is for, in one line under the choice. */
const ADD_HINT: Record<AddMode, string> = {
  list: 'Tes amis et les joueurs de tes équipes : touche pour ajouter.',
  handle: 'Un joueur de l’app qui n’est pas ton ami : son identifiant, par exemple Hugo#K7Q.',
  guest: 'Quelqu’un qui n’a pas l’app : juste un nom. Il pourra créer son compte plus tard.',
};

/** Past this many people to pick from, a field filters them. */
const SEARCH_FROM = 6;

/**
 * The heading of a step of the side (#293): its number in a circle, its title, and on the
 * right what it stands at ("2 / 5"), green once done.
 */
function StepTitle({
  step,
  title,
  aside,
  done = false,
}: {
  step: number;
  title: string;
  aside?: string;
  done?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center gap-2">
      <View
        className={`h-6 w-6 items-center justify-center rounded-full ${done ? 'bg-fair-play' : 'bg-brand'}`}
      >
        {done ? (
          <Icon name="check" size={14} strokeWidth={3} color={colors.canvas} />
        ) : (
          <Text className="font-display-bold text-sm leading-5 text-on-brand">{step}</Text>
        )}
      </View>
      <Text className="min-w-0 flex-1 font-display-bold text-base uppercase tracking-wide text-ink">
        {title}
      </Text>
      {aside ? (
        <Text
          className={`font-display-bold text-base ${done ? 'text-fair-play' : 'text-ink-muted'}`}
        >
          {aside}
        </Text>
      ) : null}
    </View>
  );
}

/** Up to this many teams, the list of "Choix de l’équipe" stays open. */
const TEAM_LIST_FOLD_FROM = 3;
/** Past this many teams, a field filters the list. */
const TEAM_SEARCH_FROM = 5;
/** Rows shown before the list scrolls. */
const TEAM_ROWS_SHOWN = 5;

/** A part of the name, case and accents aside; an empty query keeps every team. */
function matchesName(name: string | undefined, query: string) {
  const fold = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  return fold(name ?? '').includes(fold(query.trim()));
}

/** "3 joueurs": a team's size, under its name. */
function membersText(count: number) {
  return `${count} joueur${count > 1 ? 's' : ''}`;
}

/**
 * One row of "Choix de l’équipe": the crest, the name and its size, a radio on the right.
 * The chosen row is framed in yellow; the rows share one rounded block, split by lines.
 */
function TeamChoice({
  name,
  detail,
  crest,
  selected,
  first,
  label,
  trailing,
  onPress,
}: {
  name: string;
  /** In place of the radio: "Changer", on the folded choice. */
  trailing?: string;
  /** Read by screen readers: "Avec Les Bleus, 5 joueurs", "Composer à la main". */
  label: string;
  detail: string;
  crest: ReactNode;
  selected: boolean;
  first: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      className={`min-h-14 flex-row items-center gap-3 px-3 py-2 ${first ? '' : 'border-t border-line'} ${
        selected ? 'bg-raised' : 'bg-canvas active:bg-raised'
      }`}
    >
      {/* A bar on the left edge: the chosen row reads at a glance, not by colour alone. */}
      {selected ? <View className="absolute bottom-0 left-0 top-0 w-1 bg-brand" /> : null}
      {crest}
      <View className="min-w-0 flex-1">
        {/* A team's name, never cut (#289): a long one wraps. */}
        <Text
          className={`font-display-bold text-base uppercase leading-5 ${selected ? 'text-brand' : 'text-ink'}`}
        >
          {name}
        </Text>
        <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
          {detail}
        </Text>
      </View>
      {trailing ? (
        <View className="flex-row items-center gap-1">
          <Text className="font-body-bold text-xs uppercase tracking-wider text-brand">
            {trailing}
          </Text>
          <Icon name="chevron-right" size={16} color={colors.brand} />
        </View>
      ) : (
        <View
          className={`h-6 w-6 items-center justify-center rounded-full border-2 ${
            selected ? 'border-brand bg-brand' : 'border-line'
          }`}
        >
          {selected ? (
            <Icon name="check" size={14} strokeWidth={3} color={colors['on-brand']} />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

function Chip({
  name,
  photoUrl,
  guest = false,
  invited = false,
  onRemove,
}: {
  name: string;
  photoUrl?: string | null;
  guest?: boolean;
  /** Not a friend: asked whether they played before joining (#269). */
  invited?: boolean;
  onRemove: () => void;
}) {
  return (
    <View className="flex-row items-center gap-2 rounded-full border border-line bg-raised py-1 pl-1 pr-2">
      <Avatar name={name} photoUri={apiUrl(photoUrl)} size={26} />
      <Text className="font-body-semibold text-sm text-ink">{name}</Text>
      {guest ? (
        <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
          Invité
        </Text>
      ) : null}
      {invited ? (
        <Text className="rounded-full bg-brand px-1.5 font-body-bold text-[10px] uppercase leading-4 tracking-widest text-on-brand">
          À confirmer
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Retirer ${name}`}
        onPress={onRemove}
        hitSlop={8}
        className="h-6 w-6 items-center justify-center rounded-full active:bg-danger-soft"
      >
        <Text className="font-body-bold text-base leading-5 text-ink-muted">×</Text>
      </Pressable>
    </View>
  );
}
