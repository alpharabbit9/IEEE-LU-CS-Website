export const DOI = /^10\.\d{4,9}\/\S+$/;

/** People paste a DOI in many forms; it is kept as the bare name, the part that never changes. */
export const normaliseDoi = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  return (
    value
      .trim()
      .replace(/^(https?:\/\/)?(dx\.)?doi\.org\//i, '')
      .replace(/^doi:\s*/i, '') || null
  );
};
