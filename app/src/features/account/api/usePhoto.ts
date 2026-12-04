import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';
import { appendImage, type ImageAsset } from '@/shared/api/upload';

import type { CropArea } from '../model/framing';
import { photoFileName, uploadError } from '../model/photo';

export type PhotoAsset = ImageAsset;

/**
 * Sends a new profile photo (PUT /api/me/photo, multipart `file`), which the API crops square
 * around the area the player framed and stores (#92). Resolves with an error message, or null
 * once the photo is saved.
 */
export function useChangePhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ asset, crop }: { asset: PhotoAsset; crop: CropArea }) => {
      const form = new FormData();
      await appendImage(form, asset, photoFileName(asset.mimeType));
      const { response, error } = await api.PUT('/api/me/photo', {
        params: {
          query: { cropX: crop.x, cropY: crop.y, cropWidth: crop.width, cropHeight: crop.height },
        },
        // openapi-fetch sends a FormData as is and lets the platform set the multipart
        // boundary; the generated type only knows the field is binary.
        body: form as unknown as { file: string },
      });
      return response.ok ? null : uploadError(response.status, problemDetail(error));
    },
    onSuccess: (message) => {
      if (message === null) void refreshPhotos(queryClient);
    },
  });
}

/** Removes the profile photo (DELETE /api/me/photo): initials show again. */
export function useRemovePhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { response } = await api.DELETE('/api/me/photo');
      // 404: there was no photo any more, which is what the player wants.
      return response.ok || response.status === 404
        ? null
        : 'Ta photo n’a pas pu être retirée. Réessaie.';
    },
    onSuccess: (message) => {
      if (message === null) void refreshPhotos(queryClient);
    },
  });
}

/**
 * The photo shows in many answers (me, cards, teammates to rate...) owned by other features:
 * refetch everything rather than list their keys here.
 */
function refreshPhotos(queryClient: ReturnType<typeof useQueryClient>) {
  return queryClient.invalidateQueries();
}
