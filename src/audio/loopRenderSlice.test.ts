import { runLoopGenSliced, runLoopGenSync } from "./loopRenderSlice.ts";

let failed = 0;
function check(name: string, cond: boolean) {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + name);
  } else {
    console.log("ok " + name);
  }
}

function* countGen(n: number): Generator<void, number, void> {
  let total = 0;
  for (let i = 0; i < n; i++) {
    total += i;
    if (i % 3 === 0) yield;
  }
  return total;
}

const sync = runLoopGenSync(countGen(10));
check("sync generator matches closed form", sync === 45);

const sliced = await runLoopGenSliced(countGen(10), () => true, 0);
check("sliced generator matches sync", sliced === 45);

let steps = 0;
const cancelled = await runLoopGenSliced(
  (function* () {
    for (let i = 0; i < 20; i++) {
      steps += 1;
      yield;
    }
    return 1;
  })(),
  () => steps < 4,
  0
);
check("sliced render cancels when stale", cancelled === null && steps < 20);

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("loop render slice tests passed");
