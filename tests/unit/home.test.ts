import { describe, expect, it } from 'vitest';
import {
  HERO_SLIDE_LIMIT,
  heroSlides,
  listNumber,
  projectSlide,
  servicePhotos,
} from '../../src/lib/home';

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

describe('servicePhotos', () => {
  const built = (id: string, category: string, draft = false) => ({
    id,
    data: {
      category,
      draft,
      cover: { src: id, width: 1200, height: 800, format: 'jpg' as const },
      coverAlt: `The front of ${id}`,
    },
  });
  const services = ['custom-homes', 'renovations', 'commercial', 'investors'];
  const names = (projects: ReturnType<typeof built>[]) =>
    servicePhotos(services, projects).map((photo) => photo?.src.src);

  it('gives each service the first project of its kind, and never the same one twice', () => {
    const projects = [
      built('river', 'custom-home'),
      built('beach', 'custom-home'),
      built('cottage', 'renovation'),
      built('office', 'commercial'),
    ];
    expect(names(projects)).toEqual(['river', 'cottage', 'office', 'beach']);
    expect(servicePhotos(services, projects)[0]?.alt).toBe('The front of river');
  });

  it('leaves a service without a photograph rather than borrow another kind', () => {
    const projects = [built('river', 'custom-home'), built('barn', 'commercial', true)];
    expect(names(projects)).toEqual(['river', undefined, undefined, undefined]);
  });

  it('gives an unknown service none', () => {
    expect(servicePhotos(['painting'], [built('river', 'custom-home')])).toEqual([undefined]);
  });
});

describe('projectSlide', () => {
  const photo = (name: string) => ({ src: name, width: 1200, height: 800, format: 'jpg' as const });

  it('shows the cover first, then the gallery', () => {
    const slide = projectSlide({
      id: 'river-house',
      data: {
        cover: photo('cover'),
        coverAlt: 'The river house from the dock',
        gallery: [{ src: photo('pool'), alt: 'The pool at dusk' }],
      },
    });
    expect(slide.id).toBe('river-house');
    expect(slide.photos.map((p) => [p.src.src, p.alt])).toEqual([
      ['cover', 'The river house from the dock'],
      ['pool', 'The pool at dusk'],
    ]);
  });

  it('is just the cover when there is no gallery', () => {
    const slide = projectSlide({ id: 'x', data: { cover: photo('c'), coverAlt: 'A cover photo' } });
    expect(slide.photos).toHaveLength(1);
  });
});

describe('listNumber', () => {
  it('numbers from one with two digits, as Our Process does', () => {
    expect([0, 6, 9, 11].map(listNumber)).toEqual(['01', '07', '10', '12']);
  });
});
