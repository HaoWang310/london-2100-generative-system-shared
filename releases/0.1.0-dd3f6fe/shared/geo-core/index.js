export * from './epsg27700.js?v=dd3f6fe';
export * from './geometry.js?v=dd3f6fe';

import { toBNG } from './epsg27700.js?v=dd3f6fe';

// Charing Cross, the traditional centre of London, as the study-area centre.
export const LONDON_CENTRE_WGS84 = [-0.1278, 51.5074];
export const LONDON_CENTRE_BNG = toBNG(LONDON_CENTRE_WGS84);
export const STUDY_RADIUS_M = 70000; // matches google-map-live's 70 km study circle
