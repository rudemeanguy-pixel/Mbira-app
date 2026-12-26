import { useEffect, useMemo, useState } from "react";
import { biraSceneFromSignature, type BiraMotifId, type BiraMotifPlacement, type BiraScene } from "../lib/biraScenes";
import { prefersReducedMotion } from "../lib/cymaticWaves";

function MotifPaths({ id }: { id: BiraMotifId }) {
  switch (id) {
    case "mbiraDeze":
      return (
        <g>
          <ellipse cx="0" cy="6" rx="11" ry="8" />
          <path d="M-8 2 H8 M-7 5 H7 M-6 8 H6" />
          <path d="M-5 -2 V8 M-2 -3 V8 M1 -3 V8 M4 -2 V8" />
          <path d="M-9 10 Q0 16 9 10" />
        </g>
      );
    case "biraHut":
      return (
        <g>
          <path d="M-12 6 L0 -10 L12 6 Z" />
          <path d="M-8 6 V14 H8 V6" />
          <path d="M-2 14 V9 H2 V14" />
          <path d="M-10 2 H10 M-7 -2 H7" />
        </g>
      );
    case "baobabMoon":
      return (
        <g>
          <path d="M0 14 V2" />
          <path d="M0 4 C-8 2 -12 -4 -10 -8 C-6 -4 -3 0 0 2 C3 0 6 -4 10 -8 C12 -4 8 2 0 4" />
          <path d="M-6 14 H6" />
          <path d="M8 -10 A4 4 0 1 0 12 -6 A3 3 0 1 1 8 -10" />
        </g>
      );
    case "sunsetMoonrise":
      return (
        <g>
          <path d="M-14 8 H14" />
          <path d="M-10 8 A6 6 0 0 1 2 8" />
          <circle cx="9" cy="1" r="3.2" />
          <path d="M-14 11 H14" />
        </g>
      );
    case "circleDancers":
      return (
        <g>
          <circle cx="0" cy="0" r="10" />
          {[-60, 0, 60, 120, 180, 240].map((deg) => {
            const a = (deg * Math.PI) / 180;
            const x = Math.cos(a) * 10;
            const y = Math.sin(a) * 10;
            return (
              <g key={deg} transform={`translate(${x} ${y})`}>
                <circle cx="0" cy="-2.2" r="1.3" />
                <path d="M0 -0.8 V3 M-2 1 H2 M-1.6 3 L0 5 L1.6 3" />
              </g>
            );
          })}
        </g>
      );
    case "mothersChildren":
      return (
        <g>
          <circle cx="-3" cy="-6" r="2.2" />
          <path d="M-3 -3.6 V6 M-7 0 H1 M-6 6 L-3 10 L0 6" />
          <circle cx="5" cy="-2" r="1.6" />
          <path d="M5 -0.2 V6 M2.4 2.4 H7.4 M3.4 6 L5 9 L6.6 6" />
        </g>
      );
    case "prayerOffering":
      return (
        <g>
          <circle cx="-4" cy="-6" r="2" />
          <path d="M-4 -3.8 V6 M-8 1 H0 M-7 6 L-4 10 L-1 6" />
          <circle cx="5" cy="-5" r="2" />
          <path d="M5 -2.8 V6 M1.4 0.4 H8.6 M2.6 6 L5 10 L7.4 6" />
          <path d="M0 2 Q1 0 2 2" />
        </g>
      );
    case "shumbaPride":
      return (
        <g>
          <path d="M-10 4 C-8 -6 -2 -10 4 -8 C10 -6 12 0 10 6 C6 10 -4 10 -10 4 Z" />
          <path d="M-2 -2 H2 M-6 0 Q-4 3 -2 0 M2 0 Q4 3 6 0" />
          <path d="M-12 2 L-8 -2 M12 2 L8 -2" />
          <path d="M-4 8 Q0 11 4 8" />
        </g>
      );
    case "zebraHerd":
      return (
        <g>
          <path d="M-11 4 C-8 -4 -2 -6 4 -3 C8 -1 10 3 8 7 H-8 Z" />
          <path d="M6 -3 L10 -8 L8 -2" />
          <path d="M-6 -1 V6 M-3 -2 V6 M0 -2 V6 M3 -1 V6" />
        </g>
      );
    case "savannaTotems":
      return (
        <g>
          <path d="M-12 8 H12" />
          <path d="M-8 8 V-2 L-4 -8 L0 -2 V8" />
          <path d="M4 8 C4 0 8 -2 10 -6 C12 -2 10 4 8 8" />
          <circle cx="-4" cy="-10" r="1.4" />
        </g>
      );
    default:
      return null;
  }
}

function SceneSvg({ scene, active }: { scene: BiraScene; active: boolean }) {
  return (
    <svg
      className={`share-qr-bira-scene${active ? " is-active" : ""}`}
      viewBox="0 0 100 100"
      aria-hidden="true"
      data-bira-seed={scene.seed}
      data-bira-featured={scene.featured.join(",")}
    >
      {scene.motifs.map((motif) => (
        <MotifMark key={`${scene.seed}-${motif.id}`} motif={motif} />
      ))}
    </svg>
  );
}

function MotifMark({ motif }: { motif: BiraMotifPlacement }) {
  return (
    <g
      data-bira-motif={motif.id}
      transform={`translate(${motif.x} ${motif.y}) rotate(${motif.rotate}) scale(${motif.scale})`}
      fill="none"
      stroke="#d4a054"
      strokeWidth="0.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={motif.opacity}
    >
      <MotifPaths id={motif.id} />
    </g>
  );
}

export function BiraSceneLayer({ songId, mixKey }: { songId?: string; mixKey: string }) {
  const scene = useMemo(() => biraSceneFromSignature(songId, mixKey), [songId, mixKey]);
  const [current, setCurrent] = useState(scene);
  const [previous, setPrevious] = useState<BiraScene | null>(null);

  useEffect(() => {
    if (scene.seed === current.seed) return;
    if (prefersReducedMotion()) {
      setPrevious(null);
      setCurrent(scene);
      return;
    }
    setPrevious(current);
    setCurrent(scene);
    const timer = window.setTimeout(() => setPrevious(null), 900);
    return () => window.clearTimeout(timer);
    // current is the last committed scene; including it would retrigger the fade.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.seed]);

  return (
    <div className="share-qr-bira-scenes" data-testid="share-mix-qr-bira-scenes" data-bira-song={scene.songId} data-bira-featured={scene.featured.join(",")}>
      {previous ? <SceneSvg scene={previous} active={false} /> : null}
      <SceneSvg scene={current} active={true} />
    </div>
  );
}
