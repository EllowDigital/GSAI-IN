import { supabase } from './client';

export function suggestLoginId() {
  const digits = crypto.getRandomValues(new Uint32Array(1))[0];
  return 'GSAI-' + digits.toString(36).padStart(7, '0').toUpperCase();
}

export async function createStudentAccount(
  studentId: string,
  login: string,
  password = ''
) {
  const loginId = login.trim();
  const temporary = password.trim();
  if (
    !studentId ||
    !/^[a-z0-9][a-z0-9._-]{2,29}$/i.test(loginId) ||
    loginId.includes('..') ||
    loginId.endsWith('.')
  )
    throw new Error(
      'Use a login ID with 3 to 30 letters, numbers, dots, hyphens or underscores.'
    );
  if (
    temporary &&
    (temporary.length < 12 || new TextEncoder().encode(temporary).length > 72)
  )
    throw new Error(
      'Use at least 12 characters and at most 72 bytes, or leave the password blank.'
    );
  const { data, error } = await supabase.functions.invoke(
    'create-student-account',
    {
      body: {
        student_id: studentId,
        login_id: loginId,
        temporary_password: temporary || undefined,
      },
      timeout: 30000,
    }
  );
  if (error) {
    if (error.context?.status === 409)
      throw new Error(
        'This login ID or student is already linked. Check portal accounts before trying again.'
      );
    throw error;
  }
  if (
    !data?.success ||
    typeof data.default_password !== 'string' ||
    !data.default_password ||
    typeof data.login_id !== 'string'
  )
    throw new Error(
      'Could not confirm login details. Check portal accounts before trying again.'
    );
  return {
    loginId: data.login_id as string,
    password: data.default_password as string,
  };
}
