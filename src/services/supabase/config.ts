// Shared by the Vite build and browser. Never include credentials in diagnostics.
export function readPublicConfig(env: Record<string, string | undefined>) {
  const url = env.VITE_SUPABASE_URL?.trim() || '';
  const key =
    env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    env.VITE_SUPABASE_ANON_KEY?.trim() ||
    '';
  const errors: string[] = [];
  let projectId = env.VITE_SUPABASE_PROJECT_ID?.trim();
  try {
    const parsed = new URL(url);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    if (
      (parsed.protocol !== 'https:' &&
        !(local && parsed.protocol === 'http:')) ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash ||
      /^(?:your-project|example)\./.test(parsed.hostname)
    )
      throw Error();
    if (parsed.hostname.endsWith('.supabase.co')) {
      const ref = parsed.hostname.split('.')[0];
      if (projectId && projectId !== ref)
        errors.push('Supabase project ID does not match the URL.');
      projectId = ref;
    }
  } catch {
    errors.push('Set a valid VITE_SUPABASE_URL.');
  }
  if (!key || /^(your[-_]|example)/i.test(key))
    errors.push('Set a Supabase publishable or anonymous key.');
  for (const value of [
    env.VITE_SUPABASE_PUBLISHABLE_KEY,
    env.VITE_SUPABASE_ANON_KEY,
  ]) {
    const token = value?.trim();
    if (!token) continue;
    if (token.startsWith('sb_publishable_') && token.length > 15) continue;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) throw Error();
      const claims = JSON.parse(
        atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))
      );
      if (
        claims.role !== 'anon' ||
        (claims.ref && projectId && claims.ref !== projectId)
      )
        throw Error();
    } catch {
      errors.push(
        'Use a publishable key or an anonymous JWT for the configured project.'
      );
    }
  }
  return { url, key, projectId, errors };
}
