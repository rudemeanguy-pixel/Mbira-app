import {
  isOrchestraRoot,
  semitoneDelta,
  transposeOrchestraRoots,
  transposeRoot,
} from "./orchestraRoot.ts";

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

function same(name: string, actual: unknown, expected: unknown): void {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    failed += 1;
    console.error(`FAIL ${name}\n  actual   ${a}\n  expected ${b}`);
  } else {
    console.log(`ok ${name}`);
  }
}

check("A is a known root", isOrchestraRoot("A"));
check("H is not a known root", isOrchestraRoot("H") === false);
check("A to C is a minor third", semitoneDelta("A", "C") === 3);
check("A to G is a whole step down", semitoneDelta("A", "G") === 10);
check("same root is a unison", semitoneDelta("A", "A") === 0);
check("transpose A by 3 lands on C", transposeRoot("A", 3) === "C");
check("transpose G by 3 lands on Bb", transposeRoot("G", 3) === "Bb");
check("transpose wraps past B", transposeRoot("B", 1) === "C");
check("negative transpose wraps", transposeRoot("C", -1) === "B");

same(
  "Gandanga A + Nyamaropa G shift together to C",
  transposeOrchestraRoots(["A", "A", "G", "G"], "A", "C"),
  ["C", "C", "Bb", "Bb"]
);
same(
  "reset from C back to Gandanga A restores the original partners",
  transposeOrchestraRoots(["C", "C", "Bb", "Bb"], "C", "A"),
  ["A", "A", "G", "G"]
);
same("unison leaves named roots unchanged", transposeOrchestraRoots(["A", "G"], "A", "A"), ["A", "G"]);

if (failed > 0) {
  throw new Error(`${failed} orchestraRoot test${failed === 1 ? "" : "s"} failed`);
}
console.log("orchestraRoot tests passed");
