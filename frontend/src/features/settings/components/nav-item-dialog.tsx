'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactElement, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { useNotify } from '@/components/ui/toast';
import { ApiError } from '@/lib/api/api-error';
import { settingsErrorMessage } from '../error-messages';
import type { NavigationChange } from '../hooks/use-admin-navigation';
import { type NavItemValues, navItemSchema } from '../schemas';
import type { AdminNavItem } from '../types';

interface NavItemDialogProps {
  /** The trigger button, rendered by the caller. */
  trigger: ReactElement;
  /** Present when editing. */
  item?: AdminNavItem;
  /** Top-level items of this menu: the groups an item can sit in. */
  groups: AdminNavItem[];
  submit: (change: NavigationChange) => Promise<unknown>;
}

const FIELDS = new Set(['label', 'url', 'parentId', 'isVisible']);

/**
 * Add or edit a menu link. A link at the top level may have no address: it is then a group
 * heading, such as "More" in the header or a footer column (ADR 0010 §2).
 */
export function NavItemDialog({
  trigger,
  item,
  groups,
  submit,
}: NavItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const notify = useNotify();
  const parentOf = groups.find((group) =>
    group.children.some((child) => child.id === item?.id),
  );
  const initial: NavItemValues = {
    label: item?.label ?? '',
    url: item?.url ?? '',
    parentId: parentOf?.id ?? '',
    isVisible: item?.isVisible ?? true,
  };
  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NavItemValues>({
    resolver: zodResolver(navItemSchema),
    defaultValues: initial,
  });
  const parentId = useWatch({ control, name: 'parentId' });
  const hasChildren = (item?.children.length ?? 0) > 0;
  const choices = groups.filter((group) => group.id !== item?.id);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) reset(initial);
    else setFormError(null);
  };

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const body = {
      label: values.label,
      url: values.url === '' ? null : values.url,
      parentId: values.parentId === '' ? null : values.parentId,
      isVisible: values.isVisible,
    };
    try {
      await submit(
        item ? { kind: 'update', id: item.id, body } : { kind: 'create', body },
      );
      notify(
        item ? 'Link updated' : 'Link added',
        `“${values.label}” is saved.`,
      );
      setOpen(false);
    } catch (error) {
      setFormError(settingsErrorMessage(error));
      if (error instanceof ApiError) {
        for (const detail of error.details ?? []) {
          if (FIELDS.has(detail.field)) {
            setError(detail.field as keyof NavItemValues, {
              message: detail.messages[0],
            });
          }
        }
      }
    }
  });

  const idPrefix = item ? `nav-${item.id}` : 'nav-new';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogTitle>
          {item ? `Edit “${item.label}”` : 'Add a link'}
        </DialogTitle>
        <DialogDescription>
          Link to a page of this site (for example /events) or a full https://
          address. Only link to pages that already exist.
        </DialogDescription>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
          <div aria-live="polite">
            {formError && <Alert variant="error">{formError}</Alert>}
          </div>
          <FormField
            label="Text"
            autoComplete="off"
            aria-required
            maxLength={80}
            error={errors.label?.message}
            {...register('label')}
          />
          <FormField
            label="Address"
            autoComplete="off"
            hint={
              parentId === ''
                ? 'Leave empty to make this a group heading for other links.'
                : undefined
            }
            error={errors.url?.message}
            {...register('url')}
          />
          {hasChildren ? (
            <p className="type-small text-muted">
              This link holds other links, so it stays at the top level of the
              menu.
            </p>
          ) : (
            <div className="flex flex-col gap-xs">
              <Label htmlFor={`${idPrefix}-parent`}>Place in</Label>
              <NativeSelect id={`${idPrefix}-parent`} {...register('parentId')}>
                <option value="">Top level of the menu</option>
                {choices.map((group) => (
                  <option key={group.id} value={group.id}>
                    Inside “{group.label}”
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
          {/* Base UI labels a switch through a wrapping <label>. */}
          <label className="flex items-center gap-sm type-body font-medium text-primary">
            <Controller
              control={control}
              name="isVisible"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            Show on the website
          </label>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>
              Cancel
            </DialogClose>
            <Button type="submit" loading={isSubmitting}>
              {isSubmitting ? 'Saving…' : item ? 'Save link' : 'Add link'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
