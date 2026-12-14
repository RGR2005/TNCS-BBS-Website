export type ZoomView = { zoom: number; x: number; y: number };

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 10;
export const FITTED: ZoomView = { zoom: 1, x: 0, y: 0 };

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/**
 * Zoom around a point given in stage coordinates measured from the stage
 * centre, so whatever sits under the cursor stays under the cursor: the point
 * (cx, cy) maps to the same screen position before and after the change.
 */
export function zoomAbout(view: ZoomView, zoom: number, cx: number, cy: number): ZoomView {
  const ratio = zoom / view.zoom;
  return { zoom, x: cx - (cx - view.x) * ratio, y: cy - (cy - view.y) * ratio };
}
