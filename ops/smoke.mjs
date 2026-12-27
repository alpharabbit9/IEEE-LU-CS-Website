/**
 * Checks a deployed copy from outside, without changing anything in it:
 *
 *   node ops/smoke.mjs https://staging.example.org https://api-staging.example.org
 *
 * Signing in and receiving an invitation need a person: see docs/operations/deployment.md.
 */
const [site, api] = process.argv.slice(2).map((url) => url.replace(/\/$/, ''));
if (!site || !api) {
  console.error('Usage: node ops/smoke.mjs <website address> <API address>');
  process.exit(2);
}

const get = (url, options = {}) =>
  fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(30_000),
    ...options,
  });
const must = (condition, message) => {
  if (!condition) throw new Error(message);
};

const checks = {
  'the API and its database answer': async () => {
    const answer = await get(`${api}/api/v1/health`);
    must(answer.status === 200, `status ${answer.status}`);
    must(answer.headers.get('x-request-id'), 'no request id');
  },
  'the API description is not public': async () => {
    const { status } = await get(`${api}/api/docs`);
    must(status === 404, `status ${status}`);
  },
  'the API refuses other websites': async () => {
    const answer = await get(`${api}/api/v1/health`, {
      headers: { Origin: 'https://elsewhere.example' },
    });
    const allowed = answer.headers.get('access-control-allow-origin');
    must(allowed !== '*' && allowed !== 'https://elsewhere.example', allowed);
  },
  'the API asks who is there': async () => {
    const { status } = await get(`${api}/api/v1/me/profile`);
    must(status === 401, `status ${status}`);
  },
  'security headers are set': async () => {
    const { headers } = await get(site);
    const policy = headers.get('content-security-policy') ?? '';
    must(policy.includes("'nonce-"), 'no content policy');
    must(!policy.includes('unsafe-eval'), 'the policy allows eval');
    must(headers.get('x-content-type-options') === 'nosniff', 'no nosniff');
    if (site.startsWith('https:')) {
      must(headers.get('strict-transport-security'), 'no HSTS');
    }
  },
  'an unknown certificate is reported as such': async () => {
    const page = await (await get(`${site}/verify/SMOKE-TEST`)).text();
    must(page.includes('We do not know this certificate'), 'other text');
  },
  'the dashboard sends visitors to the login': async () => {
    const answer = await get(`${site}/dashboard`);
    const target = answer.headers.get('location') ?? '';
    must(
      answer.status >= 300 && answer.status < 400 && target.includes('/login'),
      `status ${answer.status}`,
    );
  },
};
for (const path of [
  '/',
  '/about',
  '/events',
  '/members',
  '/gallery',
  '/posts',
  '/contact',
  '/join',
  '/login',
  '/sitemap.xml',
  '/robots.txt',
]) {
  checks[`${path} opens`] = async () => {
    const { status } = await get(`${site}${path}`);
    must(status === 200, `status ${status}`);
  };
}

let failed = 0;
for (const [name, check] of Object.entries(checks)) {
  try {
    await check();
    console.log(`ok    ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL  ${name}: ${error.message}`);
  }
}
console.log(failed === 0 ? 'All checks passed.' : `${failed} failed.`);
process.exitCode = failed === 0 ? 0 : 1;
