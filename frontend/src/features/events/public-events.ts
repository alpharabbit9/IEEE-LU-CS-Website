import { cache } from 'react';
import {
  EVENTS_TAG,
  PUBLIC_REVALIDATE_SECONDS,
} from '@/features/settings/cache-tags';
import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';
import type {
  EventFilters,
  EventList,
  EventStatus,
  PublicEvent,
} from './types';

const CACHE = { tags: [EVENTS_TAG], revalidate: PUBLIC_REVALIDATE_SECONDS };

export interface PublicEventQuery {
  status: EventStatus | '';
  year: string;
  category: string;
  cursor: string;
}

const STATUSES: readonly string[] = ['UPCOMING', 'ONGOING', 'COMPLETED'];

/** Reads the filters out of the address (EVT-06); anything odd counts as "not set". */
export function readEventQuery(
  params: Record<string, string | string[] | undefined>,
): PublicEventQuery {
  const one = (name: string, valid: RegExp) => {
    const value = params[name];
    return typeof value === 'string' && valid.test(value) ? value : '';
  };
  const status = one('status', /^[a-z]+$/).toUpperCase();
  return {
    status: STATUSES.includes(status) ? (status as EventStatus) : '',
    year: one('year', /^(199\d|20\d\d)$/),
    category: one('category', /^[a-z0-9-]{1,100}$/),
    cursor: one('cursor', /^[\w-]{1,400}$/),
  };
}

/** The address of a filtered list; unset filters stay out of it. */
export function eventsHref(query: Partial<PublicEventQuery>): string {
  const params = new URLSearchParams();
  for (const name of ['status', 'year', 'category', 'cursor'] as const) {
    const value = query[name];
    if (value)
      params.set(name, name === 'status' ? value.toLowerCase() : value);
  }
  return params.size > 0 ? `/events?${params}` : '/events';
}

/** Null when the API cannot be reached, so a page can say so instead of failing. */
export async function getEvents(
  query: Partial<PublicEventQuery>,
  limit = 12,
): Promise<EventList | null> {
  const params = new URLSearchParams({ limit: String(limit) });
  for (const [name, value] of Object.entries(query)) {
    if (value) params.set(name, value);
  }
  try {
    return await apiRequest<EventList>(`/events?${params}`, { cache: CACHE });
  } catch {
    return null;
  }
}

export async function getEventFilters(): Promise<EventFilters | null> {
  try {
    return await apiRequest<EventFilters>('/events/filters', { cache: CACHE });
  } catch {
    return null;
  }
}

/**
 * Shared by the page and its metadata within one request. Not cached beyond it: speakers may be
 * members, and what a member hides must be gone at once (PRIV-05).
 */
export const getPublicEvent = cache(
  async (slug: string): Promise<PublicEvent | 'missing' | 'unavailable'> => {
    try {
      return await apiRequest<PublicEvent>(
        `/events/${encodeURIComponent(slug)}`,
      );
    } catch (error) {
      return error instanceof ApiError && error.status === 404
        ? 'missing'
        : 'unavailable';
    }
  },
);
