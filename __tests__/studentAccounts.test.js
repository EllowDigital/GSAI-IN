// @vitest-environment node
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { describe, it, expect, vi } from 'vitest';

// Execute the actual Edge handler with an in-memory service client. No
// credentials, outbound network requests or Auth accounts are needed.
const studentId = '12345678-1111-4000-8000-000000000000';
const enrollment = {
  id: studentId,
  status: 'pending',
  student_name: 'Sam',
  parent_name: 'Test',
  student_email: 'sam@example.org',
  student_phone: '9876543210',
  parent_email: 'guardian@example.org',
  program: 'Sports',
};
const approve = {
  student_id: undefined,
  enrollment_id: studentId,
  join_date: '2027-01-20',
  aadhaar: '123456789012',
};
function fixture(name, options = {}) {
  const createUser = vi.fn(async () =>
    options.conflict
      ? { error: { code: 'email_exists', status: 422 } }
      : { data: { user: { id: 'new' } } }
  );
  const updateUserById = vi.fn(async () => ({ error: null }));
  const deleteUser = vi.fn(async () => ({ error: null }));
  const sendEnrollment = vi.fn(async () =>
    options.mailFailed ? 'failed' : 'accepted'
  );
  let serial = 0;
  const rpc = vi.fn(async (name, p) => {
    if (name === 'reserve_student_login')
      return {
        data:
          'GSAI-' +
          p.p_join_date.slice(0, 4) +
          '-' +
          String(++serial).padStart(4, '0'),
      };
    if (name === 'link_student_login')
      return options.failLink
        ? { error: { code: '23505' }, status: 409 }
        : options.ambiguous
          ? { error: { code: '' }, status: 0 }
          : { data: studentId };
    throw new Error('Unexpected RPC');
  });
  const client = {
    rpc,
    auth: {
      getUser: async () => ({
        data: {
          user: { id: 'self', app_metadata: { gsai_setup: options.setup } },
        },
      }),
      admin: { createUser, updateUserById, deleteUser },
    },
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
        order() {
          return this;
        },
        limit() {
          return this;
        },
        async single() {
          return {
            data:
              table === 'students'
                ? {
                    id: studentId,
                    join_date: '2026-07-09',
                    name: 'Sam',
                    program: 'Sports',
                  }
                : {
                    ...enrollment,
                    status: options.processed ? 'approved' : 'pending',
                  },
          };
        },
        async maybeSingle() {
          return {
            data:
              table === 'student_portal_accounts' && options.linked
                ? { student_id: studentId }
                : null,
          };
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
    return 'admin';
  });
  runInNewContext(js, {
    exports: {},
    crypto,
    console,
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
      welcome: (e, c) => ({ e, c }),
      sendEnrollment,
      recipients: (...values) => values.filter(Boolean),
      mobilePattern: /^[6-9]\d{9}$/,
    }),
  });
  const send = (body = {}) =>
    handler(
      new Request('https://example.invalid', {
        method: 'POST',
        headers: { authorization: 'Bearer example' },
        body: JSON.stringify({
          student_id: studentId,
          auth_user_id: 'linked',
          new_password: 'Only-a-test-value1',
          ...body,
        }),
      })
    );
  return { send, rpc, sendEnrollment, createUser, deleteUser, updateUserById };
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
  it('uses the admission year and a unique private code for every account', async () => {
    const api = fixture(create);
    const res = await api.send();
    expect(res.headers.get('cache-control')).toBe('no-store');
    const first = await res.json();
    const second = await (await api.send()).json();
    expect(first.login_id).toBe('GSAI-2026-0001');
    expect(first.default_password).toBe('GSAI-STUDENT-2026');
    expect(first.activation_code).toHaveLength(24);
    expect(first.activation_code).not.toEqual(second.activation_code);
    expect(api.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'gsai-2026-0001@student.gsai.app',
        email_confirm: true,
        password: first.default_password + '!' + first.activation_code,
        app_metadata: { gsai_setup: true },
        user_metadata: expect.objectContaining({
          require_password_setup: true,
        }),
      })
    );
  });
  it('links the approved enrollment before sending to its saved contacts', async () => {
    const api = fixture(create);
    const res = await (await api.send(approve)).json();
    expect(res).toMatchObject({
      login_id: 'GSAI-2027-0001',
      default_password: 'GSAI-STUDENT-2027',
      delivery: 'accepted',
    });
    expect(api.rpc).toHaveBeenLastCalledWith(
      'link_student_login',
      expect.objectContaining({
        p_request: studentId,
        p_auth: 'new',
        p_admin: 'admin',
        p_join_date: approve.join_date,
      })
    );
    expect(api.sendEnrollment).toHaveBeenCalledWith(
      expect.anything(),
      enrollment,
      'approved',
      expect.anything(),
      'admin'
    );
    expect(api.rpc.mock.invocationCallOrder[1]).toBeLessThan(
      api.sendEnrollment.mock.invocationCallOrder[0]
    );
  });
  it('does not recreate or notify for an already processed enrollment', async () => {
    const api = fixture(create, { processed: true });
    expect((await api.send(approve)).status).toBe(409);
    expect(api.createUser).not.toHaveBeenCalled();
    expect(api.sendEnrollment).not.toHaveBeenCalled();
  });
  it('keeps committed accounts on email failure and ambiguous commits', async () => {
    const api = fixture(create, { mailFailed: true });
    expect((await (await api.send(approve)).json()).delivery).toBe('failed');
    expect(api.deleteUser).not.toHaveBeenCalled();
    const uncertain = fixture(create, { ambiguous: true });
    expect((await uncertain.send(approve)).status).toBe(503);
    expect(uncertain.deleteUser).not.toHaveBeenCalled();
  });
  it('only clears setup for the authenticated pending account', async () => {
    const api = fixture(reset, { linked: true, setup: true });
    expect(
      (
        await api.send({
          action: 'complete-setup',
          new_password: 'GSAI-STUDENT-2026!abcd',
        })
      ).status
    ).toBe(400);
    expect((await api.send({ action: 'complete-setup' })).ok).toBe(true);
    expect(api.updateUserById).toHaveBeenCalledWith(
      'self',
      expect.objectContaining({ app_metadata: { gsai_setup: false } })
    );
    expect(
      (
        await fixture(reset, { linked: true }).send({
          action: 'complete-setup',
        })
      ).status
    ).toBe(403);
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
