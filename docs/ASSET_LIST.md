# Illustrated Art Asset Checklist (Replacing SVG Placeholders)

Every visual in the current build uses a clean inline SVG placeholder inside `src/assets/svg/`. When creating your final 2D picture-book illustrations, replace each slot below 1-to-1:

## 1. Environment & Building (2–3 assets)
- [ ] `office_background_night` — Dim cosy office interior with green banker's desk lamp, wooden shelving, and parcel chute (`src/assets/svg/OfficeBackdrop.tsx`)
- [ ] `office_facade_building` — Exterior office facade with 12 toggleable window glow overlays, 6 brass plaque slots, and sky space for floating lanterns (`OfficeBuildingSvg`)
- [ ] `office_background_day` *(optional variant)* — Morning/after-hours office variant

## 2. Characters (7 assets)
- [ ] `mr_crumb_sleepy` — Sleepy pigeon in tiny "CRUMB" brass name badge (`src/assets/svg/MrCrumbSvg.tsx`)
- [ ] `mr_crumb_surprised` — Wide-eyed surprised Mr. Crumb
- [ ] `mr_crumb_proud` — Smiling Mr. Crumb saluting with one wing
- [ ] `inspector_pidge_clipboard` — Strict visiting pigeon in spectacles holding a clipboard (`src/assets/svg/InspectorPidgeSvg.tsx`)
- [ ] `inspector_pidge_stern` — Stern expression variant
- [ ] `visitor_retired_superhero` — Tired superhero in cape holding a yarn bag (`src/assets/svg/VisitorSvg.tsx`)
- [ ] `visitor_polite_ghost` — Polite translucent ghost with bow tie and palette (`src/assets/svg/VisitorSvg.tsx`)

## 3. Core Object Illustrations & Shelf Icons (26 slots in `src/assets/svg/ObjectIconSvg.tsx`)
- [ ] `boot` — Muddy Boot (Night 1)
- [ ] `crayon_tin` — Crayon Tin (Night 2)
- [ ] `radio` — Quiet Radio (Night 3)
- [ ] `ticket` — Concert Ticket (Night 4)
- [ ] `key` — Spare Key (Night 5)
- [ ] `trophy` — Tiny Trophy (Night 6)
- [ ] `coat` — Borrowed Coat (Night 8)
- [ ] `script` — Paper Script with stage directions (Night 9)
- [ ] `megaphone` — Megaphone (Night 10)
- [ ] `stamp` — Worn-out Yes Stamp / Audit Stamp (Night 11 & Inspections)
- [ ] `frame` — Photo Frame (Night 12)
- [ ] `phone_msg` — Unsent Text Message Slip (Night 13)
- [ ] `map` — Blank Map with pencil sea monsters (Night 15)
- [ ] `cape_bag` — Superhero Yarn Bag (Night 16)
- [ ] `costume` — Folded Sequined Costume (Night 17)
- [ ] `paintbrush` — Ghost's Translucent Paintbrush (Night 18)
- [ ] `diary` — Glowing Old Diary (Night 19)
- [ ] `octopus_dream` — Jar with Lighthouse & Knitted Octopus (Night 20)
- [ ] `cassette` — Brass Voice Note Cassette (Night 22)
- [ ] `compass` — Engraveable Brass Compass (Night 23)
- [ ] `letter` — Letter From Future You (Night 24)
- [ ] `lantern_bundle` — Paper Lantern (Night 25)
- [ ] `box` — Unlabelled Wooden Box (Night 27)
- [ ] `mug`, `book`, `leaf` — Extra shelf icon choices for players

## 4. Memory-Scene Stills (`src/assets/svg/VisitSceneArtSvg.tsx`)
- [ ] `street_dusk` — Dusk street with jacket goalposts & streetlight (Night 1)
- [ ] `crayon_city` — Kitchen table with crayon city & a hundred tiny doors (Night 2)
- [ ] `cardamom_kitchen` — Grandmother's rainy kitchen window & simmering pot (Night 5)
- [ ] `messy_frame` — Polished smiling photo frame with messy room behind it (Night 12)
- [ ] `glowing_diary` — Open diary glowing in warm amber light (Night 19)
- [ ] `lantern_sky` — Night rooftop & floating paper lanterns (Night 20 / Night 25)
- [ ] `quiet_studio` / `reading_lamp` — Desk lamp memory still (fallback for other visit scenes)

## 5. UI Props
- [ ] Rubber `FILED` / `PRELIMINARY REVIEW` / `STILL UNDER CONSTRUCTION` stamp overlays
- [ ] Parcel chute delivery box
- [ ] Brass plaque & floating paper lantern overlays
