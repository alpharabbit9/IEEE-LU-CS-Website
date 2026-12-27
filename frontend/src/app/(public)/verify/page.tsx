import { IconTile } from '@/components/shared/icon-tile';
import { pageMetadata } from '@/lib/seo/metadata';
import { Award, QrCode, ScanSearch } from 'lucide-react';
import { redirect } from 'next/navigation';
import { PageHero } from '@/components/shared/page-hero';
import { Reveal } from '@/components/shared/reveal';
import { VerifyForm } from '@/features/certificates/components/public/verify-form';
import { readVerificationCode } from '@/features/certificates/verification-code';

const LEAD =
  'Every certificate of our chapter carries a code. Enter it here to see whether the certificate is genuine.';

export const metadata = pageMetadata({
  path: '/verify',
  title: 'Verify a certificate',
  description: LEAD,
});

const WAYS = [
  {
    icon: ScanSearch,
    title: 'Find the code',
    text: 'It stands at the bottom of the certificate, at the end of the printed address.',
  },
  {
    icon: QrCode,
    title: 'Or scan it',
    text: 'The QR code beside it opens the same page on your phone.',
  },
  {
    icon: Award,
    title: 'Compare',
    text: 'You see who received it, what for and when. It should match the paper in your hand.',
  },
];

/** CER-05. */
export default async function VerifyPage({
  searchParams,
}: PageProps<'/verify'>) {
  const { code: given } = await searchParams;
  const text = typeof given === 'string' ? given.slice(0, 200) : undefined;
  const code = text && readVerificationCode(text);
  if (code) redirect(`/verify/${code}`);
  return (
    <>
      <PageHero title="Verify a certificate" lead={LEAD} motif="seal" />
      <div className="page-container grid gap-2xl py-3xl lg:grid-cols-2 lg:py-4xl">
        <VerifyForm
          value={text}
          error={
            text === undefined
              ? undefined
              : 'A code has 26 letters and numbers. Check that you copied all of it.'
          }
        />
        <ol className="flex flex-col gap-lg">
          {WAYS.map(({ icon: Icon, title, text: explanation }, index) => (
            <Reveal as="li" key={title} index={index} className="flex gap-md">
              <IconTile>
                <Icon aria-hidden strokeWidth={1.5} className="size-6" />
              </IconTile>
              <div className="flex flex-col gap-xs">
                <h2 className="type-h4 text-primary">{title}</h2>
                <p className="max-w-[52ch] type-body text-secondary">
                  {explanation}
                </p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </>
  );
}
