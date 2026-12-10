import type { LittleThingIllustrationId } from '../utils/apiClient';

interface LittleThingIllustrationSvgProps {
  illustrationId: LittleThingIllustrationId;
  discovered?: boolean;
  className?: string;
}

export function LittleThingIllustrationSvg({
  illustrationId,
  discovered = false,
  className = 'w-full h-full',
}: LittleThingIllustrationSvgProps) {
  const renderSubject = () => {
    switch (illustrationId) {
      case 'teddy_bear':
        return (
          <g>
            {/* Shelf plank */}
            <rect x="34" y="168" width="212" height="14" rx="3" fill="#7D5C3E" stroke="#3B2B1B" strokeWidth="2" />
            <rect x="46" y="182" width="12" height="16" fill="#5D422A" />
            <rect x="222" y="182" width="12" height="16" fill="#5D422A" />
            {/* Teddy ears */}
            <circle cx="110" cy="64" r="16" fill="#B57E4C" stroke="#3B2B1B" strokeWidth="2.2" />
            <circle cx="110" cy="64" r="8" fill="#DFB895" />
            <circle cx="170" cy="68" r="15" fill="#B57E4C" stroke="#3B2B1B" strokeWidth="2.2" />
            <circle cx="170" cy="68" r="7" fill="#DFB895" />
            {/* Teddy legs */}
            <ellipse cx="116" cy="158" rx="18" ry="12" fill="#B57E4C" stroke="#3B2B1B" strokeWidth="2.2" />
            <ellipse cx="164" cy="158" rx="18" ry="12" fill="#B57E4C" stroke="#3B2B1B" strokeWidth="2.2" />
            <ellipse cx="116" cy="158" rx="9" ry="6" fill="#DFB895" />
            <ellipse cx="164" cy="158" rx="9" ry="6" fill="#DFB895" />
            {/* Body */}
            <ellipse cx="140" cy="134" rx="32" ry="34" fill="#C48C58" stroke="#3B2B1B" strokeWidth="2.2" />
            <ellipse cx="140" cy="137" rx="19" ry="22" fill="#E6C5A3" />
            {/* Arms */}
            <ellipse cx="104" cy="126" rx="12" ry="20" transform="rotate(20 104 126)" fill="#B57E4C" stroke="#3B2B1B" strokeWidth="2.2" />
            <ellipse cx="176" cy="126" rx="12" ry="20" transform="rotate(-20 176 126)" fill="#B57E4C" stroke="#3B2B1B" strokeWidth="2.2" />
            {/* Scarf / ribbon */}
            <path d="M118 104 Q140 114 162 104 L158 113 Q140 120 122 113 Z" fill="#2E7D5B" stroke="#182B22" strokeWidth="1.6" />
            {/* Head */}
            <circle cx="140" cy="84" r="28" fill="#C48C58" stroke="#3B2B1B" strokeWidth="2.2" />
            <ellipse cx="140" cy="91" rx="14" ry="11" fill="#E6C5A3" />
            {/* Button eye + stitched eye */}
            <circle cx="129" cy="78" r="3.5" fill="#211B15" />
            <circle cx="128" cy="76.5" r="1" fill="#FFFDF7" />
            <path d="M148 75 L154 81 M154 75 L148 81" stroke="#3B2B1B" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="140" cy="87" rx="4.5" ry="3.2" fill="#3B2B1B" />
            <path d="M134 94 Q140 99 146 94" stroke="#3B2B1B" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'old_photograph':
        return (
          <g>
            {/* Wooden table shadow */}
            <ellipse cx="140" cy="176" rx="76" ry="11" fill="#3B2B1B" fillOpacity="0.16" />
            {/* Slightly tilted sepia photo */}
            <g transform="rotate(-6 140 112)">
              <rect x="74" y="46" width="132" height="132" rx="4" fill="#F4ECD8" stroke="#8C7758" strokeWidth="2.2" />
              <rect x="86" y="58" width="108" height="92" rx="2" fill="#D5C2A0" stroke="#A6906D" strokeWidth="1.4" />
              {/* Distant hills & trees in sepia */}
              <path d="M86 124 Q118 106 148 122 T194 116 L194 150 L86 150 Z" fill="#B59E7B" />
              <circle cx="174" cy="78" r="10" fill="#F2DEC0" />
              {/* Three silhouettes standing together */}
              <circle cx="118" cy="112" r="7" fill="#6E573E" />
              <path d="M108 148 L112 121 L124 121 L128 148 Z" fill="#6E573E" />
              <circle cx="140" cy="117" r="6" fill="#5D4730" />
              <path d="M132 148 L135 125 L145 125 L148 148 Z" fill="#5D4730" />
              <circle cx="161" cy="111" r="7.2" fill="#6E573E" />
              <path d="M151 148 L155 120 L167 120 L171 148 Z" fill="#6E573E" />
              {/* Fold crease */}
              <path d="M88 60 L190 146" stroke="#F8F1E1" strokeWidth="1.4" strokeDasharray="4 3" strokeOpacity="0.65" />
              {/* Handwritten margin line */}
              <path d="M102 164 Q140 160 176 164" stroke="#7A654A" strokeWidth="1.6" strokeLinecap="round" fill="none" />
            </g>
            {/* Brass paperclip */}
            <path d="M174 36 L174 58 C174 64 184 64 184 58 L184 32 C184 25 170 25 170 32 L170 50" stroke="#D99B43" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'handwritten_letter':
        return (
          <g>
            {/* Envelope underneath */}
            <rect x="66" y="76" width="148" height="96" rx="5" fill="#E3D2B2" stroke="#6E5A42" strokeWidth="2.2" />
            <path d="M66 78 L140 128 L214 78" fill="#D7C39E" stroke="#6E5A42" strokeWidth="2" />
            {/* Folded letter rising out */}
            <g transform="rotate(4 140 94)">
              <rect x="86" y="38" width="108" height="106" rx="3" fill="#FFFDF5" stroke="#8C7758" strokeWidth="2" />
              <line x1="100" y1="58" x2="152" y2="58" stroke="#8C7758" strokeWidth="1.8" strokeLinecap="round" />
              <line x1="100" y1="72" x2="178" y2="72" stroke="#5C5144" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="100" y1="84" x2="174" y2="84" stroke="#5C5144" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="100" y1="96" x2="162" y2="96" stroke="#5C5144" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="100" y1="108" x2="172" y2="108" stroke="#5C5144" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M138 124 Q152 117 166 125" stroke="#246A4D" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
            {/* Wax seal */}
            <circle cx="140" cy="132" r="14" fill="#B54135" stroke="#5E1F18" strokeWidth="2" />
            <circle cx="140" cy="132" r="8" fill="#9E3328" />
            <path d="M136 132 L140 127 L144 132 L140 137 Z" fill="#F2ACA5" />
          </g>
        );

      case 'wooden_boat':
        return (
          <g>
            {/* Soft water ripples */}
            <path d="M40 156 Q90 148 140 156 T240 156" stroke="#6E9A9E" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M62 168 Q110 162 150 168 T220 168" stroke="#6E9A9E" strokeOpacity="0.6" strokeWidth="2" fill="none" strokeLinecap="round" />
            {/* Mast & Flag */}
            <line x1="140" y1="42" x2="140" y2="128" stroke="#4D3521" strokeWidth="4" strokeLinecap="round" />
            <path d="M140 42 L164 49 L140 56 Z" fill="#C95944" />
            {/* Paper-linen sails */}
            <path d="M138 56 L92 118 L138 118 Z" fill="#FFFDF5" stroke="#8C7758" strokeWidth="2" strokeLinejoin="round" />
            <path d="M143 60 L194 118 L143 118 Z" fill="#F4E7CC" stroke="#8C7758" strokeWidth="2" strokeLinejoin="round" />
            {/* Carved wooden hull */}
            <path d="M72 126 L208 126 L186 154 L94 154 Z" fill="#9E683B" stroke="#3B2B1B" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M84 134 L196 134" stroke="#C88D55" strokeWidth="2" />
          </g>
        );

      case 'broken_toy_car':
        return (
          <g>
            {/* Ground shadow */}
            <ellipse cx="140" cy="166" rx="74" ry="10" fill="#3B2B1B" fillOpacity="0.16" />
            {/* Missing wheel resting beside */}
            <circle cx="212" cy="158" r="14" fill="#363230" stroke="#1E1B1A" strokeWidth="2" />
            <circle cx="212" cy="158" r="6" fill="#D7CAB0" />
            {/* Tilted tin car body */}
            <g transform="rotate(6 134 128)">
              <path d="M68 122 L84 92 L156 92 L176 122 L198 126 L198 148 L66 148 Z" fill="#C2513B" stroke="#3B2B1B" strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M90 98 L114 98 L114 118 L78 118 Z" fill="#DCE6E8" stroke="#3B2B1B" strokeWidth="1.6" />
              <path d="M122 98 L152 98 L166 118 L122 118 Z" fill="#DCE6E8" stroke="#3B2B1B" strokeWidth="1.6" />
              {/* Paint scratch */}
              <path d="M126 132 L144 128 L138 136" stroke="#F4ECD8" strokeWidth="1.6" fill="none" />
              {/* Attached front wheel */}
              <circle cx="94" cy="150" r="16" fill="#363230" stroke="#1E1B1A" strokeWidth="2.2" />
              <circle cx="94" cy="150" r="7" fill="#D7CAB0" />
              {/* Empty rear axle */}
              <circle cx="172" cy="148" r="5" fill="#5C5144" />
            </g>
          </g>
        );

      case 'pocket_watch':
        return (
          <g>
            {/* Brass chain */}
            <path d="M140 54 C140 34 176 28 194 44 C210 58 206 94 222 108" stroke="#C59238" strokeWidth="3.5" strokeDasharray="5 3" fill="none" strokeLinecap="round" />
            {/* Crown stem */}
            <rect x="133" y="48" width="14" height="12" rx="3" fill="#D99B43" stroke="#4D3514" strokeWidth="2" />
            <circle cx="140" cy="44" r="9" fill="none" stroke="#D99B43" strokeWidth="3" />
            {/* Brass casing */}
            <circle cx="140" cy="118" r="56" fill="#D99B43" stroke="#4D3514" strokeWidth="2.6" />
            <circle cx="140" cy="118" r="46" fill="#FFFDF5" stroke="#8C6220" strokeWidth="2" />
            {/* Roman ticks */}
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <line
                key={deg}
                x1="140"
                y1="78"
                x2="140"
                y2={deg % 90 === 0 ? '85' : '82'}
                stroke="#3B2B1B"
                strokeWidth={deg % 90 === 0 ? '2.4' : '1.4'}
                transform={`rotate(${deg} 140 118)`}
              />
            ))}
            {/* Hands */}
            <line x1="140" y1="118" x2="140" y2="90" stroke="#211B15" strokeWidth="2.8" strokeLinecap="round" />
            <line x1="140" y1="118" x2="164" y2="112" stroke="#211B15" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="140" cy="118" r="3.5" fill="#B54135" />
          </g>
        );

      case 'music_box':
        return (
          <g>
            {/* Open lid */}
            <path d="M74 92 L92 48 L206 48 L188 92 Z" fill="#6F462B" stroke="#2D1B0F" strokeWidth="2.2" strokeLinejoin="round" />
            <rect x="96" y="56" width="88" height="28" rx="2" fill="#F4ECD8" opacity="0.25" />
            {/* Box base */}
            <rect x="74" y="92" width="114" height="62" rx="4" fill="#8C5937" stroke="#2D1B0F" strokeWidth="2.4" />
            <rect x="86" y="96" width="90" height="20" rx="2" fill="#2B2118" />
            {/* Brass cylinder & comb */}
            <rect x="94" y="101" width="52" height="10" rx="4" fill="#D99B43" />
            <path d="M148 100 L170 100 M148 104 L170 104 M148 108 L170 108" stroke="#E5D7BA" strokeWidth="1.4" />
            {/* Winding key on side */}
            <line x1="188" y1="124" x2="206" y2="124" stroke="#D99B43" strokeWidth="3.5" />
            <circle cx="212" cy="118" r="6" fill="none" stroke="#D99B43" strokeWidth="2.6" />
            <circle cx="212" cy="130" r="6" fill="none" stroke="#D99B43" strokeWidth="2.6" />
            {/* Floating musical notes */}
            <path d="M126 36 L126 22 L138 20 L138 33" stroke="#E8B86D" strokeWidth="2.2" fill="none" />
            <circle cx="122" cy="37" r="3.5" fill="#E8B86D" />
            <circle cx="134" cy="34" r="3.5" fill="#E8B86D" />
            <path d="M164 40 L164 26 L172 28" stroke="#52B788" strokeWidth="2.2" fill="none" />
            <circle cx="160" cy="41" r="3.5" fill="#52B788" />
          </g>
        );

      case 'empty_birdcage':
        return (
          <g>
            {/* Hanging hook */}
            <circle cx="140" cy="30" r="7" fill="none" stroke="#8E7548" strokeWidth="2.6" />
            {/* Dome & cage */}
            <path d="M84 102 C84 52 196 52 196 102" fill="none" stroke="#C59B4E" strokeWidth="2.6" />
            <rect x="82" y="102" width="116" height="62" rx="4" fill="none" stroke="#C59B4E" strokeWidth="2.8" />
            <line x1="106" y1="68" x2="106" y2="164" stroke="#C59B4E" strokeWidth="2" />
            <line x1="128" y1="58" x2="128" y2="164" stroke="#C59B4E" strokeWidth="2" />
            <line x1="152" y1="58" x2="152" y2="164" stroke="#C59B4E" strokeWidth="2" />
            <line x1="174" y1="68" x2="174" y2="164" stroke="#C59B4E" strokeWidth="2" />
            {/* Swinging open door */}
            <rect x="196" y="114" width="24" height="36" rx="2" fill="#D99B43" fillOpacity="0.18" stroke="#C59B4E" strokeWidth="2.2" />
            {/* Empty perch */}
            <line x1="112" y1="136" x2="168" y2="136" stroke="#6E4E32" strokeWidth="3.5" strokeLinecap="round" />
            {/* Single tiny feather */}
            <path d="M126 156 Q142 152 152 158 Q138 162 126 156 Z" fill="#F4ECD8" stroke="#B5A892" strokeWidth="1" />
          </g>
        );

      case 'school_lunchbox':
        return (
          <g>
            <ellipse cx="140" cy="168" rx="72" ry="10" fill="#3B2B1B" fillOpacity="0.15" />
            {/* Handle */}
            <path d="M114 66 L114 52 C114 46 166 46 166 52 L166 66" fill="none" stroke="#3B2B1B" strokeWidth="4.5" strokeLinecap="round" />
            {/* Tin body */}
            <rect x="74" y="66" width="132" height="94" rx="12" fill="#3B6E68" stroke="#1E3B38" strokeWidth="2.4" />
            <rect x="84" y="76" width="112" height="74" rx="8" fill="#4A857E" stroke="#284D48" strokeWidth="1.6" />
            {/* Brass latches */}
            <rect x="102" y="62" width="14" height="10" rx="2" fill="#D99B43" stroke="#4D3514" strokeWidth="1.5" />
            <rect x="164" y="62" width="14" height="10" rx="2" fill="#D99B43" stroke="#4D3514" strokeWidth="1.5" />
            {/* Star & apple sticker */}
            <path d="M118 96 L123 106 L134 107 L126 115 L128 126 L118 120 L108 126 L110 115 L102 107 L113 106 Z" fill="#F4C75B" stroke="#8C5B14" strokeWidth="1.4" />
            <rect x="144" y="102" width="36" height="22" rx="4" transform="rotate(-6 162 113)" fill="#FFFDF5" stroke="#8C7758" strokeWidth="1.4" />
            <line x1="150" y1="112" x2="174" y2="110" stroke="#B54135" strokeWidth="2" />
          </g>
        );

      case 'worn_shoes':
        return (
          <g>
            {/* Muddy steps shadow */}
            <ellipse cx="140" cy="166" rx="84" ry="11" fill="#3B2B1B" fillOpacity="0.16" />
            {/* Back shoe */}
            <path d="M74 134 L82 94 L112 96 L120 124 L154 132 C164 136 164 148 152 148 L72 148 Z" fill="#5D4A3A" stroke="#2D221A" strokeWidth="2.2" strokeLinejoin="round" />
            {/* Front shoe */}
            <path d="M114 146 L124 104 L156 106 L166 136 L204 144 C216 148 214 162 200 162 L112 162 Z" fill="#7D624C" stroke="#2D221A" strokeWidth="2.2" strokeLinejoin="round" />
            <rect x="112" y="156" width="94" height="6" rx="2" fill="#E3D6B8" stroke="#3B2B1B" strokeWidth="1.4" />
            {/* Loose laces */}
            <path d="M150 118 L164 122 M154 126 L168 130" stroke="#F4ECD8" strokeWidth="2" strokeLinecap="round" />
            <path d="M162 132 Q178 148 164 156" stroke="#F4ECD8" strokeWidth="1.8" fill="none" />
          </g>
        );

      case 'chipped_teacup':
        return (
          <g>
            {/* Saucer */}
            <ellipse cx="140" cy="158" rx="68" ry="14" fill="#F4ECD8" stroke="#8C7758" strokeWidth="2.2" />
            <ellipse cx="140" cy="156" rx="44" ry="7" fill="#E3D2B2" />
            {/* Teacup handle */}
            <path d="M180 96 C206 94 206 134 176 134" fill="none" stroke="#F4ECD8" strokeWidth="7" strokeLinecap="round" />
            <path d="M180 96 C206 94 206 134 176 134" fill="none" stroke="#8C7758" strokeWidth="2" strokeLinecap="round" />
            {/* Cup body with golden kintsugi seam */}
            <path d="M96 86 L184 86 L174 148 C172 158 108 158 106 148 Z" fill="#FFFDF5" stroke="#8C7758" strokeWidth="2.2" />
            <path d="M112 86 L118 93 L124 86" fill="#D5C2A0" />
            <path d="M118 93 L126 116 L119 134 L128 150" stroke="#D99B43" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            {/* Warm steam wisps */}
            <path d="M126 72 Q118 58 128 46" stroke="#D7CAB0" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M152 70 Q160 56 150 42" stroke="#D7CAB0" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'pressed_flower':
        return (
          <g>
            {/* Open book pages */}
            <path d="M52 60 L140 68 L228 60 L228 164 L140 172 L52 164 Z" fill="#F4ECD8" stroke="#6E5A42" strokeWidth="2.4" />
            <line x1="140" y1="68" x2="140" y2="172" stroke="#A6906D" strokeWidth="2" />
            {/* Subtle page lines on left */}
            <line x1="70" y1="86" x2="124" y2="90" stroke="#C9B791" strokeWidth="1.6" />
            <line x1="70" y1="100" x2="122" y2="104" stroke="#C9B791" strokeWidth="1.6" />
            <line x1="70" y1="114" x2="116" y2="118" stroke="#C9B791" strokeWidth="1.6" />
            {/* Pressed flower on right page */}
            <path d="M182 146 Q178 120 184 96" stroke="#537A5A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M180 128 Q166 122 166 114 Q176 116 180 128 Z" fill="#709775" />
            <circle cx="184" cy="90" r="10" fill="#D98282" fillOpacity="0.85" />
            <circle cx="174" cy="98" r="9" fill="#E39797" fillOpacity="0.85" />
            <circle cx="194" cy="98" r="9" fill="#E39797" fillOpacity="0.85" />
            <circle cx="184" cy="96" r="5" fill="#E8B86D" />
          </g>
        );

      case 'half_candle':
        return (
          <g>
            {/* Brass saucer */}
            <ellipse cx="140" cy="166" rx="58" ry="12" fill="#C59238" stroke="#4D3514" strokeWidth="2" />
            <path d="M196 164 C216 164 216 148 198 152" fill="none" stroke="#C59238" strokeWidth="4" strokeLinecap="round" />
            {/* Candle pillar */}
            <rect x="116" y="88" width="48" height="76" rx="4" fill="#F8EED8" stroke="#A6906D" strokeWidth="2" />
            {/* Melted wax drips */}
            <path d="M116 94 Q124 114 130 98 Q138 122 146 96 Q154 108 164 94" fill="#FFFDF5" stroke="#B5A48B" strokeWidth="1.5" />
            {/* Warm flame glow */}
            <circle cx="140" cy="64" r="30" fill="#F4B254" fillOpacity="0.22" />
            <path d="M140 44 C150 58 150 76 140 78 C130 76 130 58 140 44 Z" fill="#F4A236" />
            <path d="M140 54 C145 62 145 73 140 75 C135 73 135 62 140 54 Z" fill="#FFF3C4" />
            <line x1="140" y1="78" x2="140" y2="88" stroke="#3B2B1B" strokeWidth="2" />
          </g>
        );

      case 'skeleton_key':
        return (
          <g>
            <ellipse cx="140" cy="164" rx="74" ry="10" fill="#3B2B1B" fillOpacity="0.14" />
            <g transform="rotate(-18 140 112)">
              {/* Ornate bow */}
              <circle cx="88" cy="112" r="24" fill="none" stroke="#C59238" strokeWidth="7" />
              <circle cx="88" cy="112" r="24" fill="none" stroke="#4D3514" strokeWidth="1.8" />
              <circle cx="88" cy="96" r="5" fill="#D99B43" />
              {/* Shaft */}
              <rect x="110" y="108" width="96" height="8" rx="3" fill="#C59238" stroke="#4D3514" strokeWidth="1.8" />
              {/* Teeth */}
              <rect x="180" y="116" width="8" height="20" rx="1" fill="#C59238" stroke="#4D3514" strokeWidth="1.6" />
              <rect x="194" y="116" width="8" height="14" rx="1" fill="#C59238" stroke="#4D3514" strokeWidth="1.6" />
              {/* Paper tag tied with twine */}
              <line x1="128" y1="114" x2="140" y2="132" stroke="#8C7758" strokeWidth="1.8" />
              <path d="M134 132 L170 144 L162 162 L126 150 Z" fill="#FFFDF5" stroke="#8C7758" strokeWidth="1.6" />
              <text x="148" y="150" textAnchor="middle" fill="#5C5144" fontSize="9" fontFamily="monospace">?</text>
            </g>
          </g>
        );

      case 'snow_globe':
        return (
          <g>
            {/* Wood & brass pedestal */}
            <path d="M98 150 L182 150 L190 172 L90 172 Z" fill="#5D3E28" stroke="#2D1B0F" strokeWidth="2.2" />
            <rect x="108" y="144" width="64" height="8" rx="2" fill="#D99B43" stroke="#4D3514" strokeWidth="1.6" />
            {/* Glass sphere */}
            <circle cx="140" cy="98" r="52" fill="#D8E8EE" fillOpacity="0.6" stroke="#89A7B2" strokeWidth="2.4" />
            {/* Tiny cabin & pine inside */}
            <path d="M100 124 Q140 116 180 124 A48 48 0 0 1 100 124 Z" fill="#FFFDF5" />
            <rect x="128" y="102" width="24" height="18" fill="#9E683B" stroke="#3B2B1B" strokeWidth="1.5" />
            <path d="M124 102 L140 88 L156 102 Z" fill="#FFFDF5" stroke="#3B2B1B" strokeWidth="1.5" />
            <path d="M112 120 L118 98 L124 120 Z" fill="#2E7D5B" />
            {/* Snowflakes */}
            <circle cx="118" cy="76" r="2.2" fill="#FFFDF5" />
            <circle cx="156" cy="70" r="2.5" fill="#FFFDF5" />
            <circle cx="136" cy="64" r="1.8" fill="#FFFDF5" />
            <circle cx="166" cy="92" r="2" fill="#FFFDF5" />
            {/* Glass highlight */}
            <path d="M106 72 C112 60 124 54 136 54" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'paper_crane':
        return (
          <g>
            <ellipse cx="140" cy="164" rx="64" ry="9" fill="#3B2B1B" fillOpacity="0.14" />
            {/* Back wing */}
            <path d="M126 112 L94 56 L148 96 Z" fill="#E3D2B2" stroke="#7A654A" strokeWidth="2" strokeLinejoin="round" />
            {/* Body & tail */}
            <path d="M84 128 L126 112 L162 124 L132 144 Z" fill="#FFFDF5" stroke="#7A654A" strokeWidth="2" strokeLinejoin="round" />
            {/* Neck & head */}
            <path d="M156 122 L178 72 L192 80 L178 86 L166 124 Z" fill="#F4ECD8" stroke="#7A654A" strokeWidth="2" strokeLinejoin="round" />
            {/* Front wing */}
            <path d="M122 120 L156 64 L164 114 Z" fill="#FFFDF5" stroke="#7A654A" strokeWidth="2" strokeLinejoin="round" />
            {/* Faint dotted message fold */}
            <line x1="128" y1="126" x2="146" y2="128" stroke="#D99B43" strokeWidth="1.8" strokeDasharray="3 2" />
          </g>
        );

      case 'knit_sweater':
        return (
          <g>
            <ellipse cx="140" cy="170" rx="76" ry="10" fill="#3B2B1B" fillOpacity="0.14" />
            {/* Folded wool sweater */}
            <rect x="74" y="88" width="132" height="72" rx="14" fill="#9E4B43" stroke="#4A1F1B" strokeWidth="2.4" />
            {/* Folded sleeves across chest */}
            <path d="M74 112 L144 134 L144 152 L74 134 Z" fill="#8C3F38" stroke="#4A1F1B" strokeWidth="2" strokeLinejoin="round" />
            <path d="M206 112 L134 134 L134 152 L206 134 Z" fill="#B25950" stroke="#4A1F1B" strokeWidth="2" strokeLinejoin="round" />
            {/* Collar */}
            <path d="M114 88 Q140 104 166 88" fill="#70302A" stroke="#4A1F1B" strokeWidth="2" />
            {/* Knit pattern */}
            <path d="M90 102 L190 102" stroke="#F4ECD8" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="4 4" />
            {/* Visible mended elbow patch in amber yarn */}
            <rect x="150" y="114" width="22" height="16" rx="4" transform="rotate(-12 161 122)" fill="#D99B43" stroke="#4D3514" strokeWidth="1.6" />
          </g>
        );

      case 'seashell':
        return (
          <g>
            <ellipse cx="140" cy="162" rx="68" ry="11" fill="#3B2B1B" fillOpacity="0.15" />
            {/* Scallop shell */}
            <path d="M140 156 L82 114 C72 82 104 54 140 54 C176 54 208 82 198 114 Z" fill="#F2DEC0" stroke="#8C6E4E" strokeWidth="2.4" strokeLinejoin="round" />
            {/* Ridges */}
            <line x1="140" y1="152" x2="100" y2="76" stroke="#B5936E" strokeWidth="1.8" />
            <line x1="140" y1="152" x2="120" y2="62" stroke="#B5936E" strokeWidth="1.8" />
            <line x1="140" y1="152" x2="140" y2="56" stroke="#B5936E" strokeWidth="1.8" />
            <line x1="140" y1="152" x2="160" y2="62" stroke="#B5936E" strokeWidth="1.8" />
            <line x1="140" y1="152" x2="180" y2="76" stroke="#B5936E" strokeWidth="1.8" />
            {/* Hinge base */}
            <path d="M126 156 L154 156 L148 164 L132 164 Z" fill="#DFC39D" stroke="#8C6E4E" strokeWidth="2" />
          </g>
        );

      case 'violin_bow':
        return (
          <g>
            {/* Open sheet music folio */}
            <rect x="64" y="64" width="152" height="106" rx="4" fill="#FFFDF5" stroke="#8C7758" strokeWidth="2" />
            <line x1="140" y1="64" x2="140" y2="170" stroke="#C9B791" strokeWidth="2" />
            {/* Music staves */}
            {[84, 90, 96, 114, 120, 126].map((y) => (
              <line key={y} x1="76" y1={y} x2="128" y2={y} stroke="#A6906D" strokeWidth="1.2" />
            ))}
            {[84, 90, 96, 114, 120, 126].map((y) => (
              <line key={`r-${y}`} x1="152" y1={y} x2="204" y2={y} stroke="#A6906D" strokeWidth="1.2" />
            ))}
            {/* Diagonal wooden violin bow */}
            <g transform="rotate(-24 140 116)">
              <rect x="44" y="106" width="192" height="5" rx="2" fill="#7D4927" stroke="#3B2B1B" strokeWidth="1.5" />
              <line x1="54" y1="115" x2="226" y2="115" stroke="#E8DEC6" strokeWidth="2" />
              <rect x="48" y="108" width="18" height="10" rx="2" fill="#2B2118" />
            </g>
          </g>
        );

      case 'library_card':
        return (
          <g>
            <ellipse cx="140" cy="172" rx="68" ry="10" fill="#3B2B1B" fillOpacity="0.14" />
            {/* Manila library checkout card */}
            <rect x="86" y="42" width="108" height="128" rx="4" fill="#F0DFB8" stroke="#7A654A" strokeWidth="2.2" />
            <rect x="94" y="50" width="92" height="20" fill="#E3CE9E" />
            <line x1="100" y1="60" x2="176" y2="60" stroke="#5C5144" strokeWidth="2" />
            {/* Ruled table rows */}
            {[84, 102, 120, 138, 156].map((y) => (
              <line key={y} x1="94" y1={y} x2="186" y2={y} stroke="#9E8968" strokeWidth="1.4" />
            ))}
            <line x1="138" y1="74" x2="138" y2="162" stroke="#9E8968" strokeWidth="1.4" />
            {/* Ink date stamps */}
            <rect x="144" y="88" width="36" height="10" rx="2" fill="#246A4D" fillOpacity="0.22" stroke="#246A4D" strokeWidth="1" />
            <rect x="144" y="106" width="36" height="10" rx="2" fill="#B54135" fillOpacity="0.22" stroke="#B54135" strokeWidth="1" />
          </g>
        );

      case 'silver_locket':
        return (
          <g>
            {/* Delicate silver chain */}
            <path d="M110 26 C116 60 132 76 140 82 C148 76 164 60 170 26" fill="none" stroke="#9EA7B0" strokeWidth="2.4" />
            {/* Hinged open locket */}
            <ellipse cx="116" cy="120" rx="28" ry="34" fill="#CBD3DA" stroke="#5A636E" strokeWidth="2.2" />
            <ellipse cx="116" cy="120" rx="20" ry="26" fill="#E9EEF2" stroke="#8C96A1" strokeWidth="1.5" />
            <ellipse cx="164" cy="120" rx="28" ry="34" fill="#DCE2E8" stroke="#5A636E" strokeWidth="2.2" />
            <ellipse cx="164" cy="120" rx="20" ry="26" fill="#F2DEC0" stroke="#8C96A1" strokeWidth="1.5" />
            {/* Miniature silhouette inside right half */}
            <circle cx="164" cy="112" r="7" fill="#7D6852" />
            <path d="M154 134 C156 122 172 122 174 134 Z" fill="#7D6852" />
            {/* Hinge */}
            <rect x="137" y="104" width="6" height="32" rx="2" fill="#8C96A1" stroke="#4D555E" strokeWidth="1.4" />
          </g>
        );

      case 'chalk_eraser':
        return (
          <g>
            {/* Dark slate chalkboard edge */}
            <rect x="44" y="48" width="192" height="120" rx="6" fill="#2A3A35" stroke="#7D5C3E" strokeWidth="6" />
            {/* Faint erased cloud + clean area */}
            <ellipse cx="120" cy="100" rx="46" ry="22" fill="#FFFDF5" fillOpacity="0.14" />
            <path d="M148 90 L176 90 M154 102 L188 102" stroke="#FFFDF5" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="3 3" />
            {/* Wooden felt eraser resting on chalk ledge */}
            <g transform="rotate(-8 146 144)">
              <rect x="108" y="132" width="76" height="14" rx="2" fill="#9E683B" stroke="#3B2B1B" strokeWidth="2" />
              <rect x="108" y="146" width="76" height="12" rx="2" fill="#D5D2CA" stroke="#3B2B1B" strokeWidth="2" />
            </g>
            {/* Stick of white chalk */}
            <rect x="66" y="148" width="26" height="8" rx="2" fill="#FFFDF5" stroke="#A6906D" strokeWidth="1.5" />
          </g>
        );

      case 'marble_jar':
        return (
          <g>
            {/* Lid */}
            <rect x="106" y="46" width="68" height="14" rx="3" fill="#B5A48B" stroke="#4D3E2E" strokeWidth="2" />
            {/* Glass jar */}
            <rect x="94" y="60" width="92" height="106" rx="14" fill="#DCE8EC" fillOpacity="0.55" stroke="#6E8C94" strokeWidth="2.4" />
            {/* Colorful glass marbles inside */}
            {[
              [118, 146, '#2E7D5B'],
              [140, 148, '#D99B43'],
              [162, 146, '#C2513B'],
              [128, 128, '#4F7CAC'],
              [152, 128, '#D98282'],
              [116, 110, '#E8B86D'],
              [140, 110, '#2E7D5B'],
              [162, 112, '#4F7CAC'],
              [130, 92, '#C2513B'],
              [152, 94, '#F4C75B'],
            ].map(([cx, cy, color], idx) => (
              <g key={idx}>
                <circle cx={cx as number} cy={cy as number} r="11" fill={color as string} stroke="#211B15" strokeOpacity="0.35" strokeWidth="1.5" />
                <circle cx={(cx as number) - 3} cy={(cy as number) - 3} r="3" fill="#FFFFFF" fillOpacity="0.55" />
              </g>
            ))}
          </g>
        );

      case 'train_ticket':
      default:
        return (
          <g>
            <ellipse cx="140" cy="166" rx="76" ry="10" fill="#3B2B1B" fillOpacity="0.15" />
            <g transform="rotate(-6 140 112)">
              {/* Perforated paper stub */}
              <path
                d="M54 80 L226 80 L226 104 A8 8 0 0 0 226 120 L226 144 L54 144 L54 120 A8 8 0 0 0 54 104 Z"
                fill="#E8D7B4"
                stroke="#6E5A42"
                strokeWidth="2.2"
              />
              {/* Dotted tear line */}
              <line x1="176" y1="82" x2="176" y2="142" stroke="#8C7758" strokeWidth="1.8" strokeDasharray="4 4" />
              {/* Destination & route */}
              <text x="72" y="102" fill="#5C5144" fontSize="9" fontFamily="monospace" fontWeight="bold">
                ONE WAY · NO. 042
              </text>
              <line x1="72" y1="112" x2="158" y2="112" stroke="#5C5144" strokeWidth="2" />
              <circle cx="196" cy="112" r="10" fill="none" stroke="#B54135" strokeWidth="1.8" />
              <text x="196" y="115" textAnchor="middle" fill="#B54135" fontSize="7" fontFamily="monospace">
                GO
              </text>
            </g>
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 280 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`ltGlow-${illustrationId}`} cx="50%" cy="48%" r="55%">
          <stop offset="0%" stopColor={discovered ? '#F7D286' : '#E8D6B3'} stopOpacity="0.45" />
          <stop offset="100%" stopColor="#1E1812" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="280" height="210" rx="14" className="fill-[#EFE5D1] dark:fill-[#1B1611]" />
      <circle cx="140" cy="105" r="95" fill={`url(#ltGlow-${illustrationId})`} />
      {renderSubject()}
    </svg>
  );
}

export function DeskDecorationSvg({
  svgKind,
  className = 'w-10 h-10',
}: {
  svgKind: 'robin' | 'inkwell' | 'lavender' | 'crane' | 'lighthouse' | 'compass_rose';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {svgKind === 'robin' && (
        <g>
          <path d="M16 38 L32 38" stroke="#8C6220" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="23" cy="26" rx="11" ry="9" fill="#C59238" stroke="#3B2B1B" strokeWidth="1.8" />
          <circle cx="31" cy="18" r="6" fill="#D99B43" stroke="#3B2B1B" strokeWidth="1.8" />
          <path d="M36 18 L42 20 L36 21 Z" fill="#3B2B1B" />
          <path d="M13 26 L7 20 L14 22 Z" fill="#8C6220" />
          <circle cx="32" cy="16.5" r="1.2" fill="#211B15" />
        </g>
      )}
      {svgKind === 'inkwell' && (
        <g>
          <rect x="13" y="22" width="22" height="18" rx="4" fill="#D99B43" stroke="#4D3514" strokeWidth="1.8" />
          <rect x="18" y="16" width="12" height="6" rx="1.5" fill="#4D3514" />
          <path d="M24 18 L34 8 L30 18 Z" fill="#FFFDF5" stroke="#6E5A42" strokeWidth="1.4" />
        </g>
      )}
      {svgKind === 'lavender' && (
        <g>
          <rect x="15" y="20" width="18" height="20" rx="4" fill="#DCE8EC" stroke="#5C6E74" strokeWidth="1.8" />
          <rect x="18" y="16" width="12" height="4" rx="1" fill="#9E683B" />
          <line x1="21" y1="22" x2="18" y2="10" stroke="#537A5A" strokeWidth="1.8" />
          <line x1="27" y1="22" x2="30" y2="11" stroke="#537A5A" strokeWidth="1.8" />
          <circle cx="18" cy="10" r="2.5" fill="#9072B2" />
          <circle cx="30" cy="11" r="2.5" fill="#9072B2" />
        </g>
      )}
      {svgKind === 'crane' && (
        <g>
          <path d="M8 28 L24 22 L32 26 L22 34 Z" fill="#E8B86D" stroke="#6E4E1E" strokeWidth="1.6" />
          <path d="M22 24 L29 10 L33 23 Z" fill="#F4D38E" stroke="#6E4E1E" strokeWidth="1.6" />
          <path d="M31 25 L37 14 L41 16" stroke="#6E4E1E" strokeWidth="1.8" fill="none" />
        </g>
      )}
      {svgKind === 'lighthouse' && (
        <g>
          <path d="M18 40 L20 18 L28 18 L30 40 Z" fill="#FFFDF5" stroke="#4D3E2E" strokeWidth="1.8" />
          <rect x="19" y="13" width="10" height="5" fill="#F4B254" stroke="#4D3E2E" strokeWidth="1.5" />
          <path d="M17 13 L24 7 L31 13 Z" fill="#B54135" stroke="#4D3E2E" strokeWidth="1.5" />
          <line x1="19" y1="28" x2="29" y2="28" stroke="#B54135" strokeWidth="3" />
        </g>
      )}
      {svgKind === 'compass_rose' && (
        <g>
          <circle cx="24" cy="24" r="15" fill="#E8D7B4" stroke="#6E5A42" strokeWidth="2" />
          <path d="M24 11 L27 21 L37 24 L27 27 L24 37 L21 27 L11 24 L21 21 Z" fill="#246A4D" stroke="#182B22" strokeWidth="1.2" />
          <circle cx="24" cy="24" r="2.5" fill="#D99B43" />
        </g>
      )}
    </svg>
  );
}
