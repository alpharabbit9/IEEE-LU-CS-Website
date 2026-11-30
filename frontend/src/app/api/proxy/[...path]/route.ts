import { proxyToApi } from '@/lib/api/proxy-handler';
import { getAccessToken } from '@/lib/auth/session';
import { getServerEnv } from '@/lib/env';

async function handle(
  request: Request,
  { params }: RouteContext<'/api/proxy/[...path]'>,
): Promise<Response> {
  const { path } = await params;
  return proxyToApi(request, path, {
    apiBaseUrl: getServerEnv().API_BASE_URL,
    getAccessToken,
  });
}

export {
  handle as DELETE,
  handle as GET,
  handle as PATCH,
  handle as POST,
  handle as PUT,
};
