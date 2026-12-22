/** Cooperative slicing so a long loop render can yield back to the UI thread. */

export type LoopGen<T> = Generator<void, T, void>;

export function runLoopGenSync<T>(gen: LoopGen<T>): T {
  let step = gen.next();
  while (!step.done) step = gen.next();
  return step.value;
}

/** MessageChannel is not clamped like setTimeout, so slices resume promptly. */
export function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      resolve();
    };
    channel.port2.postMessage(null);
  });
}

/**
 * Run a loop-building generator in short slices. Returns null when `alive()`
 * turns false so a newer mix change can cancel a stale render.
 */
export async function runLoopGenSliced<T>(
  gen: LoopGen<T>,
  alive: () => boolean,
  budgetMs = 8
): Promise<T | null> {
  let sliceStart = performance.now();
  for (;;) {
    if (!alive()) return null;
    const step = gen.next();
    if (step.done) return step.value;
    if (performance.now() - sliceStart >= budgetMs) {
      await yieldToMainThread();
      if (!alive()) return null;
      sliceStart = performance.now();
    }
  }
}

/** Yield from inside a tight sample loop without checking the clock every sample. */
export function createSampleYielder(checkEvery = 128, budgetMs = 6): () => Generator<void, void, void> {
  let ops = 0;
  let sliceMark = typeof performance !== "undefined" ? performance.now() : 0;
  return function* maybeYield() {
    ops += 1;
    if ((ops & (checkEvery - 1)) !== 0) return;
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    if (now - sliceMark >= budgetMs) {
      yield;
      sliceMark = typeof performance !== "undefined" ? performance.now() : 0;
    }
  };
}
