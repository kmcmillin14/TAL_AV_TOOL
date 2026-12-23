/** The page is drawn at --root-zoom (globals.css); divide a measured screen position by this before using it as a style. */
export const rootZoom = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--root-zoom')) || 1
