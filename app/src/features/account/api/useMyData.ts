import { useMutation } from '@tanstack/react-query';
import { Platform, Share } from 'react-native';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';

import { exportFileName } from '../model/myData';
import { useAuth } from './AuthProvider';

/**
 * US-06: downloads everything the app keeps about the player as a JSON file. On a phone, the
 * share sheet takes it instead (save it, send it). Resolves with an error message, or null.
 */
export function useExportMyData() {
  return useMutation({
    mutationFn: async (): Promise<string | null> => {
      const { data, response } = await api.GET('/api/me/data-export');
      if (!response.ok || !data) return 'Le téléchargement n’a pas marché. Réessaie.';
      const json = JSON.stringify(data, null, 2);
      const name = exportFileName(new Date());
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        link.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({ title: name, message: json });
      }
      return null;
    },
  });
}

/**
 * US-06: deletes the account for good, after the password, then ends the session on this device
 * (the API has closed the others). Resolves with an error message, or null once deleted.
 */
export function useDeleteAccount() {
  const { signOut } = useAuth();
  return useMutation({
    mutationFn: async (password: string): Promise<string | null> => {
      const { response, error } = await api.POST('/api/me/deletion', { body: { password } });
      if (response.status === 403) return 'Mot de passe incorrect.';
      if (response.status === 429) {
        return problemDetail(error) ?? 'Trop d’essais. Réessaie dans quelques minutes.';
      }
      if (!response.ok) return 'La suppression n’a pas marché. Réessaie.';
      await signOut();
      return null;
    },
  });
}
