import type { ObjectIconId } from '../../data/types';

interface ObjectIconSvgProps {
  iconId: ObjectIconId;
  className?: string;
}

export const ALL_OBJECT_ICONS: { id: ObjectIconId; label: string }[] = [
  { id: 'boot', label: 'Muddy Boot' },
  { id: 'crayon_tin', label: 'Crayon Tin' },
  { id: 'radio', label: 'Quiet Radio' },
  { id: 'ticket', label: 'Ticket Stub' },
  { id: 'key', label: 'Spare Key' },
  { id: 'trophy', label: 'Tiny Trophy' },
  { id: 'coat', label: 'Borrowed Coat' },
  { id: 'script', label: 'Paper Script' },
  { id: 'megaphone', label: 'Megaphone' },
  { id: 'stamp', label: 'Rubber Stamp' },
  { id: 'frame', label: 'Photo Frame' },
  { id: 'phone_msg', label: 'Unsent Slip' },
  { id: 'map', label: 'Folded Map' },
  { id: 'cape_bag', label: 'Yarn Bag' },
  { id: 'costume', label: 'Bright Costume' },
  { id: 'paintbrush', label: 'Paintbrush' },
  { id: 'diary', label: 'Old Diary' },
  { id: 'octopus_dream', label: 'Dream Jar' },
  { id: 'cassette', label: 'Voice Tape' },
  { id: 'compass', label: 'Brass Compass' },
  { id: 'letter', label: 'Future Letter' },
  { id: 'lantern_bundle', label: 'Paper Lantern' },
  { id: 'box', label: 'Wooden Box' },
  { id: 'mug', label: 'Warm Mug' },
  { id: 'book', label: 'Pocket Book' },
  { id: 'leaf', label: 'Pressed Leaf' },
];

