'use client';

import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs';
import { ToastProvider } from '@/components/ui/toast';
import { MenuEditor } from './menu-editor';

/** `/dashboard/settings/navigation` (plan.md Phase 09, FOOT-01). Shaping only: the API decides. */
export function NavigationView() {
  return (
    <ToastProvider>
      <div className="flex max-w-192 flex-col gap-lg">
        <div className="flex flex-col gap-xs">
          <h1 className="type-h1 text-primary">Menus</h1>
          <p className="type-body text-secondary">
            Add, rename, hide and reorder the links of the public header and
            footer. A link without an address becomes a group heading: in the
            header its links open from a dropdown such as “More”, in the footer
            it is a column.
          </p>
        </div>
        <Tabs defaultValue="HEADER">
          <TabsList aria-label="Menu">
            <TabsTab value="HEADER">Header</TabsTab>
            <TabsTab value="FOOTER">Footer</TabsTab>
          </TabsList>
          <TabsPanel value="HEADER" className="pt-md">
            <MenuEditor location="HEADER" />
          </TabsPanel>
          <TabsPanel value="FOOTER" className="pt-md">
            <MenuEditor location="FOOTER" />
          </TabsPanel>
        </Tabs>
      </div>
    </ToastProvider>
  );
}
