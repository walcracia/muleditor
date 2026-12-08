import { afterEach, expect, it, vi } from "vitest";
import type { OpenedTextFile } from "../types";
import type { DesktopOpenRequest } from "./fileAccess";
import { startDesktopOpenRequests } from "./desktopOpenRequests";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

const cleanups: (() => void)[] = [];
afterEach(() => { for (const cleanup of cleanups.splice(0)) cleanup(); });

function harness() {
  let wake = () => {};
  let queue: DesktopOpenRequest[] = [];
  const opened: string[] = [];
  const unlisten = vi.fn();
  const client = {
    listen: vi.fn(async (onWake: () => void): Promise<() => void> => { wake = onWake; return unlisten; }),
    readStartup: vi.fn(async (): Promise<OpenedTextFile[]> => []),
    pending: vi.fn(async () => [...queue]),
    acknowledge: vi.fn(async (ids: number[]) => { queue = queue.filter((request) => !ids.includes(request.id)); }),
    openStartup: vi.fn((_files: OpenedTextFile[]) => { opened.push("startup"); }),
    openPaths: vi.fn(async (paths: string[], isActive: () => boolean) => { if (isActive()) opened.push(...paths); }),
    onError: vi.fn()
  };
  return {
    client, opened, unlisten,
    enqueue: (id: number, path: string) => { queue.push({ id, paths: [path] }); },
    wake: () => wake(),
    start: () => { const stop = startDesktopOpenRequests(client); cleanups.push(stop); return stop; }
  };
}

it("subscribes before startup and processes early/coalesced requests after startup", async () => {
  const state = harness();
  const listening = deferred<() => void>();
  const startup = deferred<OpenedTextFile[]>();
  state.client.listen.mockImplementationOnce(async (onWake) => {
    state.wake = onWake;
    return listening.promise;
  });
  state.client.readStartup.mockReturnValue(startup.promise);
  state.enqueue(1, "queued");
  state.start();
  expect(state.client.readStartup).not.toHaveBeenCalled();
  listening.resolve(state.unlisten);
  await vi.waitFor(() => expect(state.client.readStartup).toHaveBeenCalledOnce());
  state.enqueue(2, "early-wake");
  state.wake();
  expect(state.client.pending).not.toHaveBeenCalled();
  startup.resolve([]);
  await vi.waitFor(() => expect(state.opened).toEqual(["startup", "queued", "early-wake"]));
  expect(state.client.acknowledge.mock.calls).toEqual([[[1]], [[2]]]);
});

it("unsubscribes an obsolete async listener without consuming startup or requests", async () => {
  const state = harness();
  const listening = deferred<() => void>();
  state.client.listen.mockReturnValueOnce(listening.promise);
  const stop = state.start();
  stop();
  listening.resolve(state.unlisten);
  await vi.waitFor(() => expect(state.unlisten).toHaveBeenCalledOnce());
  expect(state.client.readStartup).not.toHaveBeenCalled();
  expect(state.client.pending).not.toHaveBeenCalled();
});

it("allows StrictMode replacement to reuse a delayed startup response without losing queued files", async () => {
  const state = harness();
  const startup = deferred<OpenedTextFile[]>();
  state.client.readStartup.mockReturnValue(startup.promise);
  state.enqueue(1, "second");
  const firstStop = state.start();
  await vi.waitFor(() => expect(state.client.readStartup).toHaveBeenCalledOnce());
  firstStop();
  state.start();
  await vi.waitFor(() => expect(state.client.readStartup).toHaveBeenCalledTimes(2));
  startup.resolve([]);
  await vi.waitFor(() => expect(state.client.acknowledge).toHaveBeenCalledOnce());
  expect(state.opened).toEqual(["startup", "second"]);
  expect(state.client.openStartup).toHaveBeenCalledOnce();
});

it("never acknowledges a pending snapshot delivered after cleanup", async () => {
  const state = harness();
  const pending = deferred<DesktopOpenRequest[]>();
  state.client.pending.mockReturnValueOnce(pending.promise);
  const stop = state.start();
  await vi.waitFor(() => expect(state.client.pending).toHaveBeenCalledOnce());
  stop();
  pending.resolve([{ id: 1, paths: ["late"] }]);
  await Promise.resolve();
  await Promise.resolve();
  expect(state.client.openPaths).not.toHaveBeenCalled();
  expect(state.client.acknowledge).not.toHaveBeenCalled();
});

it("leaves an in-flight read unacknowledged when its client is replaced", async () => {
  const state = harness();
  const reading = deferred<void>();
  state.client.openPaths.mockImplementationOnce(async (paths, isActive) => {
    await reading.promise;
    if (isActive()) state.opened.push(...paths);
  });
  state.enqueue(1, "retry");
  const stop = state.start();
  await vi.waitFor(() => expect(state.client.openPaths).toHaveBeenCalledOnce());
  stop();
  reading.resolve();
  await Promise.resolve();
  await Promise.resolve();
  expect(state.client.acknowledge).not.toHaveBeenCalled();
  state.start();
  await vi.waitFor(() => expect(state.client.acknowledge).toHaveBeenCalledOnce());
  expect(state.opened.filter((path) => path === "retry")).toEqual(["retry"]);
});

it("serially drains files queued during an open even without another wake event", async () => {
  const state = harness();
  const reading = deferred<void>();
  state.client.openPaths.mockImplementationOnce(async (paths) => {
    await reading.promise;
    state.opened.push(...paths);
  });
  state.enqueue(1, "first");
  state.start();
  await vi.waitFor(() => expect(state.client.openPaths).toHaveBeenCalledOnce());
  state.enqueue(2, "second");
  state.enqueue(3, "third-without-wake");
  expect(state.client.openPaths).toHaveBeenCalledOnce();
  reading.resolve();
  await vi.waitFor(() => expect(state.client.acknowledge).toHaveBeenCalledTimes(3));
  expect(state.opened).toEqual(["startup", "first", "second", "third-without-wake"]);
});

it("acknowledges a failed file, reports its error and continues with later requests", async () => {
  const state = harness();
  const failure = new Error("missing file");
  state.client.openPaths.mockRejectedValueOnce(failure);
  state.enqueue(1, "missing");
  state.enqueue(2, "valid");
  state.start();
  await vi.waitFor(() => expect(state.client.acknowledge).toHaveBeenCalledTimes(2));
  expect(state.client.onError).toHaveBeenCalledWith(failure);
  expect(state.opened).toEqual(["startup", "valid"]);
});

it("retains requests after an acknowledgement failure and retries only on a later wake", async () => {
  const state = harness();
  const failure = new Error("IPC unavailable");
  state.client.acknowledge.mockRejectedValueOnce(failure);
  state.enqueue(1, "retained");
  state.start();
  await vi.waitFor(() => expect(state.client.onError).toHaveBeenCalledWith(failure));
  expect(state.client.openPaths).toHaveBeenCalledOnce();
  state.wake();
  await vi.waitFor(() => expect(state.client.acknowledge).toHaveBeenCalledTimes(2));
  expect(state.client.openPaths).toHaveBeenCalledTimes(2);
});
