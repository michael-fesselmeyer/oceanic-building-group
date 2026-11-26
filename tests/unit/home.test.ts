import { describe, expect, it } from 'vitest';
import { HERO_SLIDE_LIMIT, heroSlides, listNumber } from '../../src/lib/home';

const project = (id: string, featured = false, draft = false) => ({
  id,
  data: { featured, draft },
});
const ids = (list: { id: string }[]) => list.map((item) => item.id);

describe('heroSlides', () => {
  it('shows nothing when nothing is published', () => {
    expect(heroSlides([])).toEqual([]);
    expect(heroSlides([project('draft', true, true)])).toEqual([]);
  });

  it('puts featured projects first and keeps the order within each group', () => {
    const list = [project('a'), project('b', true), project('c'), project('d', true)];
    expect(ids(heroSlides(list))).toEqual(['b', 'd', 'a', 'c']);
  });

  it('leaves drafts out and stops at the limit', () => {
    const list = Array.from({ length: HERO_SLIDE_LIMIT + 3 }, (_, i) => project(`p${i}`));
    list.splice(1, 0, project('hidden', true, true));
    const slides = heroSlides(list);
    expect(slides).toHaveLength(HERO_SLIDE_LIMIT);
    expect(ids(slides)).not.toContain('hidden');
  });
});

describe('listNumber', () => {
  it('numbers from one with two digits, as Our Process does', () => {
    expect([0, 6, 9, 11].map(listNumber)).toEqual(['01', '07', '10', '12']);
  });
});
