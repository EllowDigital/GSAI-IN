import { z } from 'zod';
import {
  mobilePattern,
  isContactEmail,
} from '../../supabase/functions/_shared/academyRules';

const phone = z
  .string()
  .trim()
  .refine(
    (v) => !v || mobilePattern.test(v),
    'Enter a 10-digit Indian mobile number starting with 6–9.'
  )
  .optional();
const email = z
  .string()
  .trim()
  .refine((v) => !v || isContactEmail(v), 'Enter a valid email address.')
  .optional();

const contacts = z.object({
  parentPhone: phone,
  studentPhone: phone,
  parentEmail: email,
  studentEmail: email,
});
/** Ages offered on the admission form. Taekwondo, the youngest class, starts at 4. */
export const AGE_OPTIONS = Array.from({ length: 42 }, (_, i) => i + 4);
export function hasContacts(d: z.infer<typeof contacts>) {
  return !!(
    (d.parentPhone || d.studentPhone) &&
    (d.parentEmail || d.studentEmail) &&
    contacts.safeParse(d).success
  );
}
export const enrollSchema = contacts
  .extend({
    studentName: z.string().trim().min(2, 'Enter the student’s name.').max(120),
    parentName: z.string().trim().min(2, 'Enter the parent’s name.').max(120),
    age: z
      .string()
      .regex(/^(?:[1-9]\d?|100)$/, 'Enter an age between 1 and 100.'),
    gender: z.string().trim().min(1, 'Select a gender.'),
    program: z.string().trim().min(1, 'Select a program.'),
    aadharNumber: z.string().regex(/^\d{12}$/, 'Enter 12 digits.'),
    message: z.string().trim().max(500).optional(),
  })
  .superRefine((v, ctx) => {
    if (!v.parentPhone && !v.studentPhone)
      ctx.addIssue({
        code: 'custom',
        path: ['parentPhone'],
        message: 'Enter a parent or student mobile number.',
      });
    if (!v.parentEmail && !v.studentEmail)
      ctx.addIssue({
        code: 'custom',
        path: ['parentEmail'],
        message: 'Enter a parent or student email address.',
      });
  });
export type EnrollFormData = z.infer<typeof enrollSchema>;
export function enrollmentRow(d: EnrollFormData, id: string) {
  return {
    id,
    student_name: d.studentName,
    age: Number(d.age),
    gender: d.gender,
    student_email: d.studentEmail || null,
    student_phone: d.studentPhone || null,
    parent_name: d.parentName,
    parent_email: d.parentEmail || null,
    parent_phone: d.parentPhone || null,
    program: d.program,
    aadhar_number: d.aadharNumber,
    message: d.message || null,
  };
}
