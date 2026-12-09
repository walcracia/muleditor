export interface PanelVisibility {
  workspace: boolean;
  problems: boolean;
  outline: boolean;
}

export const PANEL_VISIBILITY_STORAGE_KEY = "muleditor.panelVisibility.v1";

export function loadPanelVisibility(): PanelVisibility {
  const panels: PanelVisibility = { workspace: true, problems: true, outline: true };
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(PANEL_VISIBILITY_STORAGE_KEY) ?? "null");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      for (const key of Object.keys(panels) as Array<keyof PanelVisibility>) {
        const value = Reflect.get(saved, key);
        if (typeof value === "boolean") panels[key] = value;
      }
    }
  } catch { /* Missing or unavailable storage keeps the default layout. */ }
  return panels;
}

export function savePanelVisibility(panels: PanelVisibility): void {
  try { localStorage.setItem(PANEL_VISIBILITY_STORAGE_KEY, JSON.stringify(panels)); }
  catch { /* A denied preference write must not block panel controls. */ }
}
