/**
 * Whether the content is a PDF: the header in the first bytes and the end marker near the last.
 * The client's file name and MIME type are never consulted.
 */
export function isPdf(data: Buffer): boolean {
  return (
    data.toString('latin1', 0, 5) === '%PDF-' &&
    data.subarray(-1024).includes('%%EOF')
  );
}
