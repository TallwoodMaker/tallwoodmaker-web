/**
 * Long-form YouTube videos shown on /videos and /build-at-home. Titles are
 * the YouTube titles, so they stay in English.
 */
export const LONG_FORM_VIDEOS = [
  {
    id: "h_7bRppzupc",
    title: "Inside My €650,000 Dream Woodshop (900m² Full Tour 2025)",
    tag: "Workshop Tour",
    duration: "14:23",
  },
  {
    id: "Lr1ormzIZEo",
    title: "Sunday Reset, CNC Fix & Projects | Day in the Workshop Ep.7",
    tag: "Day in the Workshop",
    duration: "4:00",
  },
  {
    id: "xUvPfp6E0zw",
    title: "23 Minutes from the Life of a Woodworking CNC Operator",
    tag: "Day in the Workshop",
    duration: "23:49",
  },
];

export type LongFormVideo = (typeof LONG_FORM_VIDEOS)[number];
