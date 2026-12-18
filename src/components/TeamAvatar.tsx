import { useId } from 'react';

type TeamAvatarProps = {
  variant: number;
  className?: string;
};

const NAMES = [
  'Saad Hassan',
  'Areeba Saddique',
  'Alina Ali',
  'Muntaha Bano',
  'Muhammad Hassan',
  'Maryam Shaikh',
];

/**
 * Premium 3D role-based icons for the team cards. Rendered as frosted-glass
 * emblems with indigo and violet gradients, soft depth shadows, highlights,
 * and subtle glass reflections. No human faces, emojis, or photos.
 */
export function TeamAvatar({ variant, className = 'h-14 w-14' }: TeamAvatarProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const idx = ((variant % NAMES.length) + NAMES.length) % NAMES.length;
  const main = `roleMain-${uid}`;
  const accent = `roleAccent-${uid}`;

  const defs = (
    <defs>
      <linearGradient id={main} x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stopColor="#E0E7FF" />
        <stop offset="38%" stopColor="#818CF8" />
        <stop offset="72%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#7C3AED" />
      </linearGradient>
      <linearGradient id={accent} x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stopColor="#DDD6FE" />
        <stop offset="45%" stopColor="#A78BFA" />
        <stop offset="100%" stopColor="#6D28D9" />
      </linearGradient>
    </defs>
  );

  const icon = (() => {
    switch (idx) {
      // 0 - Saad Hassan: leadership compass
      case 0:
        return (
          <>
            <circle cx="40" cy="42.4" r="20.4" fill="none" stroke="#2E1065" strokeOpacity="0.45" strokeWidth="6" />
            <circle cx="40" cy="40" r="20.4" fill="none" stroke={`url(#${main})`} strokeWidth="6" />
            <circle cx="40" cy="40" r="20.4" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
            <circle cx="40" cy="40" r="15.6" fill="#0B1020" fillOpacity="0.45" stroke="#C7D2FE" strokeOpacity="0.3" strokeWidth="1" />
            <rect x="38.4" y="14" width="3.2" height="5.6" rx="1.6" fill={`url(#${main})`} />
            <path d="M40 27.6v3M40 49.4v3M27.6 40h3M49.4 40h3" stroke="#DDD6FE" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M40 23.5 45.8 40.6 40 38.2 34.2 40.6z" fill="#F5F3FF" />
            <path d="M40 56.5 34.2 40.6 40 43 45.8 40.6z" fill="#7C3AED" />
            <circle cx="40" cy="40.4" r="2.6" fill="#FFFFFF" />
            <circle cx="34.8" cy="27.2" r="5" fill="#FFFFFF" opacity="0.14" />
          </>
        );

      // 1 - Areeba Saddique: code and UI design
      case 1:
        return (
          <>
            <rect x="15" y="19.4" width="42" height="36" rx="8" fill="#2E1065" opacity="0.45" />
            <rect x="15" y="17" width="42" height="36" rx="8" fill={`url(#${main})`} />
            <rect x="15" y="17" width="42" height="36" rx="8" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
            <rect x="18.4" y="25.6" width="35.2" height="24.2" rx="5" fill="#0B1020" fillOpacity="0.55" />
            <circle cx="21.2" cy="21.4" r="1.3" fill="#F5F3FF" opacity="0.9" />
            <circle cx="25.2" cy="21.4" r="1.3" fill="#F5F3FF" opacity="0.55" />
            <circle cx="29.2" cy="21.4" r="1.3" fill="#F5F3FF" opacity="0.35" />
            <path d="M28.6 32.4 24.4 37.8l4.2 5.4" fill="none" stroke="#EDE9FE" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M42.4 32.4 46.6 37.8l-4.2 5.4" fill="none" stroke="#EDE9FE" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M37.6 31.4 33.8 44.2" fill="none" stroke="#C4B5FD" strokeWidth="2.1" strokeLinecap="round" />
            <circle cx="55" cy="51.6" r="10.2" fill="#2E1065" opacity="0.45" />
            <circle cx="53.6" cy="49.6" r="10.2" fill={`url(#${accent})`} stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.2" />
            <circle cx="50.4" cy="46.4" r="4.6" fill="#FFFFFF" opacity="0.25" />
            <circle cx="50.2" cy="46" r="1.7" fill="#F5F3FF" opacity="0.9" />
            <circle cx="56" cy="52.2" r="1.3" fill="#F5F3FF" opacity="0.65" />
          </>
        );

      // 2 - Alina Ali: database and server
      case 2:
        return (
          <>
            <ellipse cx="34" cy="62.4" rx="16" ry="3.6" fill="#2E1065" opacity="0.4" />
            <rect x="26" y="15" width="34" height="21" rx="4" fill="#2E1065" opacity="0.4" />
            <rect x="26" y="13" width="34" height="21" rx="4" fill={`url(#${main})`} stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
            <path d="M26.6 23.4H59.4" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1" />
            <rect x="36.4" y="16.6" width="17" height="3.2" rx="1.6" fill="#1E1B4B" fillOpacity="0.55" />
            <rect x="36.4" y="27" width="17" height="3.2" rx="1.6" fill="#1E1B4B" fillOpacity="0.55" />
            <circle cx="31" cy="18.2" r="1.4" fill="#F5F3FF" />
            <circle cx="30.6" cy="21.6" r="0.9" fill="#F5F3FF" opacity="0.6" />
            <circle cx="31" cy="28.6" r="1.4" fill="#F5F3FF" opacity="0.75" />
            <circle cx="30.6" cy="32" r="0.9" fill="#F5F3FF" opacity="0.45" />
            <path d="M19 42v13.4c0 3.2 6.7 5.8 15 5.8s15-2.6 15-5.8V42z" fill={`url(#${accent})`} />
            <ellipse cx="34" cy="42" rx="15" ry="5.4" fill="#EDE9FE" />
            <ellipse cx="34" cy="42" rx="8.4" ry="2.6" fill="#A78BFA" opacity="0.55" />
            <path d="M19.4 48c0 3.1 6.6 5.6 14.6 5.6s14.6-2.5 14.6-5.6M19.4 53.8c0 3.1 6.6 5.6 14.6 5.6s14.6-2.5 14.6-5.6" fill="none" stroke="#2E1065" strokeOpacity="0.35" strokeWidth="1.2" />
            <path d="M22.4 44c1.6-1.4 5-2.4 9-2.6" fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.4" strokeLinecap="round" />
          </>
        );

      // 3 - Muntaha Bano: API and network integration
      case 3:
        return (
          <>
            <g stroke="#C7D2FE" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round">
              <path d="M40 31V19M46 33.4l10-5.6M46 46.6l10 5.6M40 49v12M34 46.6l-10 5.6M34 33.4l-9.6-5.4" />
            </g>
            <path d="M40 27.6 51 34v12.6l-11 6.4-11-6.4V34z" fill="#2E1065" opacity="0.45" transform="translate(0 1.6)" />
            <path d="M40 26.6 51 33v12.6l-11 6.4-11-6.4V33z" fill={`url(#${main})`} stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
            <path d="M40 31.8 46.6 35.6v8.2l-6.6 3.8-6.6-3.8v-8.2z" fill="#0B1020" fillOpacity="0.45" />
            <circle cx="40" cy="39.8" r="3.8" fill="#F5F3FF" />
            <circle cx="40" cy="39.8" r="1.6" fill="#7C3AED" />
            {[
              [40, 15, 4.2],
              [61, 27.4, 3.9],
              [61, 52.6, 3.9],
              [40, 65, 4.2],
              [19, 52.6, 3.9],
              [19, 27.4, 3.9],
            ].map(([cx, cy, r], i) => (
              <g key={i}>
                <circle cx={cx} cy={cy + 1.2} r={r} fill="#2E1065" opacity="0.4" />
                <circle cx={cx} cy={cy} r={r} fill={`url(#${accent})`} stroke="#EDE9FE" strokeOpacity="0.5" strokeWidth="1" />
                <circle cx={cx} cy={cy} r={r * 0.36} fill="#F5F3FF" opacity="0.9" />
              </g>
            ))}
          </>
        );

      // 4 - Muhammad Hassan: code editor
      case 4:
        return (
          <>
            <rect x="12" y="16.4" width="54" height="42" rx="8" fill="#2E1065" opacity="0.4" />
            <rect x="12" y="14" width="54" height="42" rx="8" fill={`url(#${main})`} stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
            <circle cx="18.6" cy="20.2" r="1.3" fill="#F5F3FF" opacity="0.9" />
            <circle cx="22.6" cy="20.2" r="1.3" fill="#F5F3FF" opacity="0.55" />
            <circle cx="26.6" cy="20.2" r="1.3" fill="#F5F3FF" opacity="0.35" />
            <path d="M12.6 25.2H65.4" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1" />
            <rect x="15.6" y="28.4" width="46.8" height="24" rx="4.6" fill="#0B1020" fillOpacity="0.55" />
            <rect x="19.4" y="32.2" width="3" height="2.2" rx="1" fill="#C4B5FD" opacity="0.8" />
            <rect x="25" y="32.2" width="17" height="2.2" rx="1.1" fill="#EDE9FE" opacity="0.9" />
            <rect x="19.4" y="37.2" width="3" height="2.2" rx="1" fill="#C4B5FD" opacity="0.65" />
            <rect x="25" y="37.2" width="11" height="2.2" rx="1.1" fill="#C4B5FD" opacity="0.95" />
            <rect x="38.4" y="37.2" width="9" height="2.2" rx="1.1" fill="#EDE9FE" opacity="0.6" />
            <rect x="19.4" y="42.2" width="3" height="2.2" rx="1" fill="#C4B5FD" opacity="0.5" />
            <rect x="25" y="42.2" width="19" height="2.2" rx="1.1" fill="#A5B4FC" opacity="0.9" />
            <rect x="19.4" y="47.2" width="3" height="2.2" rx="1" fill="#C4B5FD" opacity="0.4" />
            <rect x="25" y="47.2" width="8" height="2.2" rx="1.1" fill="#C4B5FD" opacity="0.8" />
            <rect x="35.4" y="46.8" width="1.8" height="3.2" rx="0.6" fill="#F5F3FF" />
          </>
        );

      // 5 - Maryam Shaikh: presentation and research
      default:
        return (
          <>
            <ellipse cx="40" cy="60" rx="16" ry="3.4" fill="#2E1065" opacity="0.35" />
            <rect x="13" y="17.4" width="46" height="32" rx="6" fill="#2E1065" opacity="0.42" />
            <rect x="13" y="15" width="46" height="32" rx="6" fill={`url(#${main})`} stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
            <rect x="16.4" y="18.4" width="39.2" height="25.2" rx="4" fill="#0B1020" fillOpacity="0.5" />
            <path d="M21.4 38.8H49" stroke="#C7D2FE" strokeOpacity="0.4" strokeWidth="1.1" strokeLinecap="round" />
            <rect x="22.6" y="32.4" width="4.6" height="6.2" rx="1.3" fill="#EDE9FE" opacity="0.9" />
            <rect x="29.8" y="28" width="4.6" height="10.6" rx="1.3" fill="#C4B5FD" opacity="0.95" />
            <rect x="37" y="24.8" width="4.6" height="13.8" rx="1.3" fill="#F5F3FF" />
            <path d="M22.2 30.6 31.4 25.4 36.6 27.4 46.6 21.6" fill="none" stroke="#DDD6FE" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M42.8 21.2 47 21.4 46.4 25.4" fill="none" stroke="#DDD6FE" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="38.2" y="46.6" width="3.6" height="9" rx="1.4" fill={`url(#${accent})`} />
            <ellipse cx="40" cy="56.6" rx="12" ry="3.2" fill="#2E1065" opacity="0.55" />
            <ellipse cx="40" cy="55.6" rx="11" ry="2.6" fill={`url(#${accent})`} />
            <circle cx="55.4" cy="50.4" r="8.4" fill="#2E1065" opacity="0.45" />
            <circle cx="53.8" cy="48.4" r="8.4" fill={`url(#${accent})`} stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.2" />
            <circle cx="53.8" cy="48.4" r="5" fill="#FFFFFF" opacity="0.2" stroke="#EDE9FE" strokeOpacity="0.5" strokeWidth="0.9" />
            <path d="M51 47.6c.6-1.4 1.9-2.2 3.6-2.3" fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />
            <path d="M59.9 54.7 65 59.8" stroke="#2E1065" strokeOpacity="0.5" strokeWidth="3.6" strokeLinecap="round" />
            <path d="M59.6 54.2 64.6 59.4" stroke="#EDE9FE" strokeWidth="2.6" strokeLinecap="round" />
          </>
        );
    }
  })();

  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      role="img"
      aria-label={`Role icon for ${NAMES[idx]}`}
    >
      {defs}
      {icon}
    </svg>
  );
}
