import { act, renderHook } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { Status, useStatefulPromise } from "../main";

function createCallbacks() {
  return {
    onSuccess: vi.fn(),
    onError: vi.fn(),
    onCancel: vi.fn(),
    onReset: vi.fn(),
  };
}

describe("useStatefulPromise", () => {
  test("runs successfully and updates state", async () => {
    vi.useFakeTimers();
    let runPromise: Promise<number | null>;
    const initialData = 0;
    const newData = 42;

    const asyncFn = vi.fn(
      (ms: number) =>
        new Promise<number>((resolve) => {
          setTimeout(() => resolve(newData), ms);
        })
    );

    const callbacks = createCallbacks();
    const { result } = renderHook(() =>
      useStatefulPromise(asyncFn, initialData, callbacks)
    );

    act(() => {
      runPromise = result.current.run(1000);
    });

    // Immediately after calling run → status should be LOADING
    expect(result.current.status).toBe(Status.LOADING);

    // Trigger timeout
    await act(async () => {
      vi.runAllTimers();
      await runPromise;
    });

    expect(result.current.status).toBe(Status.SUCCESS);
    expect(result.current.data).toBe(newData);
    expect(asyncFn).toHaveBeenCalledWith(1000);
    expect(callbacks.onSuccess).toHaveBeenCalledExactlyOnceWith(newData);
    expect(callbacks.onError).not.toHaveBeenCalled();
    expect(callbacks.onCancel).not.toHaveBeenCalled();
    expect(callbacks.onReset).not.toHaveBeenCalled();

    vi.useRealTimers();
  });

  test("handles errors correctly", async () => {
    vi.useFakeTimers();
    let promise: Promise<number | null>;
    const initialData = 0;

    const asyncFn = vi.fn(
      (ms: number) =>
        new Promise<number>((_resolve, reject) => {
          setTimeout(() => reject(new Error("Fail!")), ms);
        })
    );

    const callbacks = createCallbacks();
    const { result } = renderHook(() =>
      useStatefulPromise(asyncFn, initialData, callbacks)
    );

    act(() => {
      promise = result.current.run(1000);
    });

    expect(result.current.status).toBe(Status.LOADING);

    await act(async () => {
      vi.runAllTimers();
      await promise;
    });

    expect(result.current.status).toBe(Status.ERROR);
    expect(result.current.error?.message).toBe("Fail!");
    expect(callbacks.onError).toHaveBeenCalledExactlyOnceWith(result.current.error);
    expect(callbacks.onSuccess).not.toHaveBeenCalled();
    expect(callbacks.onCancel).not.toHaveBeenCalled();
    expect(callbacks.onReset).not.toHaveBeenCalled();

    vi.useRealTimers();
  });

  test("cancels a running promise", async () => {
    vi.useFakeTimers();
    let promise: Promise<number | null>;
    const initialData = 0;
    const newData = 42;

    const asyncFn = vi.fn(
      (ms: number) =>
        new Promise<number>((resolve) => {
          setTimeout(() => resolve(newData), ms);
        })
    );

    const callbacks = createCallbacks();
    const { result } = renderHook(() =>
      useStatefulPromise(asyncFn, initialData, callbacks)
    );

    act(() => {
      promise = result.current.run(1000);
    });

    act(() => {
      result.current.cancel();
    });

    expect(result.current.status).toBe(Status.IDLE);
    expect(result.current.data).toBe(initialData);

    await act(async () => {
      vi.runAllTimers();
      await promise;
    });

    expect(result.current.data).toBe(initialData);
    expect(result.current.status).toBe(Status.IDLE);
    expect(callbacks.onCancel).toHaveBeenCalledExactlyOnceWith();
    expect(callbacks.onReset).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();

    vi.useRealTimers();
  });

  test("cancels a running erroring promise", async () => {
    vi.useFakeTimers();
    let promise: Promise<number | null>;
    const initialData = 0;

    const asyncFn = vi.fn(
      (ms: number) =>
        new Promise<number>((_resolve, reject) => {
          setTimeout(() => reject(new Error("Fail!")), ms);
        })
    );

    const callbacks = createCallbacks();
    const { result } = renderHook(() =>
      useStatefulPromise(asyncFn, initialData, callbacks)
    );

    act(() => {
      promise = result.current.run(1000);
    });

    act(() => {
      result.current.cancel();
    });

    expect(result.current.status).toBe(Status.IDLE);
    expect(result.current.data).toBe(initialData);

    await act(async () => {
      vi.runAllTimers();
      await promise;
    });

    expect(result.current.data).toBe(initialData);
    expect(result.current.status).toBe(Status.IDLE);
    expect(callbacks.onCancel).toHaveBeenCalledExactlyOnceWith();
    expect(callbacks.onReset).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();

    vi.useRealTimers();
  });

  test("resets back to initialData", async () => {
    const initialData = 0;
    const newData = 42;

    const asyncFn = vi.fn(() => Promise.resolve(newData));

    const callbacks = createCallbacks();
    const { result } = renderHook(() =>
      useStatefulPromise(asyncFn, initialData, callbacks)
    );

    await act(async () => {
      await result.current.run();
    });
    expect(result.current.data).toBe(newData);
    expect(callbacks.onReset).not.toHaveBeenCalled();

    act(() => {
      result.current.reset();
    });

    expect(result.current.data).toBe(initialData);
    expect(result.current.status).toBe(Status.IDLE);
    expect(callbacks.onReset).toHaveBeenCalledExactlyOnceWith();
    expect(callbacks.onCancel).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).toHaveBeenCalledExactlyOnceWith(newData);
    expect(callbacks.onError).not.toHaveBeenCalled();
  });
});
