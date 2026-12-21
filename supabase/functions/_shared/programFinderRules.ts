export interface FinderProgram { slug: string; title: string; ageGroup: string; level: string }
export type Experience = 'beginner' | 'some' | 'experienced';

export function eligiblePrograms<T extends FinderProgram>(catalog: T[], age: number, experience: Experience): T[] {
  return catalog.filter(p => {
    const minimumAge = Number(p.ageGroup.match(/\d+/)?.[0]);
    if (!Number.isFinite(minimumAge) || minimumAge <= 0 || age < minimumAge) return false;
    if (experience === 'beginner' && /^(Intermediate|Advanced)/i.test(p.level)) return false;
    if (experience === 'some' && /^Advanced/i.test(p.level)) return false;
    return true;
  });
}

export function cosineSimilarity(a: number[], b: number[]) {
  if (!a.length || a.length !== b.length) throw new Error('Invalid embeddings');
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; aa += a[i] ** 2; bb += b[i] ** 2; }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}

export function validateSelections(slugs: string[], eligible: FinderProgram[]) {
  return slugs.length > 0 && slugs.length <= 3 && new Set(slugs).size === slugs.length && slugs.every(s => eligible.some(p => p.slug === s));
}
