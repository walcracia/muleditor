import { useCallback, useEffect, useState } from "react";

export const MIN_ZOOM = 50;
export const MAX_ZOOM = 200;
export const ZOOM_STEP = 10;
export const ZOOM_STORAGE_KEY = "muleditor.zoom.v1";
const DEFAULT_ZOOM = 100;

function loadZoom(): number {
  try {
    const saved = Number(localStorage.getItem(ZOOM_STORAGE_KEY));
    if (Number.isInteger(saved) && saved >= MIN_ZOOM && saved <= MAX_ZOOM && saved % ZOOM_STEP === 0) return saved;
  } catch { /* Zoom remains usable when browser storage is unavailable. */ }
  return DEFAULT_ZOOM;
}

export function handleDocumentZoomWheel(event: WheelEvent, onZoomStep: (direction: -1 | 1) => void): void {
  if (!event.ctrlKey || !Number.isFinite(event.deltaY) || event.deltaY === 0) return;
  event.preventDefault();
  event.stopPropagation();
  onZoomStep(event.deltaY < 0 ? 1 : -1);
}

export function useDocumentZoom() {
  const [zoom, setZoom] = useState(loadZoom);
  const changeZoom = useCallback((direction: -1 | 1) => {
    setZoom((current) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current + direction * ZOOM_STEP)));
  }, []);
  const resetZoom = useCallback(() => setZoom(DEFAULT_ZOOM), []);

  useEffect(() => {
    try { localStorage.setItem(ZOOM_STORAGE_KEY, String(zoom)); }
    catch { /* A denied preference write must not block editing or zooming. */ }
  }, [zoom]);

  useEffect(() => {
    const onWheel = (event: WheelEvent) => handleDocumentZoomWheel(event, changeZoom);
    window.addEventListener("wheel", onWheel, { capture: true, passive: false });
    return () => window.removeEventListener("wheel", onWheel, true);
  }, [changeZoom]);

  function selectZoom(value: number) {
    if (Number.isInteger(value) && value >= MIN_ZOOM && value <= MAX_ZOOM && value % ZOOM_STEP === 0) setZoom(value);
  }

  return { zoom, changeZoom, resetZoom, selectZoom };
}
