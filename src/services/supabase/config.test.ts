import { it, expect } from 'vitest';
import { readPublicConfig } from './config';
const key = (role: string, ref = 'testproject') =>
  'header.' + btoa(JSON.stringify({ role, ref })) + '.signature';
const env = {
  VITE_SUPABASE_URL: 'https://testproject.supabase.co',
  VITE_SUPABASE_ANON_KEY: key('anon'),
};
it('accepts matching anonymous project and public key formats', () => {
  expect(readPublicConfig(env).errors).toEqual([]);
  expect(
    readPublicConfig({
      ...env,
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_testvalue',
    }).errors
  ).toEqual([]);
});
it('rejects mismatched and privileged credentials without logging their contents', () => {
  for (const token of [
    key('service_role'),
    key('anon', 'other'),
    'sb_secret_testvalue',
  ]) {
    const result = readPublicConfig({
      ...env,
      VITE_SUPABASE_ANON_KEY: token,
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_testvalue',
    });
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.join(' ')).not.toContain(token);
  }
});
it('allows loopback development but rejects insecure remote URLs or mismatched IDs', () => {
  expect(
    readPublicConfig({ ...env, VITE_SUPABASE_URL: 'http://127.0.0.1:54321' })
      .errors
  ).toEqual([]);
  expect(
    readPublicConfig({ ...env, VITE_SUPABASE_URL: 'http://example.org' }).errors
      .length
  ).toBeGreaterThan(0);
  expect(
    readPublicConfig({ ...env, VITE_SUPABASE_PROJECT_ID: 'another' }).errors
      .length
  ).toBeGreaterThan(0);
});
