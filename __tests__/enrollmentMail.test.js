// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enrollSchema, enrollmentRow } from '../src/utils/enrollment';
import {
  recipients,
  publishingGuide,
  publishingRule,
} from '../supabase/functions/_shared/academyRules';

const form = {
  studentName: ' Sam <Test> ',
  age: '12',
  gender: 'Male',
  program: 'Karate',
  parentName: 'Parent',
  aadharNumber: '234567890123',
};
const student = { studentEmail: 'Sam@example.org', studentPhone: '9876543210' };
const parent = { parentEmail: 'parent@example.org', parentPhone: '8765432109' };
const row = enrollmentRow(
  enrollSchema.parse({ ...form, ...student, ...parent }),
  'fixture'
);

describe('contact validation and storage', () => {
  it.each([
    student,
    parent,
    { ...student, ...parent },
    { studentEmail: student.studentEmail, parentPhone: parent.parentPhone },
  ])('maps supplied fields and leaves missing contacts null', (contacts) => {
    const entry = enrollmentRow(
      enrollSchema.parse({ ...form, ...contacts }),
      'fixture'
    );
    expect(entry).toMatchObject({
      student_name: 'Sam <Test>',
      parent_phone: contacts.parentPhone ?? null,
      student_phone: contacts.studentPhone ?? null,
      student_email: contacts.studentEmail ?? null,
      parent_email: contacts.parentEmail ?? null,
    });
  });
  it.each([
    {},
    { studentPhone: student.studentPhone },
    { parentEmail: parent.parentEmail },
    { ...student, parentEmail: 'bad' },
    { ...parent, studentPhone: '1234567890' },
    { ...parent, studentEmail: 'wrong..name@example.org' },
    { ...parent, studentEmail: 'id@student.gsai.app' },
  ])('rejects missing or malformed contacts', (contacts) => {
    expect(enrollSchema.safeParse({ ...form, ...contacts }).success).toBe(
      false
    );
  });
  it('normalizes and deduplicates email destinations', () => {
    expect(
      recipients(
        null,
        ' ',
        'broken',
        student.studentEmail,
        ' SAM@example.org ',
        parent.parentEmail
      )
    ).toEqual(['sam@example.org', parent.parentEmail]);
  });
});

