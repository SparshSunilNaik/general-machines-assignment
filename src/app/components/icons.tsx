/** Minimal stroke icon set (16 px grid, 1.5 px stroke). Decorative unless a title is given. */
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number; title?: string };

function base({ size = 16, title, ...rest }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': title ? undefined : true,
    role: title ? 'img' : undefined,
    ...rest,
  };
}

export const IconCheck = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
export const IconX = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);
export const IconAlert = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M8 2.2l6.3 11H1.7z" />
    <path d="M8 6.5v3M8 11.6v.1" />
  </svg>
);
export const IconQuestion = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6 6.2a2 2 0 113 1.7c-.6.4-1 .8-1 1.6M8 11.6v.1" />
  </svg>
);
export const IconMinus = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4.5 8h7" />
  </svg>
);
export const IconInfo = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="8" cy="8" r="6.2" />
    <path d="M8 7.3v3.6M8 5.1v.1" />
  </svg>
);
export const IconChevron = (p: IconProps) => (
  <svg {...base(p)} className={['chev', p.className].filter(Boolean).join(' ')}>
    <path d="M6 3.5L10.5 8 6 12.5" />
  </svg>
);
export const IconExternal = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 3h4v4M13 3L7.5 8.5M11.5 9.5V13H3V4.5h3.5" />
  </svg>
);
export const IconPencil = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M10.5 2.8l2.7 2.7-7.7 7.7H2.8v-2.7z" />
  </svg>
);
export const IconReset = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M2.8 7.5A5.2 5.2 0 1 1 4.3 11.6" />
    <path d="M2.5 3.8v3.9h3.9" />
  </svg>
);
export const IconLayers = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M8 2l6 3.2-6 3.2-6-3.2z" />
    <path d="M2 8.2l6 3.2 6-3.2M2 11l6 3 6-3" />
  </svg>
);
export const IconCube = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M8 1.8l5.5 3v6.4L8 14.2l-5.5-3V4.8z" />
    <path d="M2.5 4.8L8 7.8l5.5-3M8 7.8v6.4" />
  </svg>
);
export const IconBuilding = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3 14V3.5L8.5 2v12M8.5 5.5H13V14M1.8 14h12.4" />
    <path d="M5 5.5v.1M5 8v.1M5 10.5v.1M10.8 8v.1M10.8 10.5v.1" />
  </svg>
);
export const IconZone = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M2 3.5l4-1.5 4 1.5 4-1.5v10.5l-4 1.5-4-1.5-4 1.5z" />
    <path d="M6 2v10.5M10 3.5V14" />
  </svg>
);
export const IconGlobe = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="8" cy="8" r="6" />
    <path d="M2 8h12M8 2c1.8 1.8 1.8 10.2 0 12M8 2c-1.8 1.8-1.8 10.2 0 12" />
  </svg>
);
export const IconTarget = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M2 5.5V2h3.5M10.5 2H14v3.5M14 10.5V14h-3.5M5.5 14H2v-3.5" />
  </svg>
);
export const IconEye = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z" />
    <circle cx="8" cy="8" r="1.8" />
  </svg>
);
export const IconPanel = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
    <path d="M10 2.5v11" />
  </svg>
);
export const IconRoad = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4.5 14L6 2M11.5 14L10 2M8 3v1.5M8 7v2M8 11.5V13" />
  </svg>
);
export const IconBook = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M2.5 3h4A1.5 1.5 0 0 1 8 4.5V14a1.5 1.5 0 0 0-1.5-1.5h-4zM13.5 3h-4A1.5 1.5 0 0 0 8 4.5V14a1.5 1.5 0 0 1 1.5-1.5h4z" />
  </svg>
);
export const IconSpark = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M8 1.8v3M8 11.2v3M1.8 8h3M11.2 8h3M3.6 3.6l2.1 2.1M10.3 10.3l2.1 2.1M3.6 12.4l2.1-2.1M10.3 5.7l2.1-2.1" />
  </svg>
);

export function Logo() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M2.5 15.5V7l4-2.5v11M6.5 15.5V4.5L11 2v13.5M11 15.5V6.5l4.5 2.2v6.8" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M1.5 15.5h15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
