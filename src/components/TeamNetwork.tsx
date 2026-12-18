import { useEffect, useId, useState } from 'react';

/**
 * Thin animated violet threads behind the team cards. Shown on the 3-column
 * desktop grid only. Quiet base lines, slow flowing pulses, small glowing
 * nodes, and a few traveling light particles. Never overlaps card text.
 */
const EDGES = [
  'M392 125 C398 120 418 120 424 125',
  'M808 125 C814 120 834 120 840 125',
  'M392 375 C398 370 418 370 424 375',
  'M808 375 C814 370 834 370 840 375',
  'M198 236 L198 264',
  'M616 236 L616 264',
  'M1034 236 L1034 264',
  'M408 132 C408 182 520 228 616 250',
  'M824 132 C824 182 712 228 616 250',
  'M616 250 C520 272 408 318 408 368',
  'M616 250 C712 272 824 318 824 368',
  'M198 250 C330 240 480 240 616 250',
  'M616 250 C752 240 902 240 1034 250',
] as const;

const NODES: Array<[number, number, number]> = [
  [408, 125, 0],
  [824, 125, 0.5],
  [408, 375, 1.1],
  [824, 375, 1.7],
  [616, 250, 0.25],
  [198, 250, 0.8],
  [1034, 250, 1.4],
];

const PARTICLES: Array<{ path: string; dur: number; begin: number }> = [
  { path: EDGES[7], dur: 4.2, begin: 0 },
  { path: EDGES[8], dur: 4.8, begin: 1.1 },
  { path: EDGES[9], dur: 4.5, begin: 1.8 },
  { path: EDGES[11], dur: 5.6, begin: 0.6 },
];

export function TeamNetwork() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const grad = `teamNetGrad-${uid}`;
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1232 500"
      preserveAspectRatio="none"
      className="team-net pointer-events-none absolute inset-0 z-0 hidden h-full w-full lg:block"
    >
      <defs>
        <linearGradient id={grad} gradientUnits="userSpaceOnUse" x1="150" y1="80" x2="1080" y2="420">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="50%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#C084FC" />
        </linearGradient>
      </defs>

      {/* Quiet violet base threads */}
      {EDGES.map((d) => (
        <path key={d} d={d} className="team-net-base" vectorEffect="non-scaling-stroke" />
      ))}

      {/* Animated light pulses along the threads */}
      {EDGES.map((d, i) => (
        <path
          key={`p-${d}`}
          d={d}
          fill="none"
          stroke={`url(#${grad})`}
          vectorEffect="non-scaling-stroke"
          className="team-net-pulse"
          style={{ animationDelay: `${(i % 5) * 0.55}s` }}
        />
      ))}

      {/* Small glowing nodes */}
      {NODES.map(([cx, cy, delay], i) => (
        <g key={`n-${i}`} className="team-net-node" style={{ animationDelay: `${delay}s` }}>
          <circle cx={cx} cy={cy} r="5" fill={`url(#${grad})`} opacity="0.16" />
          <circle cx={cx} cy={cy} r="2.3" fill={`url(#${grad})`} opacity="0.9" />
          <circle cx={cx} cy={cy} r="0.95" fill="#FAF5FF" opacity="0.95" />
        </g>
      ))}

      {/* Traveling light particles */}
      {!reduced &&
        PARTICLES.map((p, i) => (
          <g key={`particle-${i}`}>
            <circle r="3.2" fill="#C4B5FD" opacity="0.25" />
            <circle r="1.3" fill="#FAF5FF" />
            <animateMotion
              path={p.path}
              dur={`${p.dur}s`}
              begin={`${p.begin}s`}
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              values="0;1;1;0"
              keyTimes="0;0.14;0.86;1"
              dur={`${p.dur}s`}
              begin={`${p.begin}s`}
              repeatCount="indefinite"
            />
          </g>
        ))}
    </svg>
  );
}
