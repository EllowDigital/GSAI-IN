// @vitest-environment node
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { describe, it, expect, vi } from 'vitest';

// Execute the actual Edge handler with an in-memory service client. No
// credentials, outbound network requests or Auth accounts are needed.
function fixture(name, options = {}) {
  const createUser = vi.fn(async () =>
    options.conflict
      ? { error: { code: 'email_exists' } }
      : { data: { user: { id: 'new' } } }
  );
  const updateUserById = vi.fn(async () => ({ error: null }));
  const deleteUser = vi.fn(async () => ({ error: null }));
  const client = {
    auth: { admin: { createUser, updateUserById, deleteUser } },
    from(table) {
      return {
        select() {
          return this;
        },
        eq() {
          return table === 'user_roles'
            ? Promise.resolve({ data: [{ role: options.role ?? 'student' }] })
            : this;
        },
        async maybeSingle() {
          if (table === 'students') return { data: { id: 'student' } };
          return { data: options.linked ? { student_id: 'student' } : null };
        },
        async upsert() {
          return { error: null };
        },
        async insert() {
          return { error: options.failLink ? { code: '23505' } : null };
        },
      };
    },
  };
  const source = readFileSync(
    'supabase/functions/' + name + '/index.ts',
    'utf8'
  );
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  let handler;
  class RequestAuthError extends Error {
    status = 403;
  }
  const requireAdminUser = vi.fn(async () => {
    if (options.forbidden) throw new RequestAuthError('Forbidden');
  });
  runInNewContext(js, {
    exports: {},
    crypto,
    TextEncoder,
    Response,
    URL,
    Deno: {
      env: { get: () => '' },
      serve: (fn) => {
        handler = fn;
      },
    },
    require: () => ({
      createClient: () => client,
      RequestAuthError,
      requireAdminUser,
    }),
  });
  const send = (body = {}) =>
    handler(
      new Request('https://example.invalid', {
        method: 'POST',
        body: JSON.stringify({
          student_id: 'student',
          login_id: 'Sample123',
          auth_user_id: 'linked',
          new_password: 'only-a-test-value',
          ...body,
        }),
      })
    );
  return { send, createUser, deleteUser, updateUserById };
}
describe('student account functions', () => {
  const create = 'create-student-account';
  const reset = 'reset-student-password';
  it.each([create, reset])(
    'requires administrator access to %s',
    async (name) => {
      const api = fixture(name, { forbidden: true });
      expect((await api.send()).status).toBe(403);
      expect(api.createUser).not.toHaveBeenCalled();
      expect(api.updateUserById).not.toHaveBeenCalled();
    }
  );
  it('uses distinct generated credentials and returns the actual password once', async () => {
    const api = fixture(create);
    const res = await api.send({ password: 'legacy' });
    expect(res.headers.get('cache-control')).toBe('no-store');
    const first = await res.json();
    const second = await (await api.send()).json();
    expect(first.default_password).toHaveLength(36);
    expect(first.default_password).not.toEqual(second.default_password);
    expect(api.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        password: first.default_password,
        user_metadata: expect.objectContaining({
          require_password_setup: true,
        }),
      })
    );
  });
  it('rejects invalid input before creating an identity', async () => {
    const api = fixture(create);
    expect((await api.send({ temporary_password: 'short' })).status).toBe(400);
    expect((await api.send({ login_id: 'bad@domain' })).status).toBe(400);
    expect(api.createUser).not.toHaveBeenCalled();
  });
  it('never takes over a login on conflict', async () => {
    const api = fixture(create, { conflict: true });
    expect((await api.send()).status).toBe(409);
    expect(api.updateUserById).not.toHaveBeenCalled();
    expect(api.deleteUser).not.toHaveBeenCalled();
  });
  it('only compensates the newly created identity when linking fails', async () => {
    const api = fixture(create, { failLink: true });
    expect((await api.send()).status).toBe(409);
    expect(api.deleteUser).toHaveBeenCalledWith('new');
  });
  it('only resets linked student identities and requires password setup', async () => {
    for (const options of [{}, { linked: true, role: 'admin' }]) {
      const api = fixture(reset, options);
      expect((await api.send()).ok).toBe(false);
      expect(api.updateUserById).not.toHaveBeenCalled();
    }
    const api = fixture(reset, { linked: true });
    expect((await api.send()).ok).toBe(true);
    expect(api.updateUserById).toHaveBeenCalledWith(
      'linked',
      expect.objectContaining({
        user_metadata: { require_password_setup: true },
      })
    );
  });
});
