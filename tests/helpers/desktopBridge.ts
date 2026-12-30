import type { Page } from "@playwright/test";
import { win32 } from "node:path";

interface OpenedFile {
  path: string;
  name: string;
  content: string;
}

interface DesktopFixtures {
  files: Record<string, string>;
  startupFiles?: OpenedFile[];
  deferStartup?: boolean;
  deferLocalReferences?: boolean;
  deferWrites?: boolean;
  dialogPaths?: string[];
  savePaths?: string[];
}

interface DesktopOpenRequest {
  id: number;
  paths: string[];
}

/** Test-only IPC simulation following @tauri-apps/api/mocks, not a native file-system test. */
export async function mockDesktopFiles(page: Page, fixtures: DesktopFixtures) {
  const fileKey = (path: string) => path.replace(/\\/g, "/").toLowerCase();
  const files = new Map(Object.entries(fixtures.files).map(([path, content]) => [fileKey(path), content]));
  const listeners = new Map<number, { event: string; handler: number }>();
  let requestId = 0;
  let releaseStartup: (() => void) | undefined;
  const startupReady = fixtures.deferStartup ? new Promise<void>((resolve) => { releaseStartup = resolve; }) : Promise.resolve();
  let releaseLocalReferences: (() => void) | undefined;
  const localReferencesReady = fixtures.deferLocalReferences ? new Promise<void>((resolve) => { releaseLocalReferences = resolve; }) : Promise.resolve();
  let releaseWrites: (() => void) | undefined;
  const writesReady = fixtures.deferWrites ? new Promise<void>((resolve) => { releaseWrites = resolve; }) : Promise.resolve();
  const state = {
    startupFiles: fixtures.startupFiles ?? [],
    startupReads: 0,
    dialogPaths: [...(fixtures.dialogPaths ?? [])],
    savePaths: [...(fixtures.savePaths ?? [])],
    reads: [] as string[],
    droppedReads: [] as string[][],
    localReferenceReads: [] as Array<{ sourcePath: string; target: string; resolvedPath?: string }>,
    writes: [] as Array<{ path: string; content: string }>,
    pendingOpenRequests: [] as DesktopOpenRequest[],
    acknowledgedIds: [] as number[],
    get openRequestListenerCount() {
      return [...listeners.values()].filter((listener) => listener.event === "desktop-open-request").length;
    },
    releaseStartup() { releaseStartup?.(); },
    releaseLocalReferences() { releaseLocalReferences?.(); },
    releaseWrites() { releaseWrites?.(); },
    setFile(path: string, content: string) { files.set(fileKey(path), content); },
    async emitOpenWake() {
      for (const [id, listener] of [...listeners]) {
        if (listener.event !== "desktop-open-request") continue;
        await page.evaluate(({ handler, event }) => {
          const target = window as unknown as { __TAURI_INTERNALS__: { runCallback(id: number, value: unknown): void } };
          target.__TAURI_INTERNALS__.runCallback(handler, event);
        }, { handler: listener.handler, event: { event: listener.event, id, payload: null } });
      }
    },
    async queueOpen(paths: string[], options: { emit?: boolean } = {}) {
      const id = ++requestId;
      state.pendingOpenRequests.push({ id, paths: [...paths] });
      if (options.emit !== false) await state.emitOpenWake();
      return id;
    }
  };
  const readFile = (path: string) => {
    state.reads.push(path);
    const content = files.get(fileKey(path));
    if (content === undefined) throw new Error("Fixture file is missing or unavailable.");
    return content;
  };
  await page.exposeFunction("testDesktopInvoke", async (command: string, args: Record<string, unknown> = {}) => {
    if (command === "read_startup_files") {
      state.startupReads++;
      await startupReady;
      return state.startupFiles;
    }
    if (command === "pending_open_requests") {
      return state.pendingOpenRequests.map((request) => ({ ...request, paths: [...request.paths] }));
    }
    if (command === "acknowledge_open_requests") {
      const ids = args.ids as number[];
      state.acknowledgedIds.push(...ids);
      state.pendingOpenRequests = state.pendingOpenRequests.filter((request) => !ids.includes(request.id));
      return null;
    }
    if (command === "plugin:dialog|open") return state.dialogPaths.shift() ?? null;
    if (command === "plugin:dialog|save") return state.savePaths.shift() ?? null;
    if (command === "plugin:event|listen") {
      const handler = Number(args.handler);
      listeners.set(handler, { event: String(args.event), handler });
      return handler;
    }
    if (command === "plugin:event|unlisten") {
      listeners.delete(Number(args.eventId));
      return null;
    }
    if (command === "read_text_file") {
      return readFile(String(args.path));
    }
    if (command === "open_local_reference") {
      const sourcePath = String(args.sourcePath);
      const target = String(args.target);
      const attempt = { sourcePath, target, resolvedPath: undefined as string | undefined };
      state.localReferenceReads.push(attempt);
      await localReferencesReady;
      const failure = (kind: "missing" | "unsupported" | "invalid", message: string) => ({ __testDesktopIpcError: { kind, message } });
      let path: string;
      try {
        const decoded = decodeURIComponent(target.split(/[?#]/, 1)[0]);
        if (!decoded || !win32.isAbsolute(sourcePath) || (/^[a-z][a-z\d+.-]*:/i.test(decoded) && !/^[a-z]:[\\/]/i.test(decoded))) {
          return failure("invalid", "Fixture reference target is invalid.");
        }
        path = win32.resolve(win32.dirname(sourcePath), decoded);
      } catch {
        return failure("invalid", "Fixture reference target is invalid.");
      }
      attempt.resolvedPath = path;
      if (!/\.(?:md|markdown|html?|xml|xsd|dtd|ya?ml|json|spdx)$/i.test(path)) {
        return failure("unsupported", "Fixture reference target type is unsupported.");
      }
      if (!files.has(fileKey(path))) return failure("missing", "Fixture reference file is missing or unavailable.");
      return { path, name: win32.basename(path), content: readFile(path) };
    }
    if (command === "read_dropped_paths") {
      const paths = args.paths as string[];
      state.droppedReads.push([...paths]);
      return paths.map((path) => ({ path, name: path.split(/[\\/]/).pop()!, content: readFile(path) }));
    }
    if (command === "write_text_file") {
      const path = String(args.path);
      const content = String(args.content);
      state.writes.push({ path, content });
      await writesReady;
      files.set(fileKey(path), content);
      return null;
    }
    throw new Error(`Unexpected desktop IPC command: ${command}`);
  });
  await page.addInitScript(() => {
    const target = window as unknown as {
      testDesktopInvoke(command: string, args?: Record<string, unknown>): Promise<unknown>;
      __TAURI_INTERNALS__: Record<string, unknown>;
      __TAURI_EVENT_PLUGIN_INTERNALS__: Record<string, unknown>;
    };
    let callbackId = 0;
    const callbacks = new Map<number, (value: unknown) => void>();
    target.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: "main" }, currentWebview: { windowLabel: "main", label: "main" } },
      async invoke(command: string, args?: Record<string, unknown>) {
        const result = await target.testDesktopInvoke(command, args);
        // Exposed functions serialize thrown objects as Error. Native invoke
        // rejects the original plain error object, including its error kind.
        if (result && typeof result === "object" && "__testDesktopIpcError" in result) throw result.__testDesktopIpcError;
        return result;
      },
      transformCallback(callback: (value: unknown) => void, once = false) {
        const id = ++callbackId;
        callbacks.set(id, (value) => { if (once) callbacks.delete(id); callback(value); });
        return id;
      },
      unregisterCallback: (id: number) => callbacks.delete(id),
      runCallback: (id: number, value: unknown) => callbacks.get(id)?.(value)
    };
    target.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
      unregisterListener: (_event: string, id: number) => callbacks.delete(id)
    };
  });
  return state;
}
