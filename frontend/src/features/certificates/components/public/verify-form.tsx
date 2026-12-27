import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { FormField } from '@/components/ui/form';
import { cn } from '@/lib/utils';

/** CER-05. A plain form, so it works before and without any script; the page sends the code on. */
export function VerifyForm({
  value,
  error,
}: {
  value?: string;
  error?: string;
}) {
  return (
    <form
      action="/verify"
      className={cn(CARD, 'flex flex-col gap-md p-lg lg:p-xl')}
    >
      <FormField
        name="code"
        label="Verification code"
        hint="26 letters and numbers, printed next to the QR code. Dashes and spaces do not matter."
        defaultValue={value}
        error={error}
        required
        maxLength={200}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        autoFocus={Boolean(error)}
      />
      <Button type="submit" className="self-start">
        <Search aria-hidden strokeWidth={1.5} className="size-5" />
        Check certificate
      </Button>
    </form>
  );
}
