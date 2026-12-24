import {
  APP_INSTRUMENT_ID,
  RETIRED_INSTRUMENT_HASHES,
  hashInstrumentId,
  isRetiredInstrumentHash,
  resolveMbiraOnlyInstrument,
} from "./appInstrument.ts";

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

check("mbira is the only live instrument id", APP_INSTRUMENT_ID === "mbira");
check("hash parser strips # and query", hashInstrumentId("#njari?mix=abc") === "njari");
check("empty hash is empty id", hashInstrumentId("") === "");

for (const id of RETIRED_INSTRUMENT_HASHES) {
  check(`#${id} is a retired instrument hash`, isRetiredInstrumentHash("#" + id));
  check(`#${id} opens Mbira`, resolveMbiraOnlyInstrument("#" + id) === "mbira");
  check(`stored ${id} opens Mbira`, resolveMbiraOnlyInstrument("", id) === "mbira");
}

check("#mbira stays Mbira", resolveMbiraOnlyInstrument("#mbira") === "mbira");
check("unknown hash opens Mbira", resolveMbiraOnlyInstrument("#not-an-instrument") === "mbira");
check("missing hash opens Mbira", resolveMbiraOnlyInstrument(null, null) === "mbira");
check("retired hash is not treated as mbira id", isRetiredInstrumentHash("#mbira") === false);

if (failed > 0) {
  throw new Error(`${failed} appInstrument test${failed === 1 ? "" : "s"} failed`);
}
console.log("appInstrument tests passed");
