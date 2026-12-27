'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

import { BackLink } from '@/components/ui/text-link';
import { statusSchema, type StatusValues } from '../../schemas';
import { MemberForm } from './member-form';
import { StatusFields } from './status-fields';

/** `/dashboard/members/new`. Adds a record only; accounts come from sign-up or an approval. */
export function NewMemberView() {
  const router = useRouter();
  const status = useForm<StatusValues>({
    resolver: zodResolver(statusSchema),
    defaultValues: { status: 'ACTIVE', alumniSince: '', reason: '' },
  });
  const { errors } = status.formState;

  return (
    <div className="flex max-w-224 flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <BackLink href="/dashboard/members">All members</BackLink>
        <h1 className="type-h1 text-primary">Add a member</h1>
        <p className="type-body text-secondary">
          This adds a record without a sign-in account. Only the name and status
          are required.
        </p>
      </div>
      <MemberForm
        statusFields={
          <StatusFields
            control={status.control}
            register={status.register}
            errors={errors}
          />
        }
        readStatus={async () => {
          if (!(await status.trigger())) return null;
          const values = status.getValues();
          return {
            status: values.status,
            alumniSince: values.status === 'ALUMNI' ? values.alumniSince : null,
          };
        }}
        onSaved={({ id }) => router.push(`/dashboard/members/${id}`)}
      />
    </div>
  );
}