export function ObjectIconSvg({ iconId, className = 'w-12 h-12' }: ObjectIconSvgProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {iconId === 'boot' && (
        <>
          <path d="M18 14 L34 14 L34 38 L48 42 C51 43 52 48 48 50 L16 50 L18 14 Z" fill="#8B5A3C" stroke="#211B15" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M15 47 L50 47 L50 51 L15 51 Z" fill="#4A3222" stroke="#211B15" strokeWidth="2" />
          <path d="M24 22 L31 22 M24 28 L31 28 M24 34 L31 34" stroke="#F4ECD8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="40" cy="46" r="2.2" fill="#5B442A" />
        </>
      )}

      {iconId === 'crayon_tin' && (
        <>
          <rect x="12" y="24" width="40" height="28" rx="4" fill="#D99B43" stroke="#211B15" strokeWidth="2.4" />
          <rect x="17" y="13" width="6" height="14" rx="1.5" fill="#B54135" stroke="#211B15" strokeWidth="2" />
          <rect x="26" y="10" width="6" height="17" rx="1.5" fill="#52A67E" stroke="#211B15" strokeWidth="2" />
          <rect x="35" y="14" width="6" height="13" rx="1.5" fill="#4B7B9C" stroke="#211B15" strokeWidth="2" />
          <rect x="18" y="32" width="28" height="12" rx="2" fill="#F4ECD8" stroke="#211B15" strokeWidth="1.6" />
        </>
      )}

      {iconId === 'radio' && (
        <>
          <line x1="20" y1="22" x2="46" y2="10" stroke="#211B15" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="12" y="22" width="40" height="30" rx="5" fill="#6E5A47" stroke="#211B15" strokeWidth="2.4" />
          <circle cx="24" cy="37" r="8" fill="#E3D6B8" stroke="#211B15" strokeWidth="2" />
          <rect x="36" y="30" width="10" height="6" rx="1" fill="#52B788" stroke="#211B15" strokeWidth="1.6" />
          <circle cx="41" cy="43" r="3" fill="#D99B43" stroke="#211B15" strokeWidth="1.6" />
        </>
      )}

      {iconId === 'ticket' && (
        <>
          <path d="M10 24 L54 24 L54 30 A4 4 0 0 0 54 38 L54 44 L10 44 L10 38 A4 4 0 0 0 10 30 Z" fill="#E6C98F" stroke="#211B15" strokeWidth="2.4" />
          <line x1="40" y1="25" x2="40" y2="43" stroke="#211B15" strokeWidth="1.8" strokeDasharray="3 2" />
          <path d="M18 32 L33 32 M18 37 L28 37" stroke="#B54135" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {iconId === 'key' && (
        <>
          <circle cx="22" cy="32" r="10" fill="#D99B43" stroke="#211B15" strokeWidth="2.4" />
          <circle cx="22" cy="32" r="4" fill="#F4ECD8" stroke="#211B15" strokeWidth="2" />
          <path d="M32 32 L53 32 L53 41 M45 32 L45 39" stroke="#211B15" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M32 32 L53 32 L53 41 M45 32 L45 39" stroke="#D99B43" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {iconId === 'trophy' && (
        <>
          <path d="M20 14 L44 14 L41 33 C40 39 36 42 32 42 C28 42 24 39 23 33 Z" fill="#D99B43" stroke="#211B15" strokeWidth="2.4" />
          <path d="M20 18 C13 18 13 28 21 29 M44 18 C51 18 51 28 43 29" stroke="#211B15" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="29" y="42" width="6" height="7" fill="#D99B43" stroke="#211B15" strokeWidth="2" />
          <rect x="22" y="49" width="20" height="5" rx="1.5" fill="#6E5A47" stroke="#211B15" strokeWidth="2" />
        </>
      )}

      {iconId === 'coat' && (
        <>
          <path d="M24 14 L40 14 L52 28 L46 34 L42 28 L42 52 L22 52 L22 28 L18 34 L12 28 Z" fill="#4A5D6E" stroke="#211B15" strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="32" y1="22" x2="32" y2="52" stroke="#211B15" strokeWidth="2" />
          <path d="M24 14 L32 24 L40 14" stroke="#E3D6B8" strokeWidth="2" fill="none" />
        </>
      )}

      {iconId === 'script' && (
        <>
          <rect x="16" y="11" width="32" height="42" rx="3" fill="#F4ECD8" stroke="#211B15" strokeWidth="2.4" />
          <circle cx="21" cy="20" r="2" fill="#D99B43" />
          <circle cx="21" cy="44" r="2" fill="#D99B43" />
          <path d="M27 20 L42 20 M27 28 L42 28 M27 36 L39 36 M27 44 L36 44" stroke="#5C5144" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {iconId === 'megaphone' && (
        <>
          <path d="M14 28 L44 15 L44 45 L14 34 Z" fill="#D99B43" stroke="#211B15" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M20 36 L24 49 L30 49 L27 38" fill="#6E5A47" stroke="#211B15" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M49 24 L54 21 M50 31 L56 31 M49 38 L54 41" stroke="#52B788" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {iconId === 'stamp' && (
        <>
          <path d="M27 14 C27 10 37 10 37 14 L35 30 L29 30 Z" fill="#8B5A3C" stroke="#211B15" strokeWidth="2.4" />
          <rect x="14" y="34" width="36" height="8" rx="2" fill="#6E5A47" stroke="#211B15" strokeWidth="2.4" />
          <rect x="16" y="42" width="32" height="5" fill="#B54135" stroke="#211B15" strokeWidth="2" />
          <line x1="12" y1="52" x2="52" y2="52" stroke="#211B15" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {iconId === 'frame' && (
        <>
          <rect x="13" y="13" width="38" height="38" rx="3" fill="#D99B43" stroke="#211B15" strokeWidth="2.4" />
          <rect x="20" y="20" width="24" height="24" fill="#F4ECD8" stroke="#211B15" strokeWidth="2" />
          <circle cx="32" cy="29" r="4" fill="#52A67E" />
          <path d="M24 41 C26 35 38 35 40 41" stroke="#211B15" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {iconId === 'phone_msg' && (
        <>
          <rect x="18" y="10" width="28" height="44" rx="5" fill="#3B454F" stroke="#211B15" strokeWidth="2.4" />
          <rect x="22" y="16" width="20" height="30" rx="2" fill="#F4ECD8" />
          <rect x="24" y="22" width="15" height="9" rx="2" fill="#52B788" />
          <circle cx="32" cy="50" r="1.8" fill="#D99B43" />
        </>
      )}

      {iconId === 'map' && (
        <>
          <path d="M11 17 L25 13 L39 19 L53 15 L53 47 L39 51 L25 45 L11 49 Z" fill="#F4ECD8" stroke="#211B15" strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="25" y1="13" x2="25" y2="45" stroke="#211B15" strokeWidth="1.6" />
          <line x1="39" y1="19" x2="39" y2="51" stroke="#211B15" strokeWidth="1.6" />
          <path d="M17 34 Q28 24 46 33" stroke="#B54135" strokeWidth="2" strokeDasharray="3 3" />
        </>
      )}

      {iconId === 'cape_bag' && (
        <>
          <path d="M16 24 L48 24 L44 50 L20 50 Z" fill="#B54135" stroke="#211B15" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="30" cy="21" r="7" fill="#D99B43" stroke="#211B15" strokeWidth="2" />
          <line x1="36" y1="12" x2="45" y2="28" stroke="#F4ECD8" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="45" y1="12" x2="36" y2="28" stroke="#F4ECD8" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {iconId === 'costume' && (
        <>
          <path d="M22 13 L42 13 L46 28 L52 49 L12 49 L18 28 Z" fill="#C45B4D" stroke="#211B15" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M32 19 L34 25 L40 25 L35 29 L37 35 L32 31 L27 35 L29 29 L24 25 L30 25 Z" fill="#F6D57E" />
        </>
      )}

      {iconId === 'paintbrush' && (
        <>
          <path d="M16 48 L44 20 L48 24 L20 52 Z" fill="#8B5A3C" stroke="#211B15" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M42 18 C46 11 54 11 53 18 C52 22 48 24 44 22 Z" fill="#52B788" stroke="#211B15" strokeWidth="2.2" />
        </>
      )}

      {iconId === 'diary' && (
        <>
          <rect x="16" y="12" width="32" height="40" rx="3" fill="#5E4337" stroke="#211B15" strokeWidth="2.4" />
          <line x1="23" y1="12" x2="23" y2="52" stroke="#211B15" strokeWidth="2" />
          <rect x="28" y="22" width="14" height="8" rx="1.5" fill="#F4ECD8" />
          <rect x="44" y="29" width="7" height="6" rx="1.5" fill="#D99B43" stroke="#211B15" strokeWidth="1.8" />
        </>
      )}

      {iconId === 'octopus_dream' && (
        <>
          <rect x="18" y="18" width="28" height="34" rx="8" fill="#DCE8E2" stroke="#211B15" strokeWidth="2.4" />
          <rect x="22" y="12" width="20" height="6" rx="2" fill="#D99B43" stroke="#211B15" strokeWidth="2" />
          <circle cx="32" cy="33" r="7" fill="#C45B4D" stroke="#211B15" strokeWidth="1.8" />
          <path d="M25 40 Q23 47 26 48 M30 40 Q30 48 32 48 M35 40 Q38 48 40 46" stroke="#211B15" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {iconId === 'cassette' && (
        <>
          <rect x="10" y="18" width="44" height="28" rx="4" fill="#3B454F" stroke="#211B15" strokeWidth="2.4" />
          <rect x="15" y="22" width="34" height="14" rx="2" fill="#F4ECD8" />
          <circle cx="24" cy="29" r="3.5" fill="#211B15" />
          <circle cx="40" cy="29" r="3.5" fill="#211B15" />
          <path d="M18 46 L46 46 L43 40 L21 40 Z" fill="#2A323B" />
        </>
      )}

      {iconId === 'compass' && (
        <>
          <circle cx="32" cy="34" r="18" fill="#D99B43" stroke="#211B15" strokeWidth="2.4" />
          <circle cx="32" cy="34" r="13" fill="#F4ECD8" stroke="#211B15" strokeWidth="1.8" />
          <circle cx="32" cy="13" r="3.5" stroke="#211B15" strokeWidth="2.2" />
          <path d="M32 23 L36 34 L32 45 L28 34 Z" fill="#B54135" stroke="#211B15" strokeWidth="1.5" />
        </>
      )}

      {iconId === 'letter' && (
        <>
          <rect x="11" y="17" width="42" height="30" rx="3" fill="#F4ECD8" stroke="#211B15" strokeWidth="2.4" />
          <path d="M12 18 L32 34 L52 18" stroke="#211B15" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="33" r="4" fill="#B54135" stroke="#211B15" strokeWidth="1.6" />
        </>
      )}

      {iconId === 'lantern_bundle' && (
        <>
          <line x1="32" y1="8" x2="32" y2="16" stroke="#211B15" strokeWidth="2" />
          <ellipse cx="32" cy="33" rx="14" ry="17" fill="#E89A3C" stroke="#211B15" strokeWidth="2.4" />
          <ellipse cx="32" cy="33" rx="7" ry="17" stroke="#211B15" strokeWidth="1.5" />
          <rect x="25" y="15" width="14" height="4" rx="1" fill="#6E5A47" stroke="#211B15" strokeWidth="1.6" />
          <rect x="26" y="48" width="12" height="4" rx="1" fill="#6E5A47" stroke="#211B15" strokeWidth="1.6" />
        </>
      )}

      {iconId === 'box' && (
        <>
          <rect x="13" y="22" width="38" height="28" rx="3" fill="#9E744B" stroke="#211B15" strokeWidth="2.4" />
          <rect x="10" y="16" width="44" height="8" rx="2" fill="#B68759" stroke="#211B15" strokeWidth="2.4" />
          <rect x="25" y="31" width="14" height="9" rx="1.5" fill="#F4ECD8" stroke="#211B15" strokeWidth="1.6" />
        </>
      )}

      {iconId === 'mug' && (
        <>
          <path d="M16 23 L42 23 L40 49 L18 49 Z" fill="#F4ECD8" stroke="#211B15" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M42 27 C50 27 50 40 41 40" stroke="#211B15" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M24 14 Q26 10 24 7 M33 15 Q35 11 33 8" stroke="#52B788" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {iconId === 'book' && (
        <>
          <path d="M13 15 L49 15 L49 48 L13 48 Z" fill="#2E7D5B" stroke="#211B15" strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="20" y1="15" x2="20" y2="48" stroke="#211B15" strokeWidth="2" />
          <rect x="26" y="23" width="16" height="9" rx="1.5" fill="#F4ECD8" />
        </>
      )}

      {iconId === 'leaf' && (
        <>
          <path d="M16 48 C16 24 34 14 50 14 C50 32 40 48 16 48 Z" fill="#52A67E" stroke="#211B15" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M14 50 L43 21" stroke="#211B15" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
