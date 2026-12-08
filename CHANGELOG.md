# Changelog

All notable changes to Incung are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/), and versions follow [Semantic Versioning](https://semver.org/).

## [1.1.2] - 2026-12-08

### Changed
- Letter spacing is proportional now: each syllable advances by its ink width plus two 45-unit sidebearings, so every gap between syllables is 90 units. Before, every glyph advanced 1981 units and the gaps ranged from 76 to 759.
- The word space is 150 units, giving a 240-unit gap between words.
- The font description metadata now includes the designer's contact address.
- Version string is now `1.102`, matching the font revision.

## [1.1.1] - 2026-12-08

### Fixed
- Typing `nci` no longer collapses into the single `nca`-series syllable. It now shapes as the bare *n* followed by *ci*, so `kerinci` (and `KERINCI`) reads ke-ri-n-ci. The `nca`, `nce`, `ncu` and `nco` ligatures are unchanged.

### Changed
- Version string is now `1.101`, matching the font revision.

## [1.1.0] - 2026-12-08

### Added
- Digits 0 to 9, drawn as tabular monoline figures in all six styles.
- Punctuation: `. , : ; ! ? - ( ) [ ] / ' "`, hyphen, en dash, em dash, curly single and double quotes, ellipsis and middle dot.
- TrueType (`.ttf`) and WOFF2 (`.woff2`) versions of every style.
- Specimen and type-tester page for GitHub Pages (`docs/`).
- `scripts/build.py` to rebuild all release files from `sources/original/`.

### Changed
- Licensed under the SIL Open Font License 1.1 (previously a short note in the copyright field). License text and URL are now stored in the font's name table and in `OFL.txt`.
- Designer, vendor, URL and version fields are filled in.
- Light styles now carry typographic family names, so all six styles group under one "Incung" family in font menus.
- Version string is now `1.100`, matching the font revision.

### Unchanged
- All existing letterforms, syllable substitutions and Private Use code points (U+E000 to U+E092) are identical to 1.0.

## [1.0.0]

- First release: Light, Regular and Bold, each with an italic. Latin typing to Incung syllables through OpenType substitution.
