import React from 'react';

function IconBase({ size = 18, className = '', children, ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function BrandMarkIcon({ size = 20, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M3 10.5L12 3.5l9 7v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5z" />
      <path d="M9.5 21v-7.5h5V21" />
    </IconBase>
  );
}

export function MapPinIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M20 10c0 5.5-8 11.5-8 11.5S4 15.5 4 10a8 8 0 1 1 16 0z" />
      <circle cx="12" cy="10" r="2.75" />
    </IconBase>
  );
}

export function SearchIcon({ size = 18, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <circle cx="11" cy="11" r="7.5" />
      <line x1="20.5" y1="20.5" x2="16.3" y2="16.3" />
    </IconBase>
  );
}

export function SlidersIcon({ size = 17, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="17" x2="20" y2="17" />
      <circle cx="9" cy="7" r="2.2" fill="var(--bg-surface)" />
      <circle cx="15" cy="17" r="2.2" fill="var(--bg-surface)" />
    </IconBase>
  );
}

export function BuildingIcon({ size = 24, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <rect x="4" y="4" width="16" height="16" rx="1.5" />
      <path d="M4 9.5h16" />
      <path d="M9.5 20v-6h5v6" />
    </IconBase>
  );
}

export function BedIcon({ size = 24, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M3 7v11" />
      <path d="M3 12.5h18v5.5" />
      <path d="M3 16h18" />
      <path d="M6.5 12.5V9.5h4.5v3" />
    </IconBase>
  );
}

export function HomeIcon({ size = 18, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M3.5 10.5L12 3.5l8.5 7v9.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-9.5z" />
      <path d="M9.5 21v-6.5h5V21" />
    </IconBase>
  );
}

export function MaximizeIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <polyline points="15 4 20 4 20 9" />
      <polyline points="9 20 4 20 4 15" />
      <line x1="20" y1="4" x2="14" y2="10" />
      <line x1="4" y1="20" x2="10" y2="14" />
    </IconBase>
  );
}

export function BathIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M4 12h16v2.5a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 14.5V12z" />
      <path d="M6.5 12V6.5a2 2 0 0 1 4 0" />
      <line x1="7" y1="19" x2="6" y2="21" />
      <line x1="17" y1="19" x2="18" y2="21" />
    </IconBase>
  );
}

export function SofaIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M5 11V7.5A1.5 1.5 0 0 1 6.5 6h11A1.5 1.5 0 0 1 19 7.5V11" />
      <path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4.5H3V13z" />
    </IconBase>
  );
}

export function LayersIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <polygon points="12 3 21 8 12 13 3 8 12 3" />
      <polyline points="3 12.5 12 17.5 21 12.5" />
      <polyline points="3 16.5 12 21.5 21 16.5" />
    </IconBase>
  );
}

export function CarIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M5 11l2-4.5h10L19 11v6.5h-2v-1.5H7v1.5H5V11z" />
      <circle cx="7.5" cy="13.5" r="1" />
      <circle cx="16.5" cy="13.5" r="1" />
    </IconBase>
  );
}

export function BriefcaseIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <rect x="3" y="7" width="18" height="13" rx="1.5" />
      <path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2" />
      <line x1="3" y1="12" x2="21" y2="12" />
    </IconBase>
  );
}

export function UsersIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <circle cx="9.5" cy="8.5" r="3" />
      <path d="M4 19.5a5.5 5.5 0 0 1 11 0" />
      <circle cx="16.5" cy="9.5" r="2.2" />
      <path d="M16 14.5a4.5 4.5 0 0 1 4 4.5" />
    </IconBase>
  );
}

export function CalendarIcon({ size = 18, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <rect x="3.5" y="4.5" width="17" height="16" rx="1.5" />
      <line x1="16" y1="2.5" x2="16" y2="6.5" />
      <line x1="8" y1="2.5" x2="8" y2="6.5" />
      <line x1="3.5" y1="10" x2="20.5" y2="10" />
    </IconBase>
  );
}

