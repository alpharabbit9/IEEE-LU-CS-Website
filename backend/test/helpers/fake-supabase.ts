import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';

const JWKS_PATH = '/auth/v1/.well-known/jwks.json';
const ADMIN_USERS_PATH = '/auth/v1/admin/users';
const INVITE_PATH = '/auth/v1/invite';
const OBJECT_PATH = '/storage/v1/object/';

export interface CreateUserRequest {
  email: string;
  password: string;
  email_confirm: boolean;
  /** The `apikey` header the backend sent (proves the service-role key is used). */
  apiKey: string | undefined;
}

export interface FakeReply {
  status: number;
  body: unknown;
}

/** Decides how one createUser call is answered; may also act, for example to simulate a race. */
export type CreateUserHandler = (
  request: CreateUserRequest,
) => FakeReply | Promise<FakeReply>;

export interface InviteRequest {
  email: string;
  /** The `redirect_to` query parameter: where the invitation link lands. */
  redirectTo: string | null;
  apiKey: string | undefined;
}

/** Decides how one inviteUserByEmail call is answered (ADR 0008 §7). */
export type InviteHandler = (
  request: InviteRequest,
) => FakeReply | Promise<FakeReply>;

export interface StoredObject {
  /** `<bucket>/<path>` */
  key: string;
  contentType: string | undefined;
  data: Buffer;
}

export interface FakeSupabase {
  /** Use as SUPABASE_URL. */
  origin: string;
  serveJwks: (jwks: unknown) => void;
  /** Replaces the createUser behaviour; the default creates a user with a fresh id. */
  onCreateUser: (handler: CreateUserHandler) => void;
  createUserRequests: () => CreateUserRequest[];
  /** Replaces the invite behaviour; the default invites a user with a fresh id. */
  onInvite: (handler: InviteHandler) => void;
  inviteRequests: () => InviteRequest[];
  deletedUserIds: () => string[];
  /** Supabase Storage: what is stored now, and the paths removed so far. */
  storedObjects: () => StoredObject[];
  removedObjects: () => string[];
  /** While true, every storage call answers 500. */
  failStorage: (failing: boolean) => void;
  reset: () => void;
  close: () => Promise<void>;
}

/** Answers like Supabase Auth's Admin API: the user object on success, `error_code` on failure. */
export const createdUser = (email: string, id = randomUUID()): FakeReply => ({
  status: 200,
  body: { id, aud: 'authenticated', role: 'authenticated', email },
});

export const authError = (status: number, errorCode: string): FakeReply => ({
  status,
  body: { code: status, error_code: errorCode, msg: errorCode },
});

async function readBytes(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  return JSON.parse((await readBytes(request)).toString('utf8') || '{}');
}

/**
 * A local stand-in for a Supabase project: the published key set plus the Admin API calls sign-up
 * and admin invitations make. Real HTTP through the real supabase-js client, so request shape and error parsing
 * are exercised rather than stubbed (plan.md Phase 03 tests sign their own tokens the same way).
 */
