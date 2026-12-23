// Photographs that open the home page slideshow, ahead of the projects' covers: recent homes whose
// project pages are not written yet. Each is one slide, in this order. When a home gets its own
// project file, move its photographs there and drop them from this list.
//
// The first one opens the page: a sharp photograph, at least 1200px wide, whose subject sits in the
// middle, since phones crop the sides.
//
// Masters live in src/assets/home-slideshow/, at most 2400px on the long edge and without
// location or camera data, like every other photograph on the site.
import houseAKitchen from '../../assets/home-slideshow/house-a-kitchen.jpg';
import houseADriveway from '../../assets/home-slideshow/house-a-driveway.jpg';
import houseAFrontDoor from '../../assets/home-slideshow/house-a-front-door.jpg';
import houseAPatio from '../../assets/home-slideshow/house-a-patio.jpg';
import houseBPool from '../../assets/home-slideshow/house-b-pool.jpg';
import houseBRiverAtDusk from '../../assets/home-slideshow/house-b-river-at-dusk.jpg';
import houseCFromTheBeach from '../../assets/home-slideshow/house-c-from-the-beach.jpg';
import houseCFront from '../../assets/home-slideshow/house-c-front.jpg';
import houseDBackAndPool from '../../assets/home-slideshow/house-d-back-and-pool.jpg';
import houseDPoolAndDock from '../../assets/home-slideshow/house-d-pool-and-dock.jpg';
import type { HeroSlide } from '../../lib/home';

const photos = [
  {
    id: 'house-a-front-door',
    src: houseAFrontDoor,
    alt: 'Blue double front doors at the end of a garden path, framed by palms',
  },
  {
    id: 'house-b-river-at-dusk',
    src: houseBRiverAtDusk,
    alt: 'A white waterfront home lit up at dusk, seen from the end of its dock',
  },
  {
    id: 'house-c-from-the-beach',
    src: houseCFromTheBeach,
    alt: 'A modern white home with wide glass walls, seen from the beach below its dune',
  },
  {
    id: 'house-d-pool-and-dock',
    src: houseDPoolAndDock,
    alt: 'A pool and spa beside the water, with a dock and a boat lift beyond',
  },
  {
    id: 'house-a-patio',
    src: houseAPatio,
    alt: 'A covered patio with a dark wood ceiling, opening onto the lawn and the pool',
  },
  {
    id: 'house-b-pool',
    src: houseBPool,
    alt: 'A long pool in front of a white home with lit covered terraces',
  },
  {
    id: 'house-a-driveway',
    src: houseADriveway,
    alt: 'A white two-story home with twin garage doors at the end of a long, palm-lined driveway',
  },
  {
    id: 'house-c-front',
    src: houseCFront,
    alt: 'The front of a modern white home with wood garage doors and a curved driveway',
  },
  {
    id: 'house-d-back-and-pool',
    src: houseDBackAndPool,
    alt: 'The back of a white two-story home with a covered terrace above a pool and spa',
  },
  {
    id: 'house-a-kitchen',
    src: houseAKitchen,
    alt: 'A white kitchen with a wood island and a herringbone floor, by blue double front doors',
  },
];

export const slideshowPhotos: HeroSlide[] = photos.map(({ id, src, alt }) => ({
  id,
  photos: [{ src, alt }],
}));
