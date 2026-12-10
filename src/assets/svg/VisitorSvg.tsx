interface VisitorSvgProps {
  visitorId: 'retired_superhero' | 'polite_ghost';
  className?: string;
}

export function VisitorSvg({ visitorId, className = 'w-28 h-28' }: VisitorSvgProps) {
  if (visitorId === 'retired_superhero') {
    return (
      <svg
        viewBox="0 0 140 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        role="img"
        aria-label="The Retired Superhero holding a yarn bag"
      >
        <ellipse cx="70" cy="126" rx="36" ry="6" fill="#0B0907" fillOpacity="0.4" />
        {/* Slumped red cape */}
        <path d="M44 58 L26 116 L58 112 L84 112 L114 116 L96 58 Z" fill="#9E3B33" stroke="#231D18" strokeWidth="2.5" />
        {/* Cosy sweater torso */}
        <rect x="48" y="56" width="44" height="54" rx="14" fill="#3B5C6E" stroke="#231D18" strokeWidth="2.5" />
        {/* Tired face */}
        <circle cx="70" cy="36" r="18" fill="#E8C6A8" stroke="#231D18" strokeWidth="2.5" />
        {/* Domino mask */}
        <path d="M54 32 C60 28 80 28 86 32 L84 40 C78 38 62 38 56 40 Z" fill="#2A323B" />
        <circle cx="63" cy="35" r="2.2" fill="#F4ECD8" />
        <circle cx="77" cy="35" r="2.2" fill="#F4ECD8" />
        <path d="M64 46 Q70 44 76 46" stroke="#231D18" strokeWidth="2" strokeLinecap="round" />
        {/* Yarn bag with knitting needles */}
        <circle cx="102" cy="96" r="13" fill="#D99B43" stroke="#231D18" strokeWidth="2" />
        <path d="M94 92 Q102 100 110 92" stroke="#F4ECD8" strokeWidth="1.8" />
        <line x1="92" y1="78" x2="108" y2="96" stroke="#EAE0C8" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="112" y1="78" x2="96" y2="96" stroke="#EAE0C8" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="The Polite Ghost hovering with a palette"
    >
      <ellipse cx="70" cy="126" rx="28" ry="5" fill="#52B788" fillOpacity="0.2" />
      {/* Translucent ghost silhouette */}
      <path
        d="M42 74 C42 40 54 24 70 24 C86 24 98 40 98 74 L98 112 C92 106 86 114 80 108 C74 102 68 114 62 108 C56 102 48 114 42 110 Z"
        fill="#DCE8E2"
        fillOpacity="0.88"
        stroke="#2E7D5B"
        strokeWidth="2.2"
      />
      {/* Polite bow tie */}
      <path d="M62 66 L70 70 L62 74 Z M78 66 L70 70 L78 74 Z" fill="#D99B43" stroke="#231D18" strokeWidth="1.5" />
      {/* Gentle eyes */}
      <circle cx="61" cy="46" r="3" fill="#231D18" />
      <circle cx="79" cy="46" r="3" fill="#231D18" />
      <path d="M65 55 Q70 59 75 55" stroke="#231D18" strokeWidth="2" strokeLinecap="round" />
      {/* Floating palette */}
      <ellipse cx="105" cy="84" rx="14" ry="10" fill="#E3C89E" stroke="#231D18" strokeWidth="2" />
      <circle cx="100" cy="82" r="2.5" fill="#B54135" />
      <circle cx="108" cy="80" r="2.5" fill="#52A67E" />
      <circle cx="109" cy="88" r="2.5" fill="#D99B43" />
    </svg>
  );
}
