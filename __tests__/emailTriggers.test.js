// @vitest-environment node
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const env = {
  RESEND_API_KEY: 'example',
  ACADEMY_CONTACT_EMAIL: 'academy@example.org',
  ADMIN_CC_EMAIL: 'director@example.org',
  SMOKE_TEST_RECIPIENT: 'test@example.org',
  EMAIL_SMOKE_TEST_KEY: 'fixture-key',
};
const row = {
  id: 'aaaaaaaa-0000-4000-8010-aaaaaaaaaaaa',
  student_name: 'Training Student',
  parent_name: 'Parent',
  student_email: 'test1@example.org',
  parent_email: 'test2@example.org',
  student_phone: '9234567890',
  program: 'Karate',
};
const member = {
  ...row,
  login_id: 'gsai-2026-0001',
  display_name: 'Student',
  role_names: ['Editor'],
  grants: ['news.read', 'news.update'],
  user_id: row.id,
};
const address = 'external@example.org';
beforeEach(() => {
  vi.stubGlobal('Deno', { env: { get: (key) => env[key] } });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, request) =>
      Response.json(
        url.endsWith('/batch')
          ? {
              data: JSON.parse(request.body).map((_, index) => ({
                id: 'item-' + index,
              })),
            }
          : { id: 'item' }
      )
    )
  );
  vi.spyOn(console, 'info').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function fixture(name, { denied = false, members = [member] } = {}) {
  const shared = {
    ...(await import('../supabase/functions/_shared/cors')),
    ...(await import('../supabase/functions/_shared/mailer')),
    ...(await import('../supabase/functions/_shared/letters')),
    ...(await import('../supabase/functions/_shared/academyRules')),
    ...(await import('../supabase/functions/_shared/emailConfig')),
  };
  const js = ts.transpileModule(
    readFileSync('supabase/functions/' + name + '/index.ts', 'utf8'),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }
  ).outputText;
  const log = vi.fn();
  const db = {
    rpc: vi.fn(async () => ({ data: members })),
    from: () => ({
      select() {
        return this;
      },
      eq() {
        return this;
      },
      gte() {
        return this;
      },
      is() {
        return this;
      },
      ilike(_column, value) {
        this.onFile = [row.parent_email, row.student_email].includes(value);
        return this;
      },
      limit() {
        return { data: this.onFile ? [row] : [] };
      },
      order() {
        return this;
      },
      range() {
        return { data: [row, row] };
      },
      single() {
        return { data: row };
      },
      insert(data) {
        log(data);
        return this;
      },
      update(data) {
        log(data);
        return this;
      },
    }),
  };
  class RequestAuthError extends Error {
    status = 403;
  }
  let handler;
  runInNewContext(js, {
    exports: {},
    crypto,
    console,
    Response,
    URL,
    setTimeout: (fn) => fn(),
    Deno: {
      ...globalThis.Deno,
      serve: (fn) => {
        handler = fn;
      },
    },
    require: () => ({
      ...shared,
      createClient: () => db,
      RequestAuthError,
      verifyRequestJwt: async () => ({}),
      requireAdminUser: async () => {
        if (denied) throw new RequestAuthError('Admin only');
        return 'admin';
      },
    }),
  });
  const send = async (body, key = '') =>
    handler(
      new Request('https://example.invalid/', {
        method: 'POST',
        headers: { 'x-test-key': key,origin:'http://localhost:8080' },
        body: JSON.stringify(body),
      })
    );
  return { send, log, db };
}
const bodyAt = (i = 0) => JSON.parse(fetch.mock.calls[i][1].body);
it('restricts public submissions to configured academy inboxes', async () => {
  const api = await fixture('send-enrollment-received-email');
  expect((await api.send({ to: address })).status).toBe(400);
  expect(
    (await api.send({ enrollmentId: row.id, to: address, studentName: 'fake' }))
      .ok
  ).toBe(true);
  expect(bodyAt()).toMatchObject({
    to: [env.ACADEMY_CONTACT_EMAIL],
    bcc: [env.ADMIN_CC_EMAIL],
  });
  expect(bodyAt().text).toContain(row.student_email);
  expect(bodyAt().text).not.toContain('fake');
  expect(fetch).toHaveBeenCalledTimes(1);
  // The application is claimed before sending, so it notifies staff once.
  expect(api.log).toHaveBeenCalledWith({
    staff_notified_at: expect.any(String),
  });
});
it.each(['contacted', 'rejected'])(
  'uses both saved contacts on %s',
  async (action) => {
    const api = await fixture('send-email');
    const res = await api.send({
      kind: 'enrollment',
      id: row.id,
      action,
      to: address,
    });
    if(action==='contacted')expect(bodyAt().text).toContain('प्रवेश आवेदन मिल गया है');
    expect(await res.json()).toMatchObject({ delivery: 'accepted' });
    expect(bodyAt()).toMatchObject({
      to: [row.student_email],
      bcc: [row.parent_email],
    });
    expect(api.log).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'sent' })
    );
  }
);
it('resolves permissions from the saved role and skips revoked and missing contacts', async () => {
  const api = await fixture('send-email', {
    members: [
      member,
      { ...member, student_email: null, parent_email: null },
      { ...member, grants: [] },
    ],
  });
  const res = await api.send({
    kind: 'cms',
    roleId: row.id,
    to: address,
    grants: ['news.delete'],
  });
  expect(await res.json()).toEqual({ sent: 1, failed: 0, missing: 1 });
  expect(api.db.rpc).toHaveBeenCalledWith('cms_notice_recipients', {
    p_user: null,
    p_role: row.id,
  });
  expect(bodyAt().to).toEqual([row.student_email]);
  expect(bodyAt().text).toContain('Editor');
  expect(bodyAt().text).not.toContain('delete');
});
it('allows the saved parent address when no student address is present', async () => {
  const api = await fixture('send-email', {
    members: [{ ...member, student_email: null }],
  });
  await api.send({ kind: 'cms', userId: row.id });
  expect(bodyAt().to).toEqual([row.parent_email]);
});
it('sends the edited fee message, period, amount and actual portal link', async () => {
  const api = await fixture('send-email');
  const payload = {
    kind: 'fee',
    studentName: 'Student',
    period: 'July 2026',
    amount: 2500,
    message: 'Please confirm payment.',
  };
  expect((await api.send({ ...payload, to: 'broken' })).status).toBe(400);
  // An address that is not saved on any student record is refused.
  expect((await api.send({ ...payload, to: address })).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
  expect((await api.send({ ...payload, to: row.parent_email })).ok).toBe(true);
  expect(bodyAt().text).toContain(payload.message);
  expect(bodyAt().text).toContain('₹2,500');expect(bodyAt().text).toContain('बकाया राशि');
  expect(bodyAt().text).toContain('/student/dashboard?tab=fees');
});
it.each(['competition', 'event'])(
  'logs the deduplicated %s notification result',
  async (type) => {
    const api = await fixture('send-bulk-announcement');
    const res = await api.send({ type, title: 'Practice', date: '2027-01-04' });
    expect(await res.json()).toMatchObject({ sent: 2, total: 2, failed: 0 });
    expect(bodyAt()[0].html).toContain('अकादमी');
  expect(bodyAt().map((m) => m.to[0])).toEqual([
      row.student_email,
      row.parent_email,
    ]);
    expect(api.log).toHaveBeenCalledWith(
      expect.objectContaining({ sent_count: 2 })
    );
  }
);
it.each(['send-email', 'send-bulk-announcement'])(
  'rejects non-admin triggers on %s',
  async (name) => {
    const api = await fixture(name, { denied: true });
    expect((await api.send({ kind: 'cms', userId: row.id })).status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  }
);
it('keeps the smoke check protected and covers all three identities', async () => {
  const api = await fixture('send-email-smoke-test');
  expect((await api.send({})).status).toBe(401);
  expect(fetch).not.toHaveBeenCalled();
  expect((await api.send({}, env.EMAIL_SMOKE_TEST_KEY)).ok).toBe(true);
  expect(new Set([bodyAt(0).from, bodyAt(1).from, bodyAt(2).from]).size).toBe(
    3
  );
});
