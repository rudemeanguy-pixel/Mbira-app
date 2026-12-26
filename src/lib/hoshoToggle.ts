/**
 * Hosho on/off stays independent of saved volume, pattern, and buzz so a mute
 * never destroys the user's shaker settings. Mix share already stores `on` and
 * `volume` separately, so `?mix=` links stay backward-compatible.
 */

import type { MixHoshoShare } from "./mixShare.ts";

export function audibleHoshoVolume(hosho: Pick<MixHoshoShare, "on" | "volume">): number {
  return hosho.on ? Math.max(0, hosho.volume) : 0;
}

export function toggleHoshoPreservingSettings(hosho: MixHoshoShare): MixHoshoShare {
  return {
    ...hosho,
    on: !hosho.on,
  };
}

export function hoshoWithVolume(hosho: MixHoshoShare, volume: number): MixHoshoShare {
  const nextVolume = Math.max(0, Math.min(400, Math.round(volume)));
  return {
    ...hosho,
    volume: nextVolume,
  };
}
