# Incung

[![SIL OFL 1.1](https://img.shields.io/badge/license-SIL%20OFL%201.1-2F45E0)](OFL.txt)
![styles](https://img.shields.io/badge/styles-6%20%C2%B7%20Light%20Regular%20Bold%20%2B%20italic-F3B32B)
![formats](https://img.shields.io/badge/formats-OTF%20%C2%B7%20TTF%20%C2%B7%20WOFF2-3D6B4E)
[![Try it live](https://img.shields.io/badge/try%20it-translator-F0563A)](https://ffrizzyy.github.io/incung/)

An open-source font for the **Incung (Kerinci) script**, the traditional script of the Kerinci people of Jambi, Sumatra. Type ordinary Latin letters and the font turns them into Incung syllables.

![Incung specimen](docs/specimen.png)

- **Try it:** [translator, type tester and syllable chart](https://ffrizzyy.github.io/incung/) (English and Indonesian)
- **Write:** [Incung Writer](https://ffrizzyy.github.io/incung/editor/), a local-first editor with formatting, syllable picker, print/PDF, HTML and Word export
- **Download:** [latest release](https://github.com/ffrizzyy/incung/releases/latest)
- **License:** [SIL Open Font License 1.1](OFL.txt), free for personal and commercial use

![The translator on ffrizzyy.github.io/incung — Latin text typed above, each line shown in Latin beside its Incung, with the type tester below](docs/screenshots/site.jpg)

The site opens with the translator: type Latin and each line appears in Latin beside its Incung. Below it are a type tester covering all six styles, download links and a clickable syllable chart. The whole page can be switched between English and Indonesian.

The hero button opens **Incung Writer** (`editor/`), a word processor for writing in Incung. It has a formatting toolbar, an A4 page view with print/PDF, a syllable picker, a Latin source mode, find and replace, and autosaved documents stored in the browser. A per-selection toggle renders any run as ordinary Latin instead of Incung, and documents can be exported as HTML or Word (`.docx`).

## What is in the font

- Six styles: Light, Regular and Bold, each with an italic
- Every Incung syllable (consonant and vowel, plus nasal combinations such as *nga*, *nya*, *ngka*, *mba*, *mpa*), the five vowels, and bare consonants
- Digits and punctuation drawn in the same monoline style (new in 1.1.0)
- Formats: OpenType (`.otf`), TrueType (`.ttf`) and WOFF2 for the web

## Install

Download the latest release and install the files from `fonts/otf` (or `fonts/ttf`). On Windows, right-click the font and choose Install. On macOS, double-click and choose Install Font. On Linux, copy the files to `~/.local/share/fonts` and run `fc-cache`.

Your software needs to apply OpenType ligatures for the syllables to form. Web browsers and most design tools do. In Microsoft Word, open Font, then Advanced, and set Ligatures to Standard Only. Software that cannot use custom fonts, or that ignores ligatures, shows the plain Latin letters instead.

## How to type

| You type | You get |
|---|---|
| `ka` `ri` `mu` | the syllable for that consonant and vowel |
| `a` `i` `u` `e` `o` | the vowel on its own |
| `nga` `nya` `ngka` `ngga` `nca` `nja` `nda` `mba` `mpa` | one syllable for each nasal combination |
| a consonant with no vowel (the *r* in `kabar`) | the bare consonant form |
| `kh` `sy` `f` `v` `q` `z` `x` | k, s, p, p, k, s, and ks |

A consonant directly before `ci` keeps its bare form: `kerinci` reads ke-ri-n-ci, not ke-ri-nci. Capitals behave like lowercase, and spaces, digits and punctuation work as usual.

## Use on the web

```css
@font-face {
  font-family: "Incung";
  src: url("fonts/webfonts/Incung-Regular.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

.aksara { font-family: "Incung", sans-serif; }
```

Light is weight 300 and Bold is 700. Add `font-style: italic` blocks for the italics. Avoid `letter-spacing` on Incung text, because browsers turn ligatures off when it is set. You can also load the files straight from this repository through jsDelivr:

```
https://cdn.jsdelivr.net/gh/ffrizzyy/incung@v1.1.2/fonts/webfonts/Incung-Regular.woff2
```

## Encoding and Unicode

Incung has no assigned Unicode block at the time of this release, so the font maps Latin text to Incung glyphs. The text underneath stays Latin: it is searchable and easy to type, but it only looks like Incung where this font is used. Every glyph is also available at a Private Use code point, U+E000 to U+E092. See [ENCODING.md](ENCODING.md) for the full table.

## Build from source

The release files are produced by a script from the original 1.0 fonts in `sources/original/`.

```sh
pip install -r requirements.txt
python scripts/build.py
```

Edit `config.json` to change the designer name, URLs, version or vendor ID before building. The script adds the digits and punctuation (outlines are defined in `scripts/glyphs.py`), writes the metadata, and exports `fonts/otf`, `fonts/ttf`, `fonts/webfonts` and `docs/fonts`.

Incung Writer is a separate Vite + React app in `editor/`. Build it into `docs/editor/` with:

```sh
cd editor
npm install
npm run build
```

## Contributing

Corrections to the letterforms are very welcome, especially from people who read and write Incung. Please open an issue with the syllable, what looks wrong, and a reference if you have one. The digits and punctuation in 1.1.0 are new designs and are open to the same kind of feedback.

## Sources and acknowledgements

Design and engineering by Muhammad Farrel Al-Wafi Frizzy.

The 1.0 letterforms come from the original Incung font; the 1.1.0 digits and punctuation were drawn to match the monoline style. Corrections from readers and writers of Incung are welcome.

Also distributed through aksaradinusantara.

## License

Copyright 2026 The Incung Project Authors. Licensed under the [SIL Open Font License, Version 1.1](OFL.txt). You may use, study, modify and redistribute the fonts, including commercially. The fonts may not be sold on their own, and derivative fonts must stay under the same license.
