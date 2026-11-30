'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import type { AuditEntryList, AuditFilters, AuditListParams } from '../types';

export const AUDIT_PAGE_SIZE = 20;

/** Local midnight of a `YYYY-MM-DD` date, as the API's ISO instant. */
function startOfDay(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** True when both dates are set and the range ends before it starts. */
export function isRangeReversed({ from, to }: AuditFilters): boolean {
  return Boolean(from && to && from > to);
}

/** The end date is inclusive for people, so the API gets the next local midnight (exclusive). */
export function auditLogsPath(params: AuditListParams): string {
  const query = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  const actor = params.actor.trim();
  if (actor) query.set('actor', actor);
  if (params.action) query.set('action', params.action);
  if (params.entityType) query.set('entityType', params.entityType);
  if (params.from) query.set('from', startOfDay(params.from).toISOString());
  if (params.to) {
    const end = startOfDay(params.to);
    end.setDate(end.getDate() + 1);
    query.set('to', end.toISOString());
  }
  return `/admin/audit-logs?${query.toString()}`;
}

/** One page of audit entries. The previous page stays on screen while the next one loads. */
export function useAuditLogs(params: AuditListParams, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'audit-logs', params],
    queryFn: () => browserApi<AuditEntryList>(auditLogsPath(params)),
    placeholderData: keepPreviousData,
    enabled,
  });
}
