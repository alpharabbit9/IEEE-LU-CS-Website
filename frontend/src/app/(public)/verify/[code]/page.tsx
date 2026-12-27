import type { Metadata } from 'next';
import { LoadProblem } from '@/components/shared/load-problem';
import { TextLink } from '@/components/ui/text-link';
import { VerificationResult } from '@/features/certificates/components/public/verification-result';
import { verifyCertificate } from '@/features/certificates/verify-certificate';

export const metadata: Metadata = {
  title: 'Certificate check',
  // It names a person who never asked to be found through a search engine.
  robots: { index: false, follow: false },
};

/** CER-04, CER-07, CER-10. The QR code of every certificate leads here. */
export default async function VerificationPage({
  params,
}: PageProps<'/verify/[code]'>) {
  const code = decode((await params).code);
  const result = await verifyCertificate(code);
  if (typeof result === 'string') {
    return (
      <>
        <h1 className="sr-only">Certificate check</h1>
        <LoadProblem>
          {result === 'limited'
            ? 'You checked many codes in a short time. Wait a minute, then reload this page.'
            : 'The certificate could not be checked. Please try again in a moment.'}
        </LoadProblem>
      </>
    );
  }
  return (
    <div className="page-container py-3xl lg:py-4xl">
      <div className="mx-auto flex max-w-200 flex-col items-start gap-lg *:first:w-full">
        <VerificationResult result={result} code={code} />
        <TextLink href="/verify">Check another certificate</TextLink>
      </div>
    </div>
  );
}

/** Anything at all may stand in the address, also something that cannot be decoded. */
function decode(text: string): string {
  try {
    return decodeURIComponent(text).slice(0, 60);
  } catch {
    return text.slice(0, 60);
  }
}
