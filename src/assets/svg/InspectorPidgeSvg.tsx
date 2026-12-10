import type { PidgeMood } from '../../data/types';

interface InspectorPidgeSvgProps {
  mood?: PidgeMood;
  className?: string;
}

export function InspectorPidgeSvg({
  mood = 'clipboard',
  className = 'w-28 h-28',
}: InspectorPidgeSvgProps) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Inspector Pidge with spectacles and clipboard"
    >
      <ellipse cx="70" cy="126" rx="36" ry="6" fill="#0B0907" fillOpacity="0.45" />
      <path d="M60 114 L57 124 M80 114 L83 124" stroke="#B66B47" strokeWidth="3" strokeLinecap="round" />

      {/* Upright tidy pigeon coat/body */}
      <path
        d="M42 84 C42 58 54 48 70 48 C86 48 98 58 98 84 C98 106 86 116 70 116 C54 116 42 106 42 84 Z"
        fill="#5C646E"
        stroke="#231D18"
        strokeWidth="2.5"
      />
      {/* Waistcoat front */}
      <path d="M58 56 L82 56 L78 106 L62 106 Z" fill="#EAE0C8" stroke="#231D18" strokeWidth="1.8" />
      <path d="M70 56 L70 106" stroke="#231D18" strokeWidth="1.2" />

      {/* Head */}
      <circle cx="70" cy="36" r="19" fill="#6D7682" stroke="#231D18" strokeWidth="2.5" />
      {/* Inspector peaked cap */}
      <path d="M53 26 C55 16 85 16 87 26 Z" fill="#2A323B" stroke="#231D18" strokeWidth="2" />
      <path d="M49 26 L91 26" stroke="#D99B43" strokeWidth="2.5" strokeLinecap="round" />

      {/* Spectacles + stern eyes */}
      <g className="animate-pigeon-blink">
        <circle cx="62" cy="35" r="5" fill="#F4ECD8" stroke="#D99B43" strokeWidth="1.8" />
        <circle cx="78" cy="35" r="5" fill="#F4ECD8" stroke="#D99B43" strokeWidth="1.8" />
        <line x1="67" y1="35" x2="73" y2="35" stroke="#D99B43" strokeWidth="1.6" />
        <circle cx="62" cy="35" r="1.8" fill="#231D18" />
        <circle cx="78" cy="35" r="1.8" fill="#231D18" />
        {mood === 'stern' && (
          <>
            <line x1="56" y1="29" x2="66" y2="31" stroke="#231D18" strokeWidth="2" strokeLinecap="round" />
            <line x1="84" y1="29" x2="74" y2="31" stroke="#231D18" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
      </g>

      {/* Beak */}
      <path d="M67 41 L73 41 L70 48 Z" fill="#D99B43" stroke="#231D18" strokeWidth="1.8" />

      {/* Clipboard */}
      <rect x="84" y="68" width="26" height="34" rx="3" fill="#B5834B" stroke="#231D18" strokeWidth="2" />
      <rect x="88" y="74" width="18" height="24" rx="1.5" fill="#F4ECD8" />
      <rect x="92" y="65" width="10" height="5" rx="1" fill="#D99B43" stroke="#231D18" strokeWidth="1.4" />
      <line x1="91" y1="80" x2="103" y2="80" stroke="#5C5144" strokeWidth="1.5" />
      <line x1="91" y1="85" x2="103" y2="85" stroke="#5C5144" strokeWidth="1.5" />
      <line x1="91" y1="90" x2="99" y2="90" stroke="#5C5144" strokeWidth="1.5" />
    </svg>
  );
}
