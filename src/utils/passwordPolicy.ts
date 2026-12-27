export const MIN_PASSWORD_LENGTH = 8;

export function validateStrongPassword(password: string): string | null {
  if (/^GSAI-STUDENT-\d{4}/i.test(password))
    return 'Choose your own password without the temporary password prefix.';
  if (new TextEncoder().encode(password).length > 72)
    return 'Choose a shorter password (maximum 72 bytes).';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }

  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }

  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number.';
  }

  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return 'Password must include at least one special character.';
  }

  return null;
}
