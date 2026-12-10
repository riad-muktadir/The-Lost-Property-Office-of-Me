import type { ShelfEntry } from '../../data/types';
import { MrCrumbSvg } from './MrCrumbSvg';

interface OfficeBuildingSvgProps {
  entries: ShelfEntry[];
  compassWords: [string, string, string] | null;
  equippedDecorationIds?: string[];
  className?: string;
}

export function OfficeHeaderLamp({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g className="animate-lamp-sway">
        <line x1="60" y1="0" x2="60" y2="24" stroke="#C5A25D" strokeWidth="3" />
        <path
          d="M30 40 C34 23 86 23 90 40 Z"
          fill="#2E7D5B"
          stroke="#182B22"
          strokeWidth="2.2"
        />
        <ellipse cx="60" cy="40" rx="28" ry="4" fill="#F5E5B8" />
        <path d="M33 41 L14 72 L106 72 L87 41 Z" fill="#52B788" fillOpacity="0.14" />
      </g>
    </svg>
  );
}

export function OfficeBuildingSvg({
  entries,
  compassWords,
  equippedDecorationIds = [],
  className = 'w-full h-auto',
}: OfficeBuildingSvgProps) {
  const reclaimedCount = entries.filter((e) => e.decision === 'take_home').length;
  const releasedCount = entries.filter((e) => e.decision === 'release').length;
  const visitedCount = entries.filter((e) => e.decision === 'visit').length;
  const keptCount = entries.filter((e) => e.decision === 'keep').length;

  const litWindows = Math.min(12, reclaimedCount + (compassWords ? 3 : 0));
  const lanternCount = Math.min(8, releasedCount);
  const plaqueCount = Math.min(6, visitedCount);

  return (
    <svg
      viewBox="0 0 580 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={`The Growing Office facade: ${reclaimedCount} lit windows, ${releasedCount} paper lanterns, ${visitedCount} brass plaques, ${keptCount} shelved items`}
    >
      <defs>
        <linearGradient id="skyNight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0D101A" />
          <stop offset="65%" stopColor="#171A24" />
          <stop offset="100%" stopColor="#231E1B" />
        </linearGradient>
        <linearGradient id="skyDay" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CFDDE0" />
          <stop offset="65%" stopColor="#E6E1D3" />
          <stop offset="100%" stopColor="#EFE4CF" />
        </linearGradient>
        <radialGradient id="windowGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFD98A" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#D99136" stopOpacity="0.1" />
        </radialGradient>
        <radialGradient id="lanternHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F4B254" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F4B254" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sky canvas adapts cleanly between Light (Normal) and Dark (Night) modes */}
      <rect width="580" height="320" rx="16" className="fill-[url(#skyDay)] dark:fill-[url(#skyNight)]" />

      {/* Distant horizon hills */}
      <path
        d="M0 264 Q130 236 270 260 T580 252 L580 320 L0 320 Z"
        className="fill-[#D6CCB8] dark:fill-[#1A1614]"
      />

      {/* Stars in Dark Mode */}
      <g className="opacity-0 dark:opacity-100 transition-opacity duration-500">
        <circle cx="52" cy="44" r="1.6" fill="#F4ECD8" fillOpacity="0.7" />
        <circle cx="104" cy="28" r="1.2" fill="#F4ECD8" fillOpacity="0.5" />
        <circle cx="182" cy="36" r="1.4" fill="#F4ECD8" fillOpacity="0.55" />
        <circle cx="408" cy="26" r="1.5" fill="#F4ECD8" fillOpacity="0.6" />
        <circle cx="476" cy="46" r="1.7" fill="#F4ECD8" fillOpacity="0.7" />
        <circle cx="534" cy="70" r="1.2" fill="#F4ECD8" fillOpacity="0.5" />
        {/* Crescent Moon */}
        <path
          d="M64 68 A18 18 0 1 0 82 50 A14 14 0 1 1 64 68 Z"
          fill="#F4ECD8"
          fillOpacity="0.78"
        />
      </g>

      {/* Soft drifting clouds */}
      <g className="animate-cloud-drift opacity-65 dark:opacity-20">
        <path
          d="M90 88 C90 80 100 76 108 80 C114 73 128 74 132 82 C139 82 144 88 140 93 L92 93 Z"
          className="fill-[#FFFDF7] dark:fill-[#9AA5B8]"
        />
        <path
          d="M440 76 C440 68 450 64 458 68 C464 61 478 62 482 70 C489 70 494 76 490 81 L442 81 Z"
          className="fill-[#FFFDF7] dark:fill-[#9AA5B8]"
        />
      </g>

      {/* Floating paper lanterns for released items */}
      {Array.from({ length: lanternCount }).map((_, idx) => {
        const positions = [
          [76, 134],
          [116, 86],
          [462, 92],
          [512, 136],
          [154, 48],
          [424, 52],
          [46, 186],
          [536, 188],
        ];
        const [lx, ly] = positions[idx % positions.length];
        return (
          <g
            key={`lantern-${idx}`}
            className="animate-lantern-float"
            style={{ animationDelay: `${idx * 0.45}s` }}
          >
            <circle cx={lx} cy={ly} r="22" fill="url(#lanternHalo)" />
            <ellipse
              cx={lx}
              cy={ly}
              rx="8"
              ry="11"
              fill="#EE9E3E"
              stroke="#231D18"
              strokeWidth="1.6"
            />
            <ellipse cx={lx} cy={ly} rx="3.5" ry="9" fill="#FBE1A6" fillOpacity="0.55" />
            <rect x={lx - 4} y={ly - 12} width="8" height="2.5" rx="1" fill="#46372A" />
            <line x1={lx} y1={ly + 11} x2={lx} y2={ly + 17} stroke="#D99B43" strokeWidth="1.4" />
          </g>
        );
      })}

      {/* Main Office Building Structure */}
      <rect
        x="148"
        y="72"
        width="284"
        height="214"
        rx="5"
        className="fill-[#E7DCC7] dark:fill-[#26201B] stroke-[#9C8B72] dark:stroke-[#463A30]"
        strokeWidth="2.5"
      />
      {/* Subtle architectural brick courses */}
      <line x1="152" y1="126" x2="428" y2="126" className="stroke-[#D0C1A7] dark:stroke-[#332A23]" strokeWidth="1.5" />
      <line x1="152" y1="176" x2="428" y2="176" className="stroke-[#D0C1A7] dark:stroke-[#332A23]" strokeWidth="1.5" />
      <line x1="152" y1="226" x2="428" y2="226" className="stroke-[#D0C1A7] dark:stroke-[#332A23]" strokeWidth="1.5" />

      {/* Pitched Roof & Gables */}
      <path
        d="M134 74 L290 28 L446 74 Z"
        className="fill-[#5A4E44] dark:fill-[#2F2721] stroke-[#3B3128] dark:stroke-[#4A3D33]"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Chimney */}
      <rect
        x="368"
        y="34"
        width="20"
        height="28"
        rx="2"
        className="fill-[#7D6C5D] dark:fill-[#382F28] stroke-[#3B3128]"
        strokeWidth="2"
      />

      {/* Roof Brass Clock */}
      <circle cx="290" cy="54" r="12" fill="#F4ECD8" stroke="#C78A32" strokeWidth="2.4" />
      <path d="M290 54 L290 47 M290 54 L296 56" stroke="#211B15" strokeWidth="1.9" strokeLinecap="round" />

      {/* 12 Office Windows (4 cols x 3 rows) */}
      {Array.from({ length: 12 }).map((_, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const wx = 176 + col * 58;
        const wy = 88 + row * 46;
        const isLit = i < litWindows;
        return (
          <g key={`win-${i}`}>
            {isLit && (
              <rect
                x={wx - 6}
                y={wy - 6}
                width="48"
                height="40"
                rx="7"
                fill="url(#windowGlow)"
                className="animate-window-breathe"
                style={{ animationDelay: `${(i % 4) * 0.5}s` }}
              />
            )}
            <path
              d={`M${wx} ${wy + 10} C${wx} ${wy} ${wx + 36} ${wy} ${wx + 36} ${wy + 10} L${wx + 36} ${wy + 30} L${wx} ${wy + 30} Z`}
              fill={isLit ? '#F3B958' : '#2C2724'}
              className="stroke-[#6D5B49] dark:stroke-[#4B3E33] transition-colors duration-500"
              strokeWidth="2"
            />
            {isLit && (
              <path
                d={`M${wx + 5} ${wy + 29} L${wx + 12} ${wy + 20} L${wx + 24} ${wy + 20} L${wx + 31} ${wy + 29} Z`}
                fill="#D4842A"
                fillOpacity="0.4"
              />
            )}
            <line x1={wx + 18} y1={wy + 3} x2={wx + 18} y2={wy + 30} stroke="#2A221C" strokeWidth="1.5" />
            <line x1={wx} y1={wy + 17} x2={wx + 36} y2={wy + 17} stroke="#2A221C" strokeWidth="1.5" />
            {/* Window sill */}
            <rect x={wx - 2} y={wy + 30} width="40" height="3.5" rx="1" className="fill-[#9C8B72] dark:fill-[#463A30]" />
          </g>
        );
      })}

      {/* Arched Front Entrance + Glowing Green Desk Porch Lamp */}
      <path
        d="M262 286 L262 246 C262 228 318 228 318 246 L318 286 Z"
        fill="#4A3627"
        stroke="#2A1F17"
        strokeWidth="2.2"
      />
      <circle cx="308" cy="264" r="2.6" fill="#D99B43" />
      <circle cx="290" cy="222" r="16" fill="#52B788" fillOpacity="0.24" />
      <circle cx="290" cy="222" r="5.5" fill="#52B788" stroke="#182B22" strokeWidth="1.5" />

      {/* Brass Plaques Mounted Along Stone Plinth for Visited Items */}
      {Array.from({ length: plaqueCount }).map((_, idx) => {
        const px = idx < 3 ? 168 + idx * 28 : 338 + (idx - 3) * 28;
        return (
          <g key={`plaque-${idx}`}>
            <rect
              x={px}
              y="256"
              width="20"
              height="12"
              rx="2"
              fill="#D99B43"
              stroke="#3B2B1B"
              strokeWidth="1.4"
            />
            <line x1={px + 4} y1="262" x2={px + 16} y2="262" stroke="#573E1C" strokeWidth="1.5" />
          </g>
        );
      })}

      {/* Engraved Brass Compass Crest (Night 23) */}
      {compassWords && (
        <g>
          <rect
            x="170"
            y="233"
            width="82"
            height="17"
            rx="3.5"
            fill="#246A4D"
            stroke="#D99B43"
            strokeWidth="1.2"
          />
          <text
            x="211"
            y="244"
            textAnchor="middle"
            fill="#FFFDF7"
            fontSize="7.5"
            fontFamily="serif"
          >
            {compassWords.join(' · ').slice(0, 22)}
          </text>
        </g>
      )}

      {/* Unlocked Desk Ornaments displayed along the office cornice / stoop */}
      {equippedDecorationIds.slice(0, 3).map((decorId, idx) => {
        const ox = idx === 0 ? 116 : idx === 1 ? 452 : 344;
        const oy = idx === 2 ? 274 : 276;
        return (
          <g key={`decor-${decorId}`}>
            <rect
              x={ox - 10}
              y={oy}
              width="20"
              height="10"
              rx="2"
              className="fill-[#8E7B64] dark:fill-[#382F28]"
            />
            {decorId === 'decor_clockwork_robin' && (
              <g>
                <ellipse cx={ox} cy={oy - 5} rx="6" ry="4.5" fill="#D99B43" stroke="#3B2B1B" strokeWidth="1.2" />
                <circle cx={ox + 5} cy={oy - 9} r="3" fill="#E8B86D" stroke="#3B2B1B" strokeWidth="1" />
              </g>
            )}
            {decorId === 'decor_amber_inkwell' && (
              <g>
                <rect x={ox - 5} y={oy - 9} width="10" height="9" rx="2" fill="#D99B43" stroke="#4D3514" strokeWidth="1.2" />
                <line x1={ox} y1={oy - 9} x2={ox + 5} y2={oy - 16} stroke="#FFFDF5" strokeWidth="1.4" />
              </g>
            )}
            {decorId === 'decor_pressed_lavender' && (
              <g>
                <rect x={ox - 4} y={oy - 8} width="8" height="8" rx="1.5" fill="#DCE8EC" stroke="#5C6E74" strokeWidth="1" />
                <line x1={ox - 1} y1={oy - 8} x2={ox - 3} y2={oy - 15} stroke="#537A5A" strokeWidth="1.2" />
                <circle cx={ox - 3} cy={oy - 15} r="1.8" fill="#9072B2" />
              </g>
            )}
            {decorId === 'decor_paper_crane' && (
              <path
                d={`M${ox - 7} ${oy - 4} L${ox} ${oy - 9} L${ox + 7} ${oy - 5} L${ox + 2} ${oy - 1} Z`}
                fill="#F4D38E"
                stroke="#6E4E1E"
                strokeWidth="1.1"
              />
            )}
            {decorId === 'decor_mini_lighthouse' && (
              <g>
                <path d={`M${ox - 4} ${oy} L${ox - 2} ${oy - 13} L${ox + 2} ${oy - 13} L${ox + 4} ${oy} Z`} fill="#FFFDF5" stroke="#4D3E2E" strokeWidth="1" />
                <circle cx={ox} cy={oy - 14} r="2.2" fill="#F4B254" />
              </g>
            )}
            {decorId === 'decor_starlight_compass' && (
              <g>
                <circle cx={ox} cy={oy - 7} r="6.5" fill="#E8D7B4" stroke="#6E5A42" strokeWidth="1.2" />
                <circle cx={ox} cy={oy - 7} r="2" fill="#246A4D" />
              </g>
            )}
          </g>
        );
      })}

      {/* Ground / Stone Pavement */}
      <rect
        x="20"
        y="286"
        width="540"
        height="14"
        rx="5"
        className="fill-[#BCAE95] dark:fill-[#1D1814]"
      />
    </svg>
  );
}

export function DeskChuteCorner({ showCrumb = true }: { showCrumb?: boolean }) {
  return (
    <div className="relative flex items-end justify-between gap-4 rounded-xl bg-[#EFE6D3] dark:bg-[#1D1814] border border-[#D7CAB0] dark:border-[#3B3128] px-4 py-3 overflow-hidden">
      <div className="flex items-center gap-3">
        <OfficeHeaderLamp className="w-20 h-12 shrink-0" />
        <div className="text-xs text-[#5C5144] dark:text-[#C7BBA4]">
          <p className="font-semibold text-[#211B15] dark:text-[#F4ECD8]">Parcel Chute #1</p>
          <p>Desk lamp lit · Quiet hours</p>
        </div>
      </div>
      {showCrumb && <MrCrumbSvg mood="sleepy" className="w-16 h-16 shrink-0" />}
    </div>
  );
}
