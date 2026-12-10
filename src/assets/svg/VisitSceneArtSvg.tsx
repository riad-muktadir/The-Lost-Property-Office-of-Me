import type { VisitScene } from '../../data/types';

interface VisitSceneArtSvgProps {
  artId: VisitScene['sceneArtId'];
  className?: string;
}

export function VisitSceneArtSvg({
  artId,
  className = 'w-full h-44 rounded-xl',
}: VisitSceneArtSvgProps) {
  return (
    <svg
      viewBox="0 0 400 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Illustrated memory still"
    >
      {/* Warm dusk sky/wall backdrop */}
      <rect width="400" height="180" rx="12" fill="#1D1A18" />

      {artId === 'street_dusk' && (
        <>
          <rect width="400" height="125" fill="#2A3342" />
          <rect y="125" width="400" height="55" fill="#322B24" />
          <circle cx="80" cy="48" r="18" fill="#E89A3C" fillOpacity="0.85" />
          <line x1="310" y1="36" x2="310" y2="132" stroke="#161412" strokeWidth="4" />
          <circle cx="310" cy="36" r="10" fill="#F5DF9D" />
          <circle cx="310" cy="36" r="24" fill="#F5DF9D" fillOpacity="0.16" />
          <circle cx="205" cy="138" r="10" fill="#F4ECD8" stroke="#211B15" strokeWidth="2" />
        </>
      )}

      {artId === 'crayon_city' && (
        <>
          <rect width="400" height="180" fill="#F4ECD8" />
          <rect x="44" y="64" width="66" height="92" fill="#E3C89E" stroke="#211B15" strokeWidth="2.5" />
          <rect x="122" y="42" width="76" height="114" fill="#A5C9B6" stroke="#211B15" strokeWidth="2.5" />
          <rect x="210" y="76" width="64" height="80" fill="#E2A496" stroke="#211B15" strokeWidth="2.5" />
          <rect x="288" y="54" width="68" height="102" fill="#D9B36C" stroke="#211B15" strokeWidth="2.5" />
          {/* Tiny doors */}
          <rect x="66" y="130" width="14" height="26" rx="7" fill="#5E4337" />
          <rect x="148" y="124" width="16" height="32" rx="8" fill="#5E4337" />
          <rect x="234" y="132" width="14" height="24" rx="7" fill="#5E4337" />
          <rect x="314" y="128" width="15" height="28" rx="7" fill="#5E4337" />
        </>
      )}

      {artId === 'cardamom_kitchen' && (
        <>
          <rect width="400" height="180" fill="#2A221B" />
          <rect x="44" y="24" width="110" height="86" rx="4" fill="#3B4D59" stroke="#594635" strokeWidth="4" />
          <path d="M62 40 L56 54 M92 48 L86 62 M122 36 L116 50" stroke="#A8C4D4" strokeWidth="1.5" strokeLinecap="round" />
          <rect y="124" width="400" height="56" fill="#463527" />
          <rect x="225" y="96" width="68" height="30" rx="4" fill="#C45B4D" stroke="#211B15" strokeWidth="2" />
          <path d="M248 82 Q253 72 248 64 M266 84 Q271 74 266 66" stroke="#F4ECD8" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
          <circle cx="326" cy="112" r="14" fill="#F4ECD8" stroke="#211B15" strokeWidth="2" />
        </>
      )}

      {artId === 'messy_frame' && (
        <>
          <rect width="400" height="180" fill="#25201C" />
          <rect x="52" y="132" width="46" height="24" rx="4" fill="#6E5A47" />
          <rect x="296" y="128" width="54" height="28" rx="5" fill="#4A5D6E" />
          <circle cx="90" cy="116" r="10" fill="#F4ECD8" />
          <rect x="148" y="34" width="104" height="114" rx="4" fill="#D99B43" stroke="#211B15" strokeWidth="3" />
          <rect x="160" y="46" width="80" height="90" fill="#F4ECD8" />
          <circle cx="200" cy="82" r="15" fill="#52A67E" />
          <path d="M180 120 C186 102 214 102 220 120" stroke="#211B15" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}

      {artId === 'glowing_diary' && (
        <>
          <rect width="400" height="180" fill="#171412" />
          <circle cx="200" cy="96" r="72" fill="#D99B43" fillOpacity="0.2" />
          <rect x="130" y="54" width="140" height="82" rx="6" fill="#F4ECD8" stroke="#211B15" strokeWidth="2.5" />
          <line x1="200" y1="54" x2="200" y2="136" stroke="#8B7963" strokeWidth="2" />
          <path d="M148 74 L184 74 M148 88 L180 88 M148 102 L176 102" stroke="#5C5144" strokeWidth="2" strokeLinecap="round" />
          <path d="M216 74 L252 74 M216 88 L248 88 M216 102 L242 102" stroke="#5C5144" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {artId === 'lantern_sky' && (
        <>
          <rect width="400" height="180" fill="#12141E" />
          <circle cx="66" cy="40" r="1.5" fill="#F4ECD8" />
          <circle cx="332" cy="34" r="1.5" fill="#F4ECD8" />
          <circle cx="268" cy="28" r="1.2" fill="#F4ECD8" />
          <circle cx="200" cy="86" r="38" fill="#E89A3C" fillOpacity="0.22" />
          <ellipse cx="200" cy="86" rx="18" ry="24" fill="#E89A3C" stroke="#231D18" strokeWidth="2" />
          <ellipse cx="122" cy="110" rx="10" ry="13" fill="#D99B43" fillOpacity="0.85" />
          <ellipse cx="288" cy="68" rx="9" ry="12" fill="#D99B43" fillOpacity="0.8" />
        </>
      )}

      {artId !== 'street_dusk' &&
        artId !== 'crayon_city' &&
        artId !== 'cardamom_kitchen' &&
        artId !== 'messy_frame' &&
        artId !== 'glowing_diary' &&
        artId !== 'lantern_sky' && (
          <>
            <rect width="400" height="180" fill="#1B1917" />
            <circle cx="200" cy="76" r="56" fill="#52B788" fillOpacity="0.16" />
            <path d="M168 62 C172 42 228 42 232 62 Z" fill="#2E7D5B" stroke="#141210" strokeWidth="2" />
            <rect x="132" y="114" width="136" height="36" rx="6" fill="#3B2E24" stroke="#211B15" strokeWidth="2" />
            <rect x="166" y="102" width="68" height="14" rx="2" fill="#F4ECD8" />
          </>
        )}
    </svg>
  );
}
