import React from 'react';

export const BrandLogo = ({ size = 'md' }) => {
  const isFooter = size === 'lg';
  const isSidebar = size === 'sm';

  return (
    <div className={`inline-flex items-center ${isSidebar ? 'gap-2' : 'gap-2.5 sm:gap-3'} group select-none min-w-0 max-w-full`}>
      {/* Transparent Gold Crown + SME Emblem */}
      <svg
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${
          isFooter
            ? 'w-11 h-11 sm:w-13 sm:h-13'
            : isSidebar
            ? 'w-8 h-8'
            : 'w-9 h-9 sm:w-11 sm:h-11'
        } shrink-0 transition-transform duration-300 group-hover:scale-105`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="smeGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>

        {/* Crown */}
        <path
          d="M24 25L21 15L31 20L40 11L49 20L59 15L56 25H24Z"
          fill="url(#smeGold)"
        />
        <rect x="24" y="26.5" width="32" height="2.5" rx="1.25" fill="url(#smeGold)" />
        <circle cx="40" cy="9.5" r="1.8" fill="#fde68a" />
        <circle cx="20.5" cy="13.5" r="1.5" fill="#fde68a" />
        <circle cx="59.5" cy="13.5" r="1.5" fill="#fde68a" />

        {/* Sparkles */}
        <path d="M16 33L17.2 35.8L20 37L17.2 38.2L16 41L14.8 38.2L12 37L14.8 35.8L16 33Z" fill="#fde68a" />
        <path d="M64 33L65.2 35.8L68 37L65.2 38.2L64 41L62.8 38.2L60 37L62.8 35.8L64 33Z" fill="#fde68a" />

        {/* SME Monogram */}
        <text
          x="40"
          y="56"
          textAnchor="middle"
          fill="url(#smeGold)"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="700"
          fontSize="26"
          letterSpacing="-1.5"
        >
          SME
        </text>

        {/* Lotus Base Flourish */}
        <path
          d="M18 59C25 65 34 67 40 67C46 67 55 65 62 59C54 62 46 63 40 63C34 63 26 62 18 59Z"
          fill="url(#smeGold)"
          opacity="0.9"
        />
        <path
          d="M27 66C32 69.5 37 70.5 40 72C43 70.5 48 69.5 53 66C48 67.5 44 68 40 68C36 68 32 67.5 27 66Z"
          fill="url(#smeGold)"
          opacity="0.75"
        />
      </svg>

      {/* Brand Text */}
      <div className="flex flex-col leading-none min-w-0">
        <span
          className={`font-serif font-bold uppercase text-amber-300 group-hover:text-amber-200 transition-colors ${
            isFooter
              ? 'text-sm sm:text-base tracking-wider whitespace-nowrap'
              : isSidebar
              ? 'text-[11px] sm:text-xs tracking-wide leading-tight whitespace-nowrap'
              : 'text-xs sm:text-sm md:text-base tracking-wider whitespace-nowrap'
          }`}
        >
          SHREE MANGALAM EVENT
        </span>
        <span
          className={`uppercase text-amber-200/65 mt-1 ${
            isFooter
              ? 'text-[9px] sm:text-[10px] tracking-[0.16em] whitespace-nowrap'
              : isSidebar
              ? 'text-[6.5px] sm:text-[7px] tracking-[0.06em] leading-tight whitespace-nowrap'
              : 'text-[7px] sm:text-[8px] md:text-[9px] tracking-[0.16em] whitespace-nowrap'
          }`}
        >
          MAKING EVERY CELEBRATION SPECIAL
        </span>
      </div>
    </div>
  );
};