const env = {
  ACADEMY_CONTACT_EMAIL: 'academy@example.org',
  RESEND_API_KEY: 'test-only',
};
const creds = {
  loginId: 'GSAI-27-001',
  password: 'GSAI-STUDENT-2027',
  code: '6842',
};
describe('academy mail', () => {
  beforeEach(() => {
    vi.stubGlobal('Deno', { env: { get: (key) => env[key] } });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ id: 'message-1' }))
    );
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  it('renders escaped, compact, branded HTML and plain text for each stage', async () => {
    const { welcome, freshPin,passwordChanged,submission, stageLetter, accessLetter } =
      await import('../supabase/functions/_shared/letters');
    const { renderLetter } =
      await import('../supabase/functions/_shared/mailer');
    const access = accessLetter({
      role_names: ['Writer'],
      display_name: row.student_name,
      login_id: creds.loginId,
      grants: ['news.read', 'news.update', 'blogs.read', 'blogs.create'],
    });
    for (const letter of [
      submission(row),
      welcome(row, creds),
      stageLetter(row, 'contacted'),
      stageLetter(row, 'rejected'),
      access,
    ]) {
      const { html, text } = renderLetter(letter);
      expect(html).toContain('Ghatak Sports Academy India');
      expect(html).toContain('alt="Ghatak Sports Academy India"');
      expect(html).toContain('@media');expect(text).toContain(letter.hi.subject);
      expect(html).toContain('#97132a');
      expect(html).toContain('&lt;Test&gt;');
      expect(html).not.toContain('<Test>');
      expect(text).toContain(letter.subject);
      expect(text).toContain(letter.action[1]);
      expect(text).not.toMatch(/undefined|null|Not provided|234567890123/);
    }
    for(const letter of [welcome(row,creds),freshPin(creds),passwordChanged(creds.loginId,false),passwordChanged(creds.loginId,true),access]){
      const en=renderLetter({...letter,language:'en-IN'});
      const hi=renderLetter({...letter,language:'hi-IN'});
      expect(en.text).not.toMatch(/[\u0900-\u097f]/);
      expect(hi.text).toContain(letter.hi.subject);
      expect(hi.text).not.toContain(letter.subject);
      expect(hi.html).toContain('lang="hi"');
      expect(hi.html).toContain(letter.action[1]);
    }
    const { text } = renderLetter(welcome(row, creds));
    expect(text).toContain('15 मिनट');
    expect(text).toContain('First-login PIN');
    for (const value of [
      ...Object.values(creds),
      ...Object.values(student),
      ...Object.values(parent),
    ])
      expect(text).toContain(value);
    const cms = renderLetter(access);
    for (const value of [
      'Writer',
      '/cms/login',
      publishingRule,
      ...publishingGuide.flat(),
    ]) {
      expect(cms.html).toContain(value);
      expect(cms.text).toContain(value);
    }
    expect(cms.text).toContain('News: View, Edit');
    expect(cms.text).toContain('Blogs: View, Create & publish');
    expect(cms.text).toContain('समाचार: देखना, संपादन करना');
    expect(cms.text).toContain('ब्लॉग: देखना, बनाना और प्रकाशित करना');
    expect(cms.text.toLowerCase()).not.toContain('delete');
  });
  it.each(['automated', 'onboarding', 'updates'])(
    'uses verified-domain identity and separate BCC for %s',
    async (purpose) => {
      const { deliver } = await import('../supabase/functions/_shared/mailer');
      const result = await deliver(
        purpose,
        [student.studentEmail, null, parent.parentEmail, 'SAM@example.org'],
        { subject: 'Academy', intro: 'Message' },
        'test-key'
      );
      expect(result.ok).toBe(true);
      const [url, req] = fetch.mock.calls[0];
      expect(url).toBe('https://api.resend.com/emails');
      const body = JSON.parse(req.body);
      expect(body.from).toMatch(/@ghataksportsacademy\.com>$/);
      expect(body.to).toEqual(['sam@example.org']);
      expect(body.bcc).toEqual([parent.parentEmail]);
      expect(body.text).toContain('Message');
      expect(body.html).toContain('Message');
      expect(JSON.stringify(console.info.mock.calls)).not.toMatch(
        /example.org|Message|test-only/
      );
    }
  );
  it('retries transient failures with the same payload and idempotency key', async () => {
    const { deliver } = await import('../supabase/functions/_shared/mailer');
    vi.useFakeTimers();
    fetch
      .mockResolvedValueOnce(Response.json({}, { status: 429 }))
      .mockResolvedValueOnce(Response.json({}, { status: 503 }));
    const sending = deliver(
      'onboarding',
      [parent.parentEmail],
      { subject: 'Test', intro: 'hi' },
      'one-key'
    );
    await vi.runAllTimersAsync();
    expect((await sending).ok).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(3);
    for (const [, request] of fetch.mock.calls) {
      expect(request.headers['Idempotency-Key']).toBe('one-key');
      expect(request.body).toBe(fetch.mock.calls[0][1].body);
    }
  });
  it('skips empty addresses and never retries a permanent error', async () => {
    const { deliver } = await import('../supabase/functions/_shared/mailer');
    const letter = { subject: 'Test', intro: 'hi' };
    expect(
      (await deliver('updates', [null, 'invalid'], letter, 'none')).ok
    ).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockResolvedValueOnce(
      Response.json({ message: 'private' }, { status: 422 })
    );
    expect(
      (await deliver('updates', [parent.parentEmail], letter, 'bad')).ok
    ).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(console.info.mock.calls)).not.toContain('private');
  });
  it('claims approval once and logs the provider reference without credentials', async () => {
    const { sendEnrollment, welcome } =
      await import('../supabase/functions/_shared/letters');
    let claimed = false;
    const db = {
      from: () => ({
        insert() {
          this.create = true;
          return this;
        },
        update(value) {
          db.log = value;
          return this;
        },
        select() {
          return this;
        },
        eq() {
          return this;
        },
        single() {
          if (!this.create) return { data: { id: 'claim' } };
          if (claimed) return { error: { code: '23505' } };
          claimed = true;
          return { data: { id: 'claim' } };
        },
        maybeSingle() {
          return { data: { status: 'sent' } };
        },
      }),
    };
    const send = () =>
      sendEnrollment(db, row, 'approved', welcome(row, creds), 'admin');
    await Promise.all([send(), send()]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(db.log).toMatchObject({
      status: 'sent',
      provider_message_id: 'message-1',
    });
    expect(JSON.stringify(db.log)).not.toContain(creds.code);
  });
  it('sends private announcement batches of at most 100 with stable keys', async () => {
    const { deliverAnnouncement } =
      await import('../supabase/functions/_shared/mailer');
    fetch.mockImplementation(async (_, request) =>
      Response.json({
        data: JSON.parse(request.body).map((_, i) => ({ id: 'provider-' + i })),
      })
    );
    const list = Array.from(
      { length: 101 },
      (_, i) => 'user' + i + '@example.org'
    );
    const letter = { subject: 'Academy event', intro: 'Read the notice' };
    expect(
      await deliverAnnouncement([...list, ...list, null, 'bad'], letter)
    ).toEqual({ sent: 101, failed: 0 });
    expect(fetch).toHaveBeenCalledTimes(2);
    const [url, first] = fetch.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails/batch');
    const messages = JSON.parse(first.body);
    expect(messages).toHaveLength(100);
    for (const message of messages) {
      expect(message.to).toHaveLength(1);
      expect(message.bcc).toBeUndefined();
    }
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toHaveLength(1);
    await deliverAnnouncement(list.reverse(), letter);
    expect(fetch.mock.calls[2][1].headers['Idempotency-Key']).toEqual(
      first.headers['Idempotency-Key']
    );
  });
});
