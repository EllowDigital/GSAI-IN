// @vitest-environment node
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { describe, it, expect, vi,beforeEach,afterEach } from 'vitest';
import {withCors} from '../supabase/functions/_shared/cors';
import * as pins from '../supabase/functions/_shared/studentPin';
beforeEach(()=>vi.stubGlobal('Deno',{env:{get:()=> 'server-test-secret'}}));
afterEach(()=>vi.unstubAllGlobals());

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
          p.p_join_date.slice(2, 4) +
          '-' +
          String(++serial).padStart(3, '0'),
      };
    if(name==='issue_student_pin')return {data:options.issue??'issued'};
    if(name==='consume_student_pin')return {data:options.valid?'linked':null};
    if (name === 'link_student_login')
      return options.failLink
        ? { error: { code: '23505' }, status: 409 }
        : options.ambiguous
          ? { error: { code: '' }, status: 0 }
          : { data: studentId };
    throw new Error('Unexpected RPC');
  });
  const getUserById=vi.fn(async()=>({data:{user:{id:'linked',app_metadata:{gsai_pin:true,gsai_year:'2026',gsai_setup:!options.done}}}}));
  const generateLink=vi.fn(async()=>({data:{user:(await getUserById()).data.user,properties:{hashed_token:'token'}}}));
  const verifyOtp=vi.fn(async()=>({data:{session:{user:{id:options.mismatch?'other':'linked'},access_token:'access',refresh_token:'refresh'}}}));
  const client = {
    rpc,
    auth: {
      getUser: async () => ({
        data: {
          user: { id: 'self', app_metadata: { gsai_setup: options.setup } },
        },
      }),
      verifyOtp,admin: { createUser, updateUserById, deleteUser,getUserById,generateLink },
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
                ? { student_id: studentId,login_id:'GSAI-26-001' }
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
      withCors,...pins,freshPin:()=>({}),passwordChanged:()=>({}),deliver:async()=>({ok:true}),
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
  return { send, generateLink,verifyOtp,rpc, sendEnrollment, createUser, deleteUser, updateUserById };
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
  it('uses a random temporary password and a unique private code for every account', async () => {
    const api = fixture(create);
    const res = await api.send();
    expect(res.headers.get('cache-control')).toBe('no-store');
    const first = await res.json();
    const second = await (await api.send()).json();
    expect(first.login_id).toBe('GSAI-26-001');
    expect(first.default_password).toMatch(/^GSAI-STUDENT-[A-HJ-NP-Z2-9]{8}$/);
    expect(second.default_password).not.toBe(first.default_password);
    expect(first.activation_code).toMatch(/^[1-9]\d{3}$/);
    expect(second.activation_code).toHaveLength(4);
    const stored=api.rpc.mock.calls[1][1];
    expect(stored.p_digest).toMatch(/^[a-f0-9]{64}$/);
    expect(stored.p_tag).toMatch(/^[a-f0-9]{64}$/);
    expect(stored.p_digest).toEqual(await pins.proof(first.login_id,first.default_password,first.activation_code));
    expect(api.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'gsai-26-001@student.gsai.app',
        email_confirm: true,
        password: expect.not.stringContaining(first.default_password),
        app_metadata: { gsai_setup: true,gsai_pin:true,gsai_year:'2026' },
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
      login_id: 'GSAI-27-001',
      default_password: expect.stringMatching(/^GSAI-STUDENT-[A-Z2-9]{8}$/),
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
      expect.objectContaining({ app_metadata: { gsai_setup: false,gsai_pin:false } })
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
  it('never lets staff choose a student password: a reset issues a one-time PIN', async () => {
    for (const options of [{}, { linked: true, role: 'admin' }]) {
      const api = fixture(reset, options);
      expect((await api.send()).ok).toBe(false);
      expect(api.updateUserById).not.toHaveBeenCalled();
    }
    const api = fixture(reset, { linked: true, done: true });
    const res = await api.send();
    expect(res.ok).toBe(true);
    expect((await res.json()).activation_code).toMatch(/^\d{4}$/);
    expect(api.updateUserById).toHaveBeenCalledTimes(1);
    const [id, change] = api.updateUserById.mock.calls[0];
    expect(id).toBe('linked');
    expect(change.password).not.toBe('Only-a-test-value1');
    expect(change).toMatchObject({
      app_metadata: { gsai_setup: true, gsai_pin: true, gsai_year: '2026' },
      user_metadata: { require_password_setup: true },
    });
  });
});

const verify={action:'verify-pin',pin:'6842',login_id:'gsai-26-001',temporary_password:'GSAI-STUDENT-2026'};
it('requires a successful atomic PIN claim and the same identity for the session',async()=>{
  const api=fixture('reset-student-password',{forbidden:true});
  expect((await api.send({...verify,pin:'abcd'})).status).toBe(400);
  expect(api.rpc).not.toHaveBeenCalled();
  expect((await api.send(verify)).status).toBe(400);
  expect(api.generateLink).not.toHaveBeenCalled();
  const valid=fixture('reset-student-password',{valid:true,forbidden:true});
  const res=await valid.send(verify);
  expect(await res.json()).toEqual({access_token:'access',refresh_token:'refresh'});
  expect(res.headers.get('cache-control')).toBe('no-store');
  expect(valid.verifyOtp).toHaveBeenCalledWith({type:'email',token_hash:'token'});
  expect((await fixture('reset-student-password',{valid:true,mismatch:true}).send(verify)).status).toBe(400);
});
it('keeps PIN reissue admin only and throttled',async()=>{
  const body={action:'reissue-pin'};
  for(const [options,status] of [[{forbidden:true},403],[{issue:'wait'},429],[{},200]]){
    const api=fixture('reset-student-password',{linked:true,...options});
    const response=await api.send(body);
    expect(response.status).toBe(status);
    if(status===200)expect((await response.json()).activation_code).toMatch(/^\d{4}$/);
    expect(api.updateUserById).not.toHaveBeenCalled();
  }
});
it('rejects predictable PINs and binds the proof to all three credentials',async()=>{
 for(let i=0;i<300;i++) expect(pins.randomPin('2026')).not.toMatch(/^(1234|0000|2026|4321|1111)$/);
 const digest=await pins.proof('GSAI-26-001','GSAI-STUDENT-2026','6842');
 expect(await pins.proof('GSAI-26-002','GSAI-STUDENT-2026','6842')).not.toEqual(digest);
 expect(await pins.proof('GSAI-26-001','GSAI-STUDENT-1926','6842')).not.toEqual(digest);
});
