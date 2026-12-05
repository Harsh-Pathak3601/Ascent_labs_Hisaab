import React from 'react';

interface LogoProps {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Logo: React.FC<LogoProps> = ({ inverted = false, size = 'md' }) => {
  const primaryText = inverted ? 'text-[#F4EEE5]' : 'text-[#352A28]';
  const accentText = inverted ? 'text-[#C58F91]' : 'text-[#702C43]';

  const strokeColor = inverted ? '#F4EEE5' : '#352A28';
  const walletFill = '#352A28';
  const claspFill = inverted ? '#C58F91' : '#702C43';
  const billBackFill = '#C58F91';
  const billFrontFill = '#E6D5BE';

  const iconSize = size === 'lg' ? 40 : size === 'sm' ? 30 : 34;
  const wordSize =
    size === 'lg'
      ? 'text-[28px]'
      : size === 'sm'
      ? 'text-[20px]'
      : 'text-[23px]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none group ${primaryText}`}>
      {/* Wallet + Fanned Cash Notes Mark */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 38 38"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 overflow-visible"
        aria-hidden="true"
      >
        {/* Back Cash Note */}
        <path
          d="M11 13L15.5 5L30.5 9.5L27.5 15"
          fill={billBackFill}
          stroke={strokeColor}
          strokeWidth="1.4"
          strokeLinejoin="round"
          className="transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:rotate-2 origin-bottom"
        />

        {/* Front Cash Note */}
        <path
          d="M7.5 14L10 7.5L26 10.5L24.5 15.5"
          fill={billFrontFill}
          stroke={strokeColor}
          strokeWidth="1.4"
          strokeLinejoin="round"
          className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5"
        />
        <circle cx="17.5" cy="11.5" r="1.4" fill={claspFill} />

        {/* Solid Leather Wallet Body */}
        <rect
          x="4.5"
          y="13.5"
          width="26.5"
          height="19"
          rx="3"
          fill={walletFill}
          stroke={strokeColor}
          strokeWidth="1.5"
        />

        {/* Wallet Fold Stitch */}
        <path
          d="M7.5 17.5H26"
          stroke="#E6D5BE"
          strokeWidth="1.1"
          strokeDasharray="2 2"
          strokeOpacity="0.5"
        />

        {/* Burgundy Clasp Flap */}
        <rect
          x="22.5"
          y="19.5"
          width="11"
          height="7"
          rx="1.8"
          fill={claspFill}
          stroke={strokeColor}
          strokeWidth="1.3"
        />
        <circle cx="26.2" cy="23" r="1.4" fill="#F4EEE5" />
      </svg>

      {/* Clean, Legible Editorial Wordmark: Hisaab */}
      <span className="relative inline-flex flex-col leading-none">
        <span
          style={{ fontFamily: '"Syne", sans-serif' }}
          className={`font-extrabold tracking-[-0.02em] ${wordSize}`}
        >
          <span className={accentText}>H</span>
          <span>isaab</span>
        </span>
        <span
          className={`h-[2px] w-full mt-0.5 origin-left transition-transform duration-300 scale-x-50 group-hover:scale-x-100 ${
            inverted ? 'bg-[#C58F91]' : 'bg-[#702C43]'
          }`}
        />
      </span>
    </span>
  );
};
