import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';

/**
 * A lasting address for a PDF whose real one changes every few minutes. The API decides whether the
 * chapter may share it (PUB-04).
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/publications/[slug]/pdf'>,
): Promise<Response> {
  const { slug } = await params;
  try {
    const { url } = await apiRequest<{ url: string }>(
      `/publications/${encodeURIComponent(slug)}/pdf`,
    );
    return new Response(null, {
      status: 302,
      headers: { Location: url, 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    const isMissing = error instanceof ApiError && error.status === 404;
    return new Response(
      isMissing
        ? 'This PDF is not available.'
        : 'The PDF could not be opened. Please try again in a moment.',
      { status: isMissing ? 404 : 503 },
    );
  }
}
