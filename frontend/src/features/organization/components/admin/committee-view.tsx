'use client';

import { PageHeader } from '@/components/shared/page-header';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs';
import { ToastProvider } from '@/components/ui/toast';
import { useOrganization } from '../../hooks/use-committee';
import { ListPanel } from './list-panel';
import { PositionsPanel } from './positions-panel';
import { SessionsPanel } from './sessions-panel';

/** `/dashboard/committee` (MEM-15..18). */
export function CommitteeView() {
  const { data, isPending, isError } = useOrganization();
  return (
    <ToastProvider>
      <div className="flex max-w-224 flex-col gap-lg">
        <PageHeader title="Executive Committee">
          Who serves in which position. Everything here builds the team page,
          the alumni page and the journey of each member.
        </PageHeader>
        {isPending && (
          <div className="flex flex-col gap-md">
            <span className="sr-only" role="status">
              Loading the committee…
            </span>
            <Skeleton className="h-11 w-2/3" />
            <Skeleton className="h-64 w-full" />
          </div>
        )}
        {isError && (
          <Alert variant="error">
            We could not load the committee. Try again in a moment.
          </Alert>
        )}
        {data && (
          <Tabs defaultValue="positions" className="flex flex-col gap-lg">
            <TabsList
              className="overflow-x-auto"
              aria-label="Parts of the committee"
            >
              <TabsTab value="positions">Committee</TabsTab>
              <TabsTab value="sessions">Sessions</TabsTab>
              <TabsTab value="titles">Position titles</TabsTab>
              <TabsTab value="teams">Teams</TabsTab>
            </TabsList>
            <TabsPanel value="positions">
              <PositionsPanel organization={data} />
            </TabsPanel>
            <TabsPanel value="sessions">
              <SessionsPanel sessions={data.sessions} />
            </TabsPanel>
            <TabsPanel value="titles">
              <ListPanel list="position-titles" items={data.titles} />
            </TabsPanel>
            <TabsPanel value="teams">
              <ListPanel list="teams" items={data.teams} />
            </TabsPanel>
          </Tabs>
        )}
      </div>
    </ToastProvider>
  );
}
