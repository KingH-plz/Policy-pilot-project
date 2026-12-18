import { useId } from 'react';

type PolicyPilotLogoProps = {
  className?: string;
};

/**
 * PolicyPilot brand mark: a 3D blue shield with an extruded edge, glossy
 * highlight, white inner shield, and a blue check mark. The mark tilts on
 * its 3D axis every few seconds to match the brand poster.
 */
export function PolicyPilotLogo({ className = 'h-10 w-10' }: PolicyPilotLogoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const blue = `ppLogoBlue-${uid}`;
  const edge = `ppLogoEdge-${uid}`;
  const inner = `ppLogoInner-${uid}`;
  const check = `ppLogoCheck-${uid}`;
  const gloss = `ppLogoGloss-${uid}`;
  const shine = `ppLogoShine-${uid}`;
  const clip = `ppLogoClip-${uid}`;
  const shadow = `ppLogoShadow-${uid}`;

  const SHIELD_PATH =
    'M24 2.8C17.4 5.9 11.9 7.4 7 8.2c-.5.1-.8.5-.8 1v14.2c0 8.5 5.4 15.5 17.2 20.6.4.2.8.2 1.2 0 11.8-5.1 17.2-12.1 17.2-20.6V9.2c0-.5-.3-.9-.8-1-4.9-.8-10.4-2.3-17-5.4-.1 0-.2 0 0 0z';
  const INNER_PATH =
    'M24 9.4c-4.2 2-8 3.1-11.7 3.8v10.2c0 6.2 4 11.4 11.7 15.2 7.7-3.8 11.7-9 11.7-15.2V13.2c-3.7-.7-7.5-1.8-11.7-3.8z';

  return (
    <span className="logo-3d inline-flex items-center justify-center">
      <svg
        viewBox="0 0 48 50"
        className={`logo-3d-tilt ${className}`}
        role="img"
        aria-label="PolicyPilot logo"
      >
        <defs>
          <linearGradient id={blue} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="32%" stopColor="#3B82F6" />
            <stop offset="68%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient id={edge} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E40AF" />
            <stop offset="100%" stopColor="#0B1B4D" />
          </linearGradient>
          <linearGradient id={inner} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#F1F6FF" />
            <stop offset="100%" stopColor="#C7DBFF" />
          </linearGradient>
          <linearGradient id={check} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <radialGradient id={gloss} cx="0.28" cy="0.18" r="0.75">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={shine} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <clipPath id={clip}>
            <path d={SHIELD_PATH} />
          </clipPath>
          <radialGradient id={shadow} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#0B1B4D" stopOpacity="0.4" />
            <stop offset="60%" stopColor="#0B1B4D" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0B1B4D" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft floor shadow under the shield */}
        <ellipse cx="24" cy="47.2" rx="14" ry="2.6" fill={`url(#${shadow})`} />

        {/* Extruded 3D back layers */}
        <g transform="translate(0 3.4)" fill="#081540">
          <path d={SHIELD_PATH} />
        </g>
        <g transform="translate(0 2.6)" fill={`url(#${edge})`}>
          <path d={SHIELD_PATH} />
        </g>
        <g transform="translate(0 1.7)" fill="#1E40AF">
          <path d={SHIELD_PATH} />
        </g>
        <g transform="translate(0 0.85)" fill="#2563EB">
          <path d={SHIELD_PATH} />
        </g>
        {/* Bounce rim light on the bottom edge */}
        <path
          d={SHIELD_PATH}
          transform="translate(0 3.2)"
          fill="none"
          stroke="#93C5FD"
          strokeOpacity="0.5"
          strokeWidth="0.6"
        />

        {/* Front face */}
        <path
          d={SHIELD_PATH}
          fill={`url(#${blue})`}
          stroke="#BFDBFE"
          strokeOpacity="0.6"
          strokeWidth="0.8"
        />

        {/* Inner white shield with soft drop shadow */}
        <path
          d={INNER_PATH}
          fill="#0B1B4D"
          opacity="0.28"
          transform="translate(0 1.1)"
        />
        <path
          d={INNER_PATH}
          fill={`url(#${inner})`}
          stroke="#FFFFFF"
          strokeOpacity="0.8"
          strokeWidth="0.5"
        />

        {/* Blue check mark with depth */}
        <path
          d="M16.6 24.7l5.2 5.2 10-11"
          fill="none"
          stroke="#0B1B4D"
          strokeOpacity="0.25"
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="translate(0 0.9)"
        />
        <path
          d="M16.6 24.7l5.2 5.2 10-11"
          fill="none"
          stroke={`url(#${check})`}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Gloss highlight on top-left of the shield */}
        <path d={SHIELD_PATH} fill={`url(#${gloss})`} />
        <path
          d="M11 12.6c4.4-1 8.6-2.4 12.4-4.5-1.7 3.7-6 7.6-12.4 10.6z"
          fill="#FFFFFF"
          opacity="0.32"
        />

        {/* Top rim light */}
        <path
          d="M10 12.4C13.7 11.1 17.9 9.3 22.2 6.8"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.6"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Specular glints */}
        <g className="logo-3d-glint" fill="#FFFFFF">
          <path
            d="M37.6 11.4l.7 1.95 1.95.7-1.95.7-.7 1.95-.7-1.95-1.95-.7 1.95-.7z"
            opacity="0.85"
          />
          <path
            d="M11.7 28.4l.5 1.35 1.35.5-1.35.5-.5 1.35-.5-1.35-1.35-.5 1.35-.5z"
            opacity="0.6"
          />
        </g>

        {/* Animated shine sweep across the face */}
        <g clipPath={`url(#${clip})`}>
          <g transform="skewX(-20)">
            <rect
              className="logo-3d-shine"
              x="-18"
              y="-12"
              width="9"
              height="72"
              fill={`url(#${shine})`}
            />
          </g>
        </g>
      </svg>
    </span>
  );
}
