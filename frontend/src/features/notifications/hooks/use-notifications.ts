'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';

const PATH = '/me/notifications';
const KEY = ['notifications'] as const;

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationList {
  items: Notification[];
  unreadCount: number;
}

/** Looks again every minute while the page is in front, so a decision shows up by itself. */
export function useNotifications() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => browserApi<NotificationList>(PATH),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

/** One, or all of them. */
export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id?: string) =>
      browserApi<void>(id ? `${PATH}/${id}/read` : `${PATH}/read`, {
        method: 'POST',
      }),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}
