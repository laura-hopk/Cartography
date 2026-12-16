import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 28,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="14" fill="#18181D" />
      <rect
        x="3.5"
        y="3.5"
        width="57"
        height="57"
        rx="11"
        stroke="#C8923A"
        strokeOpacity="0.6"
        strokeWidth="1.5"
      />
      <circle
        cx="32"
        cy="32"
        r="21"
        stroke="#C8923A"
        strokeOpacity="0.35"
        strokeWidth="1.2"
        strokeDasharray="2.5 2.5"
      />
      <circle
        cx="32"
        cy="32"
        r="14.5"
        stroke="#C8923A"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      {/* Diagonal minor compass needles */}
      <path d="M32 32L20.5 20.5L28 29.5Z" fill="#C8923A" fillOpacity="0.85" />
      <path d="M32 32L43.5 20.5L34.5 28Z" fill="#EFE7D6" fillOpacity="0.7" />
      <path d="M32 32L43.5 43.5L36 34.5Z" fill="#C8923A" fillOpacity="0.85" />
      <path d="M32 32L20.5 43.5L29.5 36Z" fill="#EFE7D6" fillOpacity="0.7" />
      {/* Cardinal 4-point engraved compass rose (light/dark split facets) */}
      {/* North */}
      <path d="M32 8L36.5 27.5L32 32Z" fill="#F4EDE0" />
      <path d="M32 8L27.5 27.5L32 32Z" fill="#C8923A" />
      {/* South */}
      <path d="M32 56L27.5 36.5L32 32Z" fill="#F4EDE0" />
      <path d="M32 56L36.5 36.5L32 32Z" fill="#C8923A" />
      {/* East */}
      <path d="M56 32L36.5 36.5L32 32Z" fill="#F4EDE0" />
      <path d="M56 32L36.5 27.5L32 32Z" fill="#C8923A" />
      {/* West */}
      <path d="M8 32L27.5 27.5L32 32Z" fill="#F4EDE0" />
      <path d="M8 32L27.5 36.5L32 32Z" fill="#C8923A" />
      {/* Center brass rivet */}
      <circle cx="32" cy="32" r="4.2" fill="#18181D" stroke="#C8923A" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="1.5" fill="#F4EDE0" />
    </svg>
  );
};
