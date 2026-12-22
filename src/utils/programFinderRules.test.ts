import { describe, it, expect } from 'vitest';
import { programs } from '@/constants/programsData';
import { programCatalog } from '../../supabase/functions/_shared/programCatalog';
import {
  eligiblePrograms,
  validateSelections,
  cosineSimilarity,
} from '../../supabase/functions/_shared/programFinderRules';

describe('Program finder safety and catalog', () => {
  it('uses the same published details as the Programs pages', () => {
    expect(programCatalog).toEqual(
      programs.map(
        ({
          slug,
          title,
          desc,
          fullDescription,
          benefits,
          level,
          ageGroup,
        }) => ({
          slug,
          title,
          desc,
          fullDescription,
          benefits,
          level,
          ageGroup,
        })
      )
    );
  });
  it('never recommends a program below its listed minimum age', () => {
    expect(
      eligiblePrograms(programCatalog, 4, 'beginner').map((p) => p.slug)
    ).toEqual(['taekwondo']);
    expect(
      eligiblePrograms(programCatalog, 7, 'experienced').map((p) => p.slug)
    ).not.toContain('boxing');
  });
  it('avoids advanced and intermediate-only programs for new students', () => {
    const list = eligiblePrograms(programCatalog, 25, 'beginner').map(
      (p) => p.slug
    );
    expect(list).not.toContain('mma');
    expect(list).not.toContain('grappling');
    expect(list).toContain('boxing');
  });
  it('allows advanced programs for experienced students of the listed age', () => {
    expect(
      eligiblePrograms(programCatalog, 16, 'experienced').map((p) => p.slug)
    ).toContain('mma');
    expect(
      eligiblePrograms(programCatalog, 15, 'experienced').map((p) => p.slug)
    ).not.toContain('mma');
  });
  it('rejects invented, ineligible, duplicate or empty model recommendations', () => {
    const eligible = eligiblePrograms(programCatalog, 8, 'beginner');
    expect(validateSelections(['karate'], eligible)).toBe(true);
    for (const slugs of [['mma'], ['invented'], ['karate', 'karate'], []])
      expect(validateSelections(slugs, eligible)).toBe(false);
  });
  it('compares semantic vectors without keyword ranking', () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBe(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
    expect(() => cosineSimilarity([1], [1, 2])).toThrow();
  });
});
