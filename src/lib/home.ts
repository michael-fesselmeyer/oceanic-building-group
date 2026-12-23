// Shapes and helpers for the home page sections.

import type { ImageMetadata } from 'astro';

/**
 * How many projects the home page slideshow shows at most, after the photographs that open it
 * (src/components/home/slideshow-photos.ts).
 */
export const HERO_SLIDE_LIMIT = 4;

/** How many photographs of a project each slide shows: 1, 2 or 4 (see PANEL_LAYOUTS). */
export const HERO_PANELS = 1;

/**
 * The projects whose covers make the home page slideshow: featured projects first, then the
 * rest in their usual order, never a draft, at most HERO_SLIDE_LIMIT.
 */
export function heroSlides<T extends { data: { featured?: boolean; draft?: boolean } }>(
  projects: readonly T[],
  limit = HERO_SLIDE_LIMIT,
): T[] {
  const published = projects.filter((project) => project.data.draft !== true);
  const featured = published.filter((project) => project.data.featured);
  const others = published.filter((project) => !project.data.featured);
  return [...featured, ...others].slice(0, limit);
}

/** One slide of the home page slideshow: its photographs, the first shown first. */
export interface HeroSlide {
  id: string;
  photos: { src: ImageMetadata; alt: string }[];
}

/** A project as a slide: its cover, then its gallery. */
export function projectSlide(project: {
  id: string;
  data: { cover: ImageMetadata; coverAlt: string; gallery?: { src: ImageMetadata; alt: string }[] };
}): HeroSlide {
  return {
    id: project.id,
    photos: [
      { src: project.data.cover, alt: project.data.coverAlt },
      ...(project.data.gallery ?? []),
    ],
  };
}

/** A service line as the home page lists it. */
export interface HomeService {
  title: string;
  summary: string;
  href: string;
  /** A photograph of the company's own work. Left out, the service is text alone. */
  photo?: HomePhoto;
}

export interface HomePhoto {
  src: ImageMetadata;
  alt: string;
}

/**
 * The project category whose photograph stands for a service on the home page. Investor
 * partnerships build homes to sell, so they borrow a custom home's.
 */
const PHOTO_CATEGORY: Readonly<Record<string, string>> = {
  'custom-homes': 'custom-home',
  renovations: 'renovation',
  commercial: 'commercial',
  investors: 'custom-home',
};

/**
 * A cover for each service, in the services' order: the first published project of its category
 * that no earlier service has used. A service with no such project gets none, so commercial work
 * is never shown with a photograph of a house.
 */
export function servicePhotos(
  serviceIds: readonly string[],
  projects: readonly {
    id: string;
    data: { category: string; draft?: boolean; cover: ImageMetadata; coverAlt: string };
  }[],
): (HomePhoto | undefined)[] {
  const used = new Set<string>();
  return serviceIds.map((serviceId) => {
    const project = projects.find(
      ({ id, data }) =>
        data.draft !== true && data.category === PHOTO_CATEGORY[serviceId] && !used.has(id),
    );
    if (!project) return undefined;
    used.add(project.id);
    return { src: project.data.cover, alt: project.data.coverAlt };
  });
}

/** A client testimonial, already reduced to plain text. */
export interface HomeQuote {
  quote: string;
  attribution: string;
  /** Optional context after the attribution, for example the project name. */
  source?: string;
}

/** Two-digit numbers from position, as on Our Process: "01", "02"... */
export function listNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}
