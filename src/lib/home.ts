// Shapes and helpers for the home page sections.

/** How many projects the home page slideshow shows at most. */
export const HERO_SLIDE_LIMIT = 6;

/** How many photographs of a project each slide shows: 1, 2 or 4 (see PANEL_LAYOUTS). */
export const HERO_PANELS = 2;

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

/** A service line as the home page lists it. */
export interface HomeService {
  title: string;
  summary: string;
  href: string;
}

/** A stage of the build as the home page's short version of the process shows it. */
export interface HomeStep {
  title: string;
  /** Typical length, shown only when the stage's file supplies one. */
  duration?: string;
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
