'use client';

import { Toast as ToastPrimitive } from '@base-ui/react/toast';
import { CircleCheck, X } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Success messages after an action, on Base UI's Toast (ADR 0008 §9: no `sonner` package). The
 * viewport is a polite live region, so screen readers announce each message once. Toasts stack in
 * a plain column rather than Base UI's animated pile and close themselves after 5 seconds; each
 * also has a Dismiss button.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <ToastPrimitive.Provider timeout={5000}>
      {children}
      <ToastPrimitive.Portal>
        <ToastPrimitive.Viewport className="fixed right-md bottom-md z-50 flex w-[calc(100vw-2rem)] flex-col gap-sm sm:w-96">
          <ToastList />
        </ToastPrimitive.Viewport>
      </ToastPrimitive.Portal>
    </ToastPrimitive.Provider>
  );
}

function ToastList() {
  const { toasts } = ToastPrimitive.useToastManager();
  return toasts.map((toast) => (
    <ToastPrimitive.Root
      key={toast.id}
      toast={toast}
      className="rounded-md border border-success-500 bg-surface-card shadow-md transition-opacity duration-base ease-out data-ending-style:opacity-0 data-starting-style:opacity-0"
    >
      <ToastPrimitive.Content className="flex items-start gap-sm p-md">
        <CircleCheck
          aria-hidden
          strokeWidth={1.5}
          className="mt-xs size-5 shrink-0 text-success-500"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-xs">
          <ToastPrimitive.Title className="type-body font-medium text-primary" />
          <ToastPrimitive.Description className="type-small text-secondary" />
        </div>
        <ToastPrimitive.Close
          aria-label="Dismiss"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-sm text-secondary hover:bg-page hover:text-primary"
        >
          <X aria-hidden strokeWidth={1.5} className="size-4" />
        </ToastPrimitive.Close>
      </ToastPrimitive.Content>
    </ToastPrimitive.Root>
  ));
}

/** `notify('Role added', 'Ada is now an Executive Admin.')` from inside a ToastProvider. */
export function useNotify(): (title: string, description?: string) => void {
  const manager = ToastPrimitive.useToastManager();
  return (title, description) => manager.add({ title, description });
}
