import type { CrumbMood } from '../../data/types';

interface MrCrumbSvgProps {
  mood?: CrumbMood;
  className?: string;
}

export function MrCrumbSvg({ mood = 'sleepy', className = 'w-28 h-28' }: MrCrumbSvgProps) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={`Mr. Crumb looking ${mood}`}
    >
      {/* Subtle warm desk shadow */}
      <ellipse cx="70" cy="126" rx="38" ry="6" fill="#0B0907" fillOpacity="0.45" />

      {/* Pigeon feet */}
      <path d="M58 114 L54 124 M58 114 L62 124 M82 114 L78 124 M82 114 L86 124" stroke="#C87A53" strokeWidth="3" strokeLinecap="round" />

      {/* Plump pigeon body */}
      <path
        d="M36 86 C34 62 50 48 70 48 C92 48 108 64 106 88 C105 106 90 116 70 116 C50 116 37 104 36 86 Z"
        fill="#7E8791"
        stroke="#231D18"
        strokeWidth="2.5"
      />

      {/* Neck sheen */}
      <path
        d="M54 54 C62 49 78 49 86 54 C84 62 78 65 70 65 C62 65 56 62 54 54 Z"
        fill="#52A67E"
        fillOpacity="0.45"
      />

      {/* Left wing (salutes slightly when proud) */}
      {mood === 'proud' ? (
        <path
          d="M42 74 C24 62 18 46 28 38 C36 33 48 48 52 66 Z"
          fill="#67707A"
          stroke="#231D18"
          strokeWidth="2.5"
        />
      ) : (
        <path
          d="M40 72 C32 82 36 102 52 104 C56 92 54 78 40 72 Z"
          fill="#67707A"
          stroke="#231D18"
          strokeWidth="2.5"
        />
      )}

      {/* Right wing */}
      <path
        d="M98 72 C108 82 104 102 88 104 C84 92 86 78 98 72 Z"
        fill="#67707A"
        stroke="#231D18"
        strokeWidth="2.5"
      />

      {/* Head */}
      <circle cx="70" cy="40" r="21" fill="#8C96A1" stroke="#231D18" strokeWidth="2.5" />

      {/* Tiny clerk cap / tuft */}
      <path d="M62 21 C66 14 74 14 77 20" stroke="#231D18" strokeWidth="2.5" strokeLinecap="round" />

      {/* Eyes */}
      <g className="animate-pigeon-blink">
        {mood === 'sleepy' && (
          <>
            <circle cx="61" cy="38" r="4.5" fill="#F4ECD8" stroke="#231D18" strokeWidth="1.8" />
            <path d="M56 37 L66 37" stroke="#231D18" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="61" cy="39" r="1.6" fill="#231D18" />

            <circle cx="79" cy="38" r="4.5" fill="#F4ECD8" stroke="#231D18" strokeWidth="1.8" />
            <path d="M74 37 L84 37" stroke="#231D18" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="79" cy="39" r="1.6" fill="#231D18" />
          </>
        )}
        {mood === 'surprised' && (
          <>
            <circle cx="61" cy="37" r="5.5" fill="#F4ECD8" stroke="#231D18" strokeWidth="2" />
            <circle cx="61" cy="37" r="2.2" fill="#231D18" />
            <circle cx="79" cy="37" r="5.5" fill="#F4ECD8" stroke="#231D18" strokeWidth="2" />
            <circle cx="79" cy="37" r="2.2" fill="#231D18" />
            <path d="M55 29 Q61 25 66 28" stroke="#231D18" strokeWidth="2" strokeLinecap="round" />
            <path d="M74 28 Q79 25 85 29" stroke="#231D18" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {mood === 'proud' && (
          <>
            <path d="M56 38 Q61 33 66 38" stroke="#231D18" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M74 38 Q79 33 84 38" stroke="#231D18" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
      </g>

      {/* Beak */}
      <path d="M66 44 L74 44 L70 51 Z" fill="#D99B43" stroke="#231D18" strokeWidth="2" strokeLinejoin="round" />

      {/* Tiny brass name badge */}
      <rect x="57" y="75" width="26" height="12" rx="2.5" fill="#F4ECD8" stroke="#D99B43" strokeWidth="1.8" />
      <text
        x="70"
        y="83.5"
        textAnchor="middle"
        fill="#211B15"
        fontSize="6.5"
        fontWeight="700"
        fontFamily="monospace"
      >
        CRUMB
      </text>
    </svg>
  );
}