export async function startFakeSupabase(): Promise<FakeSupabase> {
  let jwks: unknown = { keys: [] };
  let createRequests: CreateUserRequest[] = [];
  let deleted: string[] = [];
  /** Users this fake has answered as created, by id: supabase-js reads one back before deleting. */
  let users = new Map<string, unknown>();
  const defaultHandler: CreateUserHandler = ({ email }) => createdUser(email);
  let handler = defaultHandler;
  let invites: InviteRequest[] = [];
  const defaultInvite: InviteHandler = ({ email }) => createdUser(email);
  let inviteHandler = defaultInvite;
  let objects = new Map<string, StoredObject>();
  let removed: string[] = [];
  let storageFails = false;

  const remember = (answer: FakeReply): void => {
    const user = answer.body as { id?: unknown };
    if (answer.status === 200 && typeof user.id === 'string') {
      users.set(user.id, answer.body);
    }
  };

  const server = createServer((request, response) => {
    const reply = ({ status, body }: FakeReply): void => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(body));
    };
    const url = request.url ?? '';

    if (request.method === 'GET' && url === JWKS_PATH) {
      reply({ status: 200, body: jwks });
      return;
    }

    if (request.method === 'POST' && url === ADMIN_USERS_PATH) {
      void readJson(request).then(async (body) => {
        const fields = body as Omit<CreateUserRequest, 'apiKey'>;
        const call: CreateUserRequest = {
          email: fields.email,
          password: fields.password,
          email_confirm: fields.email_confirm,
          apiKey: request.headers.apikey as string | undefined,
        };
        createRequests.push(call);
        const answer = await handler(call);
        remember(answer);
        reply(answer);
      });
      return;
    }

    const { pathname, searchParams } = new URL(url, 'http://fake');
    if (request.method === 'POST' && pathname === INVITE_PATH) {
      void readJson(request).then(async (body) => {
        const call: InviteRequest = {
          email: (body as { email: string }).email,
          redirectTo: searchParams.get('redirect_to'),
          apiKey: request.headers.apikey as string | undefined,
        };
        invites.push(call);
        const answer = await inviteHandler(call);
        remember(answer);
        reply(answer);
      });
      return;
    }

    if (pathname.startsWith(OBJECT_PATH)) {
      const key = decodeURIComponent(pathname.slice(OBJECT_PATH.length));
      void readBytes(request).then((data) => {
        if (storageFails) {
          reply({ status: 500, body: { message: 'storage is down' } });
        } else if (key.startsWith('upload/sign/')) {
          const path = key.slice('upload/sign/'.length);
          if (request.method === 'PUT') {
            objects.set(path, {
              key: path,
              contentType: request.headers['content-type'],
              data,
            });
          }
          reply({
            status: 200,
            body: { url: `/object/${key}?token=upload`, Key: path },
          });
        } else if (request.method === 'GET') {
          const isInfo = key.startsWith('info/');
          const object = objects.get(isInfo ? key.slice('info/'.length) : key);
          if (!object) {
            reply({
              status: 400,
              body: { statusCode: '404', message: 'Object not found' },
            });
          } else if (isInfo) {
            reply({ status: 200, body: { size: object.data.byteLength } });
          } else {
            response.writeHead(200);
            response.end(object.data);
          }
        } else if (request.method === 'POST' && key.startsWith('sign/')) {
          reply(
            objects.has(key.slice('sign/'.length))
              ? {
                  status: 200,
                  body: { signedURL: `/object/${key}?token=signed` },
                }
              : { status: 404, body: { message: 'Object not found' } },
          );
        } else if (request.method === 'POST') {
          objects.set(key, {
            key,
            contentType: request.headers['content-type'],
            data,
          });
          reply({ status: 200, body: { Key: key, Id: randomUUID() } });
        } else if (request.method === 'DELETE') {
          const { prefixes } = JSON.parse(data.toString('utf8')) as {
            prefixes: string[];
          };
          for (const path of prefixes) {
            objects.delete(`${key}/${path}`);
            removed.push(path);
          }
          reply({ status: 200, body: [] });
        }
      });
      return;
    }

    if (url.startsWith(`${ADMIN_USERS_PATH}/`)) {
      const id = url.slice(ADMIN_USERS_PATH.length + 1);
      const user = users.get(id);
      if (!user) {
        reply(authError(404, 'user_not_found'));
        return;
      }
      if (request.method === 'GET') {
        reply({ status: 200, body: user });
        return;
      }
      if (request.method === 'DELETE') {
        users.delete(id);
        deleted.push(id);
        reply({ status: 200, body: {} });
        return;
      }
    }

    reply({ status: 404, body: { msg: 'not found' } });
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address() as AddressInfo;

  return {
    origin: `http://127.0.0.1:${port}`,
    serveJwks: (value) => {
      jwks = value;
    },
    onCreateUser: (next) => {
      handler = next;
    },
    createUserRequests: () => createRequests,
    onInvite: (next) => {
      inviteHandler = next;
    },
    inviteRequests: () => invites,
    deletedUserIds: () => deleted,
    storedObjects: () => [...objects.values()],
    removedObjects: () => removed,
    failStorage: (failing) => {
      storageFails = failing;
    },
    reset: () => {
      handler = defaultHandler;
      inviteHandler = defaultInvite;
      invites = [];
      createRequests = [];
      deleted = [];
      users = new Map();
      objects = new Map();
      removed = [];
      storageFails = false;
    },
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}
