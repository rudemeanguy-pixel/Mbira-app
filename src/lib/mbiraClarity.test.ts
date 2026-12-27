import {
  mixDriveFor,
  orchestraHeadroom,
  softKneeClip,
} from "./mbiraClarity.ts";

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

const clarity = 68;
const head4 = orchestraHeadroom(4, clarity);
const head10 = orchestraHeadroom(10, clarity);
const head13 = orchestraHeadroom(13, clarity);
check("headroom drops from 4 to 10 boards", head10 < head4);
check("headroom drops again from 10 to 13 boards", head13 < head10);
check("13-board headroom stays positive and below unity", head13 > 0.2 && head13 < 1);

const drive10 = mixDriveFor("max", 10, clarity);
const drive13 = mixDriveFor("max", 13, clarity);
check("13 buzzing boards use less mix drive than 10", drive13 <= drive10);
check("13-board max drive stays under the old dense floor", drive13 <= 0.82);

const hot = 1.8;
const clipped = softKneeClip(hot * head13, drive13);
check("a hot 13-board peak stays inside the soft-knee ceiling", Math.abs(clipped) < 1.05);

if (failed > 0) {
  throw new Error(`${failed} mbiraClarity test${failed === 1 ? "" : "s"} failed`);
}
console.log("mbiraClarity tests passed");
