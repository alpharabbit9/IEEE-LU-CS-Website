'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FileField, fileProblem } from '@/components/shared/file-field';
import type { Contributor } from '@/features/members/types';
import { AuthorForm } from '@/features/submissions/components/author-form';
import { LoadMyContent } from '@/features/submissions/components/load-my-content';
import {
  publicationSchema,
  type PublicationValues,
  toBody,
  toValues,
} from '../schema';
import type { MyPublication } from '../types';
import { PublicationFields } from './publication-fields';

const PDF = ['application/pdf'];

/** `/me/submissions/publications/…` (PUB-01..04, SUB-03). */
export function PublicationEditor({
  id,
  me,
}: {
  id?: string;
  /** Starts the authors of a new publication. */
  me?: Contributor;
}) {
  if (!id) return <Editor me={me} />;
  return (
    <LoadMyContent<MyPublication> path="publications" id={id}>
      {(publication) => <Editor saved={publication} />}
    </LoadMyContent>
  );
}

function Editor({ saved, me }: { saved?: MyPublication; me?: Contributor }) {
  const [hasPdf, setHasPdf] = useState(saved?.hasPdf ?? false);
  const [pdf, setPdf] = useState<File | null | undefined>(undefined);
  const form = useForm<PublicationValues>({
    resolver: zodResolver(publicationSchema),
    defaultValues: toValues(saved, me && [me]),
  });
  const problem = pdf
    ? fileProblem(pdf, {
        types: PDF,
        wrongType: 'Choose a PDF file.',
        maxMegabytes: 10,
      })
    : null;
  return (
    <AuthorForm
      path="publications"
      saved={saved}
      form={form}
      toBody={toBody}
      problem={problem}
      attachments={pdf === undefined ? [] : [{ route: 'pdf', file: pdf }]}
      onStored={(stored) => {
        setHasPdf((stored as MyPublication).hasPdf);
        setPdf(undefined);
      }}
    >
      <PublicationFields form={form} />
      <FileField
        id="publication-pdf"
        label="PDF (optional)"
        hint="Up to 10 MB. Visitors get it only after an admin confirms that the publisher allows it."
        types={PDF}
        savedText="Your PDF is attached"
        saved={hasPdf}
        value={pdf}
        error={problem}
        onChange={setPdf}
      />
    </AuthorForm>
  );
}
