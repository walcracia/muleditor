import type { OpenedTextFile } from "../types";
import type { DesktopOpenRequest } from "./fileAccess";

interface DesktopOpenClient {
  listen: (onWake: () => void) => Promise<() => void>;
  readStartup: () => Promise<OpenedTextFile[]>;
  pending: () => Promise<DesktopOpenRequest[]>;
  acknowledge: (ids: number[]) => Promise<void>;
  openStartup: (files: OpenedTextFile[]) => void;
  openPaths: (paths: string[], isActive: () => boolean) => Promise<void>;
  onError: (error: unknown) => void;
}

/** Events only wake the client; requests stay on the desktop until handled. */
export function startDesktopOpenRequests(client: DesktopOpenClient): () => void {
  let disposed = false;
  let ready = false;
  let draining = false;
  let wakeRequested = false;
  let unlisten: (() => void) | undefined;
  const isActive = () => !disposed;

  async function drain() {
    wakeRequested = true;
    if (disposed || !ready || draining) return;
    draining = true;
    try {
      while (!disposed) {
        wakeRequested = false;
        const requests = await client.pending();
        if (disposed) return;
        for (const request of requests) {
          try {
            await client.openPaths(request.paths, isActive);
          } catch (error) {
            if (!disposed) client.onError(error);
          }
          if (disposed) return;
          // A bad file is a handled request too; it must not block later opens.
          await client.acknowledge([request.id]);
          if (disposed) return;
        }
        // Reconcile the queue through an empty snapshot, including requests
        // received while opening files whose wake notification was coalesced.
        if (!requests.length && !wakeRequested) return;
      }
    } catch (error) {
      // IPC failures leave unacknowledged requests available for the next wake.
      if (!disposed) client.onError(error);
    } finally {
      draining = false;
    }
  }

  void (async () => {
    try {
      const registered = await client.listen(() => { void drain(); });
      if (disposed) { registered(); return; }
      unlisten = registered;
      try {
        const files = await client.readStartup();
        if (disposed) return;
        client.openStartup(files);
      } catch (error) {
        if (!disposed) client.onError(error);
      }
      if (disposed) return;
      ready = true;
      await drain();
    } catch (error) {
      if (!disposed) client.onError(error);
    }
  })();

  return () => {
    disposed = true;
    unlisten?.();
  };
}
