import {
  nextSliderValueFromKey,
  sliderFineStep,
  sliderKeyStep,
  snapSliderValue,
} from "./sliderKeyboard.ts";

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

check("ArrowRight matches a +step drag on Go Low · Go High", nextSliderValueFromKey(0, -100, 100, 1, { key: "ArrowRight" }) === 1);
check("ArrowLeft matches a −step drag on Go Low · Go High", nextSliderValueFromKey(0, -100, 100, 1, { key: "ArrowLeft" }) === -1);
check("Go Low · Go High clamps at +100", nextSliderValueFromKey(100, -100, 100, 1, { key: "ArrowRight" }) === 100);
check("Go Low · Go High clamps at −100", nextSliderValueFromKey(-100, -100, 100, 1, { key: "ArrowLeft" }) === -100);

check("Gone With Them ArrowRight walks Still toward Breathing", nextSliderValueFromKey(0, 0, 100, 1, { key: "ArrowRight" }) === 1);
check("Gone With Them ArrowRight can enter Full Bira", nextSliderValueFromKey(33, 0, 100, 1, { key: "ArrowRight" }) === 34);
check("Gone With Them ArrowRight can enter Gone With Them", nextSliderValueFromKey(66, 0, 100, 1, { key: "ArrowRight" }) === 67);
check("Gone With Them clamps at 100", nextSliderValueFromKey(100, 0, 100, 1, { key: "ArrowRight" }) === 100);
check("Gone With Them clamps at 0", nextSliderValueFromKey(0, 0, 100, 1, { key: "ArrowLeft" }) === 0);

check("Circle Size ArrowRight stays inside 1–13", nextSliderValueFromKey(13, 1, 13, 1, { key: "ArrowRight" }) === 13);
check("Variation ArrowLeft stays inside 1–100", nextSliderValueFromKey(1, 1, 100, 1, { key: "ArrowLeft" }) === 1);

check("Hosho level ArrowRight uses the same 5-point drag step", nextSliderValueFromKey(70, 0, 100, 5, { key: "ArrowRight" }) === 75);
check("Hosho level ArrowLeft uses the same 5-point drag step", nextSliderValueFromKey(70, 0, 100, 5, { key: "ArrowLeft" }) === 65);
check("Hosho level clamps at 100", nextSliderValueFromKey(100, 0, 100, 5, { key: "ArrowRight" }) === 100);
check("Hosho level clamps at 0", nextSliderValueFromKey(0, 0, 100, 5, { key: "ArrowLeft" }) === 0);
check("Shift+Arrow is a fine Hosho step", nextSliderValueFromKey(70, 0, 100, 5, { key: "ArrowRight", shiftKey: true }) === 71);
check("fine step for a 5-point slider is 1", sliderFineStep(5) === 1 && sliderKeyStep(5, true) === 1);
check("pointer snap matches keyboard snap", snapSliderValue(72, 0, 100, 5) === 70);

check("unrelated keys are ignored so typing and buttons stay free", nextSliderValueFromKey(40, 0, 100, 1, { key: "a" }) === null);
check("ArrowUp/Down stay available as the same nudge", nextSliderValueFromKey(40, 0, 100, 1, { key: "ArrowUp" }) === 41);

if (failed > 0) {
  throw new Error(`${failed} sliderKeyboard test${failed === 1 ? "" : "s"} failed`);
}
console.log("sliderKeyboard tests passed");
