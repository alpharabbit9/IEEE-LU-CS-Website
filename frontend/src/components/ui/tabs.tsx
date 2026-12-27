'use client';

import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { cn } from '@/lib/utils';

/**
 * shadcn Tabs (base-nova) on Base UI: arrow keys move between tabs, Tab moves into the panel. The
 * selected tab is marked with a `primary-500` underline and `text-primary` label (design.md §9).
 */
export const Tabs = TabsPrimitive.Root;
export const TabsPanel = TabsPrimitive.Panel;

export function TabsList({
  className,
  ...props
}: Omit<TabsPrimitive.List.Props, 'className'> & { className?: string }) {
  return (
    <TabsPrimitive.List
      className={cn('flex gap-md border-b border-border', className)}
      {...props}
    />
  );
}

export function TabsTab({
  className,
  ...props
}: Omit<TabsPrimitive.Tab.Props, 'className'> & { className?: string }) {
  return (
    <TabsPrimitive.Tab
      className={cn(
        '-mb-px min-h-11 border-b-2 border-transparent px-sm py-sm type-body font-medium whitespace-nowrap text-secondary',
        'transition-colors duration-fast hover:text-primary',
        'data-selected:border-primary-500 data-selected:text-primary',
        className,
      )}
      {...props}
    />
  );
}
