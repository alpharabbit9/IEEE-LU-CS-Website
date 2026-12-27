import { proxyToApi } from '@/lib/api/proxy-handler';
import { getAccessToken } from '@/lib/auth/session';
import { getServerEnv } from '@/lib/env';

async function handle(
  request: Request,
  { params }: RouteContext<'/api/proxy/[...path]'>,
): Promise<Response> {
  const { path } = await params;
  const env = getServerEnv();
  return proxyToApi(request, path, {
    apiBaseUrl: env.API_BASE_URL,
    sharedSecret: env.PROXY_SHARED_SECRET,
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
