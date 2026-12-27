import { FileField, fileProblem } from '@/components/shared/file-field';

const TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

export const proofProblem = (file: File): string | null =>
  fileProblem(file, {
    types: TYPES,
    wrongType: 'Choose a PDF, PNG, JPEG or WebP file.',
    maxMegabytes: 6,
  });

/** ACH-02, ACH-04: one file, for reviewers only. `value` as in `AchievementChange.proof`. */
export function ProofField(props: {
  /** There is already a file on record. */
  saved: boolean;
  value: File | null | undefined;
  error: string | null;
  onChange: (value: File | null | undefined) => void;
}) {
  return (
    <FileField
      id="proof"
      label="Proof file (optional)"
      hint="A certificate or photo: PDF, PNG, JPEG or WebP, up to 6 MB. Only reviewers see it."
      types={TYPES}
      savedText="Your proof file is attached"
      {...props}
    />
  );
}
