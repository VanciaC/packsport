import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import type { components } from '@/shared/api/schema';
import { appendImage, type ImageAsset } from '@/shared/api/upload';

import { teamKeys } from './useTeams';

export type TeamStats = components['schemas']['TeamStatsResponse'];
export type TeamColorCode = NonNullable<components['schemas']['UpdateTeamRequest']['color']>;
export type CrestCrop = { x: number; y: number; width: number; height: number };

export const teamPageKeys = {
  stats: (teamId: string) => [...teamKeys.all, 'stats', teamId] as const,
};

/**
 * A team's page (US-11): record, goals, form, latest matches, top scorers and men of the match.
 * Members only: anyone else gets nothing.
 */
export function useTeamStats(teamId: string | undefined) {
  return useQuery({
    queryKey: teamPageKeys.stats(teamId ?? ''),
    enabled: Boolean(teamId),
    queryFn: async () =>
      (await api.GET('/api/teams/{id}/stats', { params: { path: { id: teamId! } } })).data ?? null,
  });
}

/** Every change answers with an error message, or null; the teams are read again on success. */
function useTeamMutation<T>(run: (input: T) => Promise<string | null>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (message) => {
      if (message === null) void queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
}

const RETRY = 'Ça n’a pas marché. Réessaie.';

/** A captain renames the team and picks its colour, or none (US-07); the tag stays. */
export function useUpdateTeam() {
  return useTeamMutation(
    async ({
      teamId,
      name,
      color,
    }: {
      teamId: string;
      name: string;
      color: TeamColorCode | null;
    }) => {
      const { response, error } = await api.PUT('/api/teams/{id}', {
        params: { path: { id: teamId } },
        // null takes the colour off: the API reads a missing colour the same way.
        body: { name, color: color ?? undefined },
      });
      return response.ok ? null : (problemDetail(error) ?? RETRY);
    },
  );
}

/** A captain sends the team's crest, cropped square around the framed area (#175). */
export function useChangeCrest() {
  return useTeamMutation(
    async ({ teamId, asset, crop }: { teamId: string; asset: ImageAsset; crop: CrestCrop }) => {
      const form = new FormData();
      await appendImage(form, asset, crestFileName(asset.mimeType));
      const { response, error } = await api.PUT('/api/teams/{id}/crest', {
        params: {
          path: { id: teamId },
          query: { cropX: crop.x, cropY: crop.y, cropWidth: crop.width, cropHeight: crop.height },
        },
        // openapi-fetch sends a FormData as is; the generated type only knows the field is binary.
        body: form as unknown as { file: string },
      });
      if (response.ok) return null;
      if (response.status === 413) return 'Cette image est trop lourde : 5 Mo maximum.';
      return problemDetail(error) ?? 'Le blason n’a pas pu être envoyé. Réessaie.';
    },
  );
}

function crestFileName(mimeType?: string | null): string {
  const extension = { 'image/png': 'png', 'image/webp': 'webp' }[mimeType?.toLowerCase() ?? ''];
  return `crest.${extension ?? 'jpg'}`;
}

/** A captain takes the crest off (#175): the shield shows again. */
export function useRemoveCrest() {
  return useTeamMutation(async ({ teamId }: { teamId: string }) => {
    const { response } = await api.DELETE('/api/teams/{id}/crest', {
      params: { path: { id: teamId } },
    });
    return response.ok ? null : RETRY;
  });
}

/** The captain names a member manager ("responsable"), or makes a manager a member again (US-10). */
export function useChangeRole() {
  return useTeamMutation(
    async ({
      teamId,
      playerId,
      role,
    }: {
      teamId: string;
      playerId: string;
      role: 'MANAGER' | 'MEMBER';
    }) => {
      const { response, error } = await api.PUT('/api/teams/{id}/members/{playerId}/role', {
        params: { path: { id: teamId, playerId } },
        body: { role },
      });
      if (response.ok) return null;
      return problemDetail(error) ?? RETRY;
    },
  );
}

/**
 * The captain hands the armband over to another member (US-10), who becomes captain; the former
 * captain stays as a manager.
 */
export function useHandOver() {
  return useTeamMutation(async ({ teamId, playerId }: { teamId: string; playerId: string }) => {
    const { response, error } = await api.PUT('/api/teams/{id}/captain', {
      params: { path: { id: teamId } },
      body: { playerId },
    });
    return response.ok ? null : (problemDetail(error) ?? RETRY);
  });
}

/** The player leaves the team (US-10); the captain hands the armband over first. */
export function useLeaveTeam() {
  return useTeamMutation(async ({ teamId }: { teamId: string }) => {
    const { response } = await api.DELETE('/api/me/teams/{id}', {
      params: { path: { id: teamId } },
    });
    if (response.ok || response.status === 404) return null;
    if (response.status === 409) return 'Passe d’abord le brassard à un autre membre.';
    return RETRY;
  });
}

/** A captain deletes the team (US-07): played matches stay, under the side's name. */
export function useDeleteTeam() {
  return useTeamMutation(async ({ teamId }: { teamId: string }) => {
    const { response } = await api.DELETE('/api/teams/{id}', {
      params: { path: { id: teamId } },
    });
    return response.ok || response.status === 404 ? null : RETRY;
  });
}
