import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Notice, Panel, TextField, useErrorToast } from '@/shared/ui';

import { useDeleteAccount, useExportMyData } from '../api/useMyData';
import { deletionProblem } from '../model/myData';

/**
 * US-06, at the bottom of "Mon profil": download my data, and delete my account. The deletion
 * asks for the password in place (React Native's Alert does nothing on the web) and says what
 * stays: the matches of the others keep "Joueur supprimé" and the ratings given, without a name.
 */
export function MyDataPanel({ dense }: { dense?: boolean }) {
  const exporting = useExportMyData();
  const showError = useErrorToast();
  const deleting = useDeleteAccount();
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);

  const problem = deletionProblem(password);

  async function confirm() {
    setTried(true);
    if (problem) return;
    if ((await deleting.mutateAsync(password)) === null) {
      router.replace({ pathname: '/login', params: { deleted: '1' } } as Href);
    }
  }

  return (
    <Panel
      dense={dense}
      title="Mes données"
      hint="Tout ce que PackSport garde sur toi, dans un fichier."
    >
      <View className="gap-3">
        <View className="self-start">
          <Button
            label="Télécharger mes données"
            icon="download"
            variant="secondary"
            size={dense ? 'sm' : 'md'}
            loading={exporting.isPending}
            onPress={() => exporting.mutate(undefined, { onSuccess: showError })}
          />
        </View>
        {asking ? (
          <View accessibilityRole="alert" className="gap-3">
            <Notice
              tone="error"
              message="Ton compte, ton profil, ta carte, tes amis et tes équipes seront effacés tout de suite, sans retour. Dans les matchs déjà joués, tu deviens « Joueur supprimé » : le score, tes stats et les notes que tu as données restent, sans ton nom, pour ne pas changer les cartes des autres. Télécharge tes données avant si tu veux les garder."
            />
            <TextField
              label="Mot de passe"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                deleting.reset();
              }}
              secureTextEntry
              autoComplete="current-password"
              error={(tried ? problem : null) ?? deleting.data ?? undefined}
              onSubmitEditing={confirm}
            />
            <View className="flex-row flex-wrap gap-2">
              <Button
                label="Supprimer définitivement"
                variant="danger"
                size={dense ? 'sm' : 'md'}
                loading={deleting.isPending}
                onPress={confirm}
              />
              <Button
                label="Annuler"
                variant="secondary"
                size={dense ? 'sm' : 'md'}
                disabled={deleting.isPending}
                onPress={() => {
                  setAsking(false);
                  setPassword('');
                  setTried(false);
                  deleting.reset();
                }}
              />
            </View>
          </View>
        ) : (
          <View className="gap-1">
            <View className="self-start">
              <Button
                label="Supprimer mon compte"
                icon="trash"
                variant="danger"
                size={dense ? 'sm' : 'md'}
                onPress={() => setAsking(true)}
              />
            </View>
            <Text className="font-body text-xs text-ink-muted">
              Définitif : ton mot de passe te sera demandé.
            </Text>
          </View>
        )}
      </View>
    </Panel>
  );
}