export function PhoneIcon({ size = 18, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M21 16.5v2.8a1.8 1.8 0 0 1-2 1.8 17.5 17.5 0 0 1-7.6-2.7 17 17 0 0 1-5.3-5.3A17.5 17.5 0 0 1 3.4 5.5a1.8 1.8 0 0 1 1.8-2H8a1.8 1.8 0 0 1 1.8 1.5 11.4 11.4 0 0 0 .6 2.5 1.8 1.8 0 0 1-.4 1.9l-1.2 1.2a14 14 0 0 0 5.3 5.3l1.2-1.2a1.8 1.8 0 0 1 1.9-.4 11.4 11.4 0 0 0 2.5.6 1.8 1.8 0 0 1 1.3 1.6z" />
    </IconBase>
  );
}

export function HeartIcon({ size = 17, filled = false, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path
        d="M12 20.5s-7.5-4.8-9.2-9.5C1.5 7.4 4.2 4.5 7.6 4.5c2 0 3.6 1.1 4.4 2.6.8-1.5 2.4-2.6 4.4-2.6 3.4 0 6.1 2.9 4.8 6.5-1.7 4.7-9.2 9.5-9.2 9.5z"
        fill={filled ? 'currentColor' : 'none'}
      />
    </IconBase>
  );
}

export function EditIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </IconBase>
  );
}

export function ShieldIcon({ size = 17, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M12 3l7.5 3v5.5c0 5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.5-7.5-9.5V6L12 3z" />
      <polyline points="9 12.2 11.2 14.3 15.2 10" />
    </IconBase>
  );
}

export function LockIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="1.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </IconBase>
  );
}

export function CheckCircleIcon({ size = 18, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="8.5 12.2 11 14.7 15.8 9.7" />
    </IconBase>
  );
}

export function AlertIcon({ size = 18, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="8" x2="12" y2="12.5" />
      <circle cx="12" cy="16" r="0.6" fill="currentColor" />
    </IconBase>
  );
}

export function InfoIcon({ size = 17, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="11" x2="12" y2="16" />
      <circle cx="12" cy="8" r="0.6" fill="currentColor" />
    </IconBase>
  );
}

export function GlobeIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="3.8" ry="9" />
      <line x1="3.5" y1="12" x2="20.5" y2="12" />
    </IconBase>
  );
}

export function SunIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <circle cx="12" cy="12" r="4.5" />
      <line x1="12" y1="2.5" x2="12" y2="4.5" />
      <line x1="12" y1="19.5" x2="12" y2="21.5" />
      <line x1="5.3" y1="5.3" x2="6.7" y2="6.7" />
      <line x1="17.3" y1="17.3" x2="18.7" y2="18.7" />
      <line x1="2.5" y1="12" x2="4.5" y2="12" />
      <line x1="19.5" y1="12" x2="21.5" y2="12" />
      <line x1="5.3" y1="18.7" x2="6.7" y2="17.3" />
      <line x1="17.3" y1="6.7" x2="18.7" y2="5.3" />
    </IconBase>
  );
}

export function MoonIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
    </IconBase>
  );
}

export function MenuIcon({ size = 20, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
    </IconBase>
  );
}

export function CloseIcon({ size = 18, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </IconBase>
  );
}

export function ArrowRightIcon({ size = 17, className = '' }) {
  return (
    <IconBase size={size} className={`rtl-flip-icon ${className}`}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="13 6 19 12 13 18" />
    </IconBase>
  );
}

export function ArrowLeftIcon({ size = 17, className = '' }) {
  return (
    <IconBase size={size} className={`rtl-flip-icon ${className}`}>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="11 18 5 12 11 6" />
    </IconBase>
  );
}

export function ChevronDownIcon({ size = 15, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <polyline points="6 9 12 15 18 9" />
    </IconBase>
  );
}

export function RupeeBadgeIcon({ size = 18, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M6 5h12" />
      <path d="M6 9.5h12" />
      <path d="M8.5 5a4.5 4.5 0 0 1 4.5 4.5A4.5 4.5 0 0 1 8.5 14H7l6.5 6" />
    </IconBase>
  );
}

export function LogOutIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={`rtl-flip-icon ${className}`}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </IconBase>
  );
}

export function UserIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </IconBase>
  );
}

export function PlusIcon({ size = 16, className = '' }) {
  return (
    <IconBase size={size} className={className}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </IconBase>
  );
}
