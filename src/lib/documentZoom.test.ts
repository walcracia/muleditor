// @vitest-environment jsdom
import { act, createElement, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MAX_ZOOM, MIN_ZOOM, useDocumentZoom, ZOOM_STORAGE_KEY } from "./documentZoom";

let root: Root | undefined;
let host: HTMLDivElement | undefined;
let zoomState: ReturnType<typeof useDocumentZoom>;

function Probe() { zoomState = useDocumentZoom(); return null; }
function mount() {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root!.render(createElement(StrictMode, null, createElement(Probe))));
}
function unmount() {
  act(() => root?.unmount());
  root = undefined;
  host?.remove();
  host = undefined;
}
function wheel(deltaY: number, ctrlKey = true) {
  const event = new WheelEvent("wheel", { deltaY, ctrlKey, bubbles: true, cancelable: true });
  act(() => document.body.dispatchEvent(event));
  return event;
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});
afterEach(() => { unmount(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it("persists a shared preference, restores it on a new mount and resets to 100%", () => {
  mount();
  expect(zoomState.zoom).toBe(100);
  act(() => zoomState.changeZoom(1));
  expect(zoomState.zoom).toBe(110);
  expect(localStorage.getItem(ZOOM_STORAGE_KEY)).toBe("110");
  unmount();
  mount();
  expect(zoomState.zoom).toBe(110);
  act(() => zoomState.resetZoom());
  expect(zoomState.zoom).toBe(100);
  expect(localStorage.getItem(ZOOM_STORAGE_KEY)).toBe("100");
  expect(document.body.style.zoom).toBe("");
  expect(document.documentElement.style.zoom).toBe("");
});

it("uses 100% for malformed, out of range or unsupported stored percentages", () => {
  for (const stored of ["", "null", "not a number", "Infinity", "40", "210", "125"]) {
    localStorage.setItem(ZOOM_STORAGE_KEY, stored);
    mount();
    expect(zoomState.zoom).toBe(100);
    unmount();
  }
  localStorage.setItem(ZOOM_STORAGE_KEY, "150");
  mount();
  expect(zoomState.zoom).toBe(150);
});

it("continues zooming when preference reads and writes are denied", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("denied"); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
  mount();
  expect(zoomState.zoom).toBe(100);
  act(() => zoomState.changeZoom(-1));
  expect(zoomState.zoom).toBe(90);
  unmount();
  vi.stubGlobal("localStorage", undefined);
  mount();
  expect(zoomState.zoom).toBe(100);
  act(() => zoomState.changeZoom(1));
  expect(zoomState.zoom).toBe(110);
});

it("handles Ctrl wheel once in capture, keeps ordinary scrolling and removes its listener", () => {
  const downstream = vi.fn();
  document.body.addEventListener("wheel", downstream);
  try {
    mount();
    expect(wheel(-100).defaultPrevented).toBe(true);
    expect(zoomState.zoom).toBe(110);
    expect(downstream).not.toHaveBeenCalled();
    expect(wheel(1).defaultPrevented).toBe(true);
    expect(zoomState.zoom).toBe(100);
    expect(wheel(-100, false).defaultPrevented).toBe(false);
    expect(wheel(0).defaultPrevented).toBe(false);
    expect(zoomState.zoom).toBe(100);
    expect(downstream).toHaveBeenCalledTimes(2);
    unmount();
    expect(wheel(-100).defaultPrevented).toBe(false);
    expect(downstream).toHaveBeenCalledTimes(3);
  } finally { document.body.removeEventListener("wheel", downstream); }
});

it("clamps repeated wheel gestures and still blocks native zoom at either limit", () => {
  mount();
  for (let i = 0; i < 30; i++) wheel(-100);
  expect(zoomState.zoom).toBe(MAX_ZOOM);
  expect(wheel(-100).defaultPrevented).toBe(true);
  for (let i = 0; i < 30; i++) wheel(100);
  expect(zoomState.zoom).toBe(MIN_ZOOM);
  expect(wheel(100).defaultPrevented).toBe(true);
});
