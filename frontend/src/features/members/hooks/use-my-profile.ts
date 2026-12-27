'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { browserApi } from '@/lib/api/browser-client';
import type { MyProfile } from '../types';

const PATH = '/me/profile';

export type ProfileChange =
  | { kind: 'details'; body: object }
  | { kind: 'photo'; file: File }
  | { kind: 'remove-photo' };

function send(change: ProfileChange): Promise<MyProfile> {
  switch (change.kind) {
    case 'details':
      return browserApi(PATH, { method: 'PATCH', body: change.body });
    case 'remove-photo':
      return browserApi(`${PATH}/photo`, { method: 'DELETE' });
    case 'photo': {
      const body = new FormData();
      body.set('file', change.file);
      return browserApi(`${PATH}/photo`, { method: 'POST', body });
    }
  }
}

export function useChangeMyProfile() {
  const client = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: send,
    onSuccess: () => {
      // Drops the visited copies of the public profile and the name in the Profile menu.
      router.refresh();
      return client.invalidateQueries();
    },
  });
}
