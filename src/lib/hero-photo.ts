// The photograph a page opens with is its Largest Contentful Paint. The browser only finds it in
// the body, after the font preloads in the head, so on a slow connection it waits for the fonts.
// These helpers compute the photograph's sources once: the page renders them and also passes
// the AVIF ones to BaseLayout, which preloads them ahead of the fonts. Computing both from the
// same call keeps the preloaded addresses identical to the ones the page asks for, so nothing is
// downloaded twice (a browser test checks this).
import { getImage } from 'astro:assets';

type Source = Parameters<typeof getImage>[0]['src'];
type Cover = Source & { width: number; height: number };

/** One `<source>` of a photograph: its media query, type and candidate files. */
export interface PhotoSource {
  media?: string;
  type: `image/${string}`;
  srcset: string;
  sizes: string;
}

/** What BaseLayout needs to preload a photograph's sources for one media query. */
export type ImagePreload = Omit<PhotoSource, 'type'>;

const formats = ['avif', 'webp'] as const;

/** Only the AVIF sources, as preloads. Browsers without AVIF skip them and load the image as usual. */
export function preloadsFor(sources: readonly PhotoSource[]): ImagePreload[] {
  return sources
    .filter((source) => source.type === 'image/avif')
    .map(({ media, srcset, sizes }) => ({ media, srcset, sizes }));
}

/** The project page cover: full width, at its own proportions. */
export const COVER_WIDTHS = [640, 960, 1280, 1920, 2400];
export const COVER_SIZES = '100vw';

/**
 * The cover's AVIF candidates exactly as `<Picture>` writes them in Photo.astro for the same
 * widths, for the project page's preload.
 */
export async function coverPreload(cover: Source): Promise<ImagePreload> {
  const image = await getImage({ src: cover, widths: COVER_WIDTHS, format: 'avif' });
  return { srcset: image.srcSet.attribute, sizes: COVER_SIZES };
}

/**
 * How a home slideshow slide is laid out, by the number of photographs on it: the crop each
 * photograph gets (width over height; `null` keeps the photograph as it is) and how wide it shows.
 * One fills the screen; two stand side by side, each nearly square; four make a two-by-two grid of
 * wide frames. On a phone only the first photograph of a slide shows, across the whole width. A
 * single photograph is cropped by the frame, so on narrow screens, where the frame is 4:3 and then
 * square, a 3:2 photograph is drawn wider than the screen and `sizes` allows for it. On phones it
 * asks for a little less than the full 150vw: sharp screens still get the largest file, and others
 * one light enough for the page's speed budget.
 */
export const PANEL_LAYOUTS = {
  1: { aspect: null, sizes: '(max-width: 520px) 130vw, (max-width: 800px) 113vw, 100vw' },
  2: { aspect: 1, sizes: '(max-width: 800px) 100vw, 50vw' },
  4: { aspect: 2, sizes: '(max-width: 800px) 100vw, 50vw' },
} as const;

export type PanelCount = keyof typeof PANEL_LAYOUTS;

const PANEL_WIDTHS = [480, 720, 960, 1200, 1440, 1920, 2400];

function panelCrop(photo: Cover, count: PanelCount) {
  const aspect = PANEL_LAYOUTS[count].aspect;
  if (aspect === null) return {};
  return {
    width: Math.round(Math.min(photo.width, photo.height * aspect)),
    height: Math.round(Math.min(photo.height, photo.width / aspect)),
    fit: 'cover' as const,
    position: 'center',
  };
}

/** A slideshow photograph's `<source>` list, AVIF before WebP. */
export async function heroPanelSources(photo: Cover, count: PanelCount): Promise<PhotoSource[]> {
  return Promise.all(
    formats.map(async (format) => {
      const image = await getImage({
        src: photo,
        widths: PANEL_WIDTHS,
        format,
        ...panelCrop(photo, count),
      });
      return {
        type: `image/${format}` as const,
        srcset: image.srcSet.attribute,
        sizes: PANEL_LAYOUTS[count].sizes,
      };
    }),
  );
}

/** A slideshow photograph's fallback `<img>`: the same crop as JPEG. */
export function heroPanelFallback(photo: Cover, count: PanelCount) {
  return getImage({ src: photo, widths: PANEL_WIDTHS, format: 'jpg', ...panelCrop(photo, count) });
}
