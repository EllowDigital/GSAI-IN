import { expect, it } from 'vitest';
import { AGE_OPTIONS, enrollSchema } from './enrollment';

it('lets a four-year-old apply, since Taekwondo starts at 4', () => {
  expect(AGE_OPTIONS[0]).toBe(4);
  expect(AGE_OPTIONS.at(-1)).toBe(45);
  expect(
    enrollSchema.safeParse({
      studentName: 'Test Student',
      parentName: 'Test Parent',
      age: String(AGE_OPTIONS[0]),
      gender: 'Female',
      program: 'Taekwondo',
      aadharNumber: '123456789012',
      parentPhone: '9876543210',
      parentEmail: 'parent@example.com',
    }).success
  ).toBe(true);
});
