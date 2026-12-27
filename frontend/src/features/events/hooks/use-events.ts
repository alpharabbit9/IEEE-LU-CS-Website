'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { refreshPublicSite } from '@/features/settings/actions/refresh-public-site';
import { browserApi } from '@/lib/api/browser-client';
import type {
  AdminCategory,
  AdminEvent,
  AdminEventList,
  EventOptions,
  EventQuery,
  ParticipationList,
  ParticipationQuery,
  RegistrationList,
  RegistrationQuery,
} from '../types';

const PATH = '/admin/events';
export const EVENT_MEMBERS = `${PATH}/member-options`;
const CATEGORY_PATH = '/admin/event-categories';
export const EVENTS_KEY = ['admin', 'events'] as const;
const PAGE_SIZE = '20';

export function useEvents(query: EventQuery) {
  const params = new URLSearchParams({ pageSize: PAGE_SIZE });
  for (const [name, value] of Object.entries(query)) {
    if (value !== '') params.set(name, String(value));
  }
  return useQuery({
    queryKey: [...EVENTS_KEY, 'list', params.toString()],
    queryFn: () => browserApi<AdminEventList>(`${PATH}?${params}`),
    placeholderData: keepPreviousData,
  });
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: [...EVENTS_KEY, 'one', id],
    queryFn: () => browserApi<AdminEvent>(`${PATH}/${id}`),
  });
}

export function useRegistrations(eventId: string, query: RegistrationQuery) {
  const params = new URLSearchParams({ pageSize: PAGE_SIZE });
  for (const [name, value] of Object.entries(query)) {
    if (value !== '') params.set(name, String(value));
  }
  return useQuery({
    queryKey: [...EVENTS_KEY, 'registrations', eventId, params.toString()],
    queryFn: () =>
      browserApi<RegistrationList>(
        `${PATH}/${eventId}/registrations?${params}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useParticipations(eventId: string, query: ParticipationQuery) {
  const params = new URLSearchParams({ pageSize: PAGE_SIZE });
  for (const [name, value] of Object.entries(query)) {
    if (value !== '') params.set(name, String(value));
  }
  return useQuery({
    queryKey: [...EVENTS_KEY, 'participations', eventId, params.toString()],
    queryFn: () =>
      browserApi<ParticipationList>(
        `${PATH}/${eventId}/participations?${params}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useEventCategories() {
  return useQuery({
    queryKey: [...EVENTS_KEY, 'categories'],
    queryFn: () => browserApi<AdminCategory[]>(CATEGORY_PATH),
  });
}

export function useEventOptions() {
  return useQuery({
    queryKey: [...EVENTS_KEY, 'options'],
    queryFn: () => browserApi<EventOptions>(`${PATH}/options`),
  });
}

/** One request about events: path below the events API, method, and a body or a file. */
export interface EventChange {
  path: string;
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: object;
  file?: File;
  /** Categories have their own address in the API. */
  of?: 'categories';
}

/** Afterwards every event list and the public pages are up to date. */
/** `T` is what the changed address answers with; most give the whole event. */
export function useChangeEvents<T = AdminEvent>() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method, body, file, of }: EventChange) => {
      let payload: object | undefined = body;
      if (file) {
        const form = new FormData();
        form.set('file', file);
        payload = form;
      }
      return browserApi<T | null>(`${of ? CATEGORY_PATH : PATH}${path}`, {
        method,
        ...(payload && { body: payload }),
      });
    },
    onSettled: () => client.invalidateQueries({ queryKey: EVENTS_KEY }),
    onSuccess: async () => {
      // The change itself is saved; if the refresh fails the pages catch up within a minute.
      await refreshPublicSite('events').catch(() => undefined);
    },
  });
}
