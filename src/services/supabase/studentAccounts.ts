import { supabase } from './client';
export type CreatedLogin = {
  loginId: string;
  password: string;
  code: string;
  delivery: 'accepted' | 'failed' | 'missing' | 'processing';
};
export async function createStudentAccount(
  input:
    | { student_id: string }
    | { enrollment_id: string; join_date: string; aadhaar: string }
): Promise<CreatedLogin> {
  const { data, error } = await supabase.functions.invoke(
    'create-student-account',
    { body: input, timeout: 45000 }
  );
  if (error) {
    const details =
      error.context instanceof Response
        ? await error.context.json().catch(() => null)
        : null;
    throw new Error(
      details?.error ||
        'Could not confirm account creation. Refresh the roster before trying again.'
    );
  }
  if (
    !data?.success ||
    !data.login_id ||
    !data.default_password ||
    !data.activation_code
  )
    throw new Error(
      'Could not confirm login details. Check portal accounts before trying again.'
    );
  return {
    loginId: data.login_id,
    password: data.default_password,
    code: data.activation_code,
    delivery: data.delivery,
  };
}
