#!/usr/bin/env python3
"""Build Incung release files from sources/original/*.otf

  pip install fonttools brotli shapely skia-pathops
  python scripts/build.py

Does, in order:
  1. adds digits + punctuation (monoline, drawn to match each weight/slant)
  2. writes license / designer / version metadata (OFL 1.1) and typographic family names
  3. saves fonts/otf, converts to fonts/ttf, compresses to fonts/webfonts (WOFF2)
  4. copies the WOFF2 files to docs/fonts for the GitHub Pages specimen
"""
import json, math, shutil, sys
from pathlib import Path
from shapely.geometry import LineString, LinearRing
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from fontTools.ttLib import TTFont, newTable
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib.removeOverlaps import removeOverlaps

sys.path.insert(0, str(Path(__file__).parent))
from glyphs import GLYPHS

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "config.json").read_text())
SRC = ROOT / "sources" / "original"

# stroke width per weight (measured from the v1.0 letters) and italic shear
STROKE = {"Light": 32, "Regular": 52, "Bold": 74}
SHEAR = math.tan(math.radians(8))   # italic angle -8 deg, matches v1.0 italics
SHEAR_Y0 = 600                      # y where shear is zero (measured from v1.0)
Y_BOT, Y_TOP = 177, 1140            # outer ink extent of the letter zone
MAX_W = 74

STYLES = {  # file suffix: (weight key, italic, typographic subfamily)
    "Light": ("Light", False, "Light"), "LightItalic": ("Light", True, "Light Italic"),
    "Regular": ("Regular", False, "Regular"), "Italic": ("Regular", True, "Italic"),
    "Bold": ("Bold", False, "Bold"), "BoldItalic": ("Bold", True, "Bold Italic"),
}

# ---------------------------------------------------------------- geometry
def build_polys(strokes, w, italic, sb, design_w):
    ybot, ytop = Y_BOT + w / 2, Y_TOP - w / 2
    ky = (ytop - ybot) / 957.0
    xoff = sb + MAX_W / 2
    shapes = []
    for pts, closed in strokes:
        pts = [(xoff + x, ybot + y * ky) for x, y in pts]
        if closed:
            shapes.append(LinearRing(pts).buffer(w / 2, join_style=2, mitre_limit=2.5))
        else:
            shapes.append(LineString(pts).buffer(w / 2, cap_style=2, join_style=2, mitre_limit=2.5))
    geom = unary_union(shapes)
    polys = [geom] if geom.geom_type == "Polygon" else list(geom.geoms)
    out = []
    for p in polys:
        p = orient(p, 1.0)  # outer CCW, holes CW (CFF convention)
        rings = [list(p.exterior.coords)[:-1]] + [list(r.coords)[:-1] for r in p.interiors]
        if italic:
            rings = [[(x + (y - SHEAR_Y0) * SHEAR, y) for x, y in r] for r in rings]
        out.extend(rings)
    return out

def add_glyph(font, name, rings, adv):
    order = list(font.getGlyphOrder())  # load before touching the CFF charset
    top = font["CFF "].cff.topDictIndex[0]
    pen = T2CharStringPen(adv, None)
    xs = []
    for r in rings:
        pen.moveTo((round(r[0][0]), round(r[0][1])))
        for x, y in r[1:]:
            pen.lineTo((round(x), round(y)))
        pen.closePath()
        xs += [round(x) for x, _ in r]
    cs = pen.getCharString(private=top.Private, globalSubrs=top.GlobalSubrs)
    chars = top.CharStrings
    chars.charStrings[name] = len(chars.charStringsIndex)
    chars.charStringsIndex.append(cs)
    top.charset.append(name)
    font.setGlyphOrder(order + [name])
    font["hmtx"].metrics[name] = (adv, min(xs))
    gdef = font["GDEF"].table
    gdef.GlyphClassDef.classDefs[name] = 1  # base glyph

NCI_LIGATURE = ("inc.n", "inc.c", "inc.i")

SPACING_GAP = 90       # ink gap between adjacent syllables, design units
SPACING_SB = 45        # sidebearing on each side after normalisation
SPACE_ADV = 150        # word space; with both sidebearings this gives a 240-unit gap

def normalize_spacing(font):
    """Give every letter a proportional advance: ink width plus two even sidebearings.

    The source letters all advance 1981 units, which leaves uneven gaps (76 to 759)
    between neighbouring glyphs. Redrawing each outline shifted so the ink starts at
    SPACING_SB and advancing by ink width + 2 * SPACING_SB makes every gap identical.
    """
    top = font["CFF "].cff.topDictIndex[0]
    chars = top.CharStrings
    gs = font.getGlyphSet()
    for name in list(chars.charStrings):
        if not name.startswith("inc."):
            continue
        adv, _ = font["hmtx"].metrics[name]
        if not adv:
            continue
        bp = BoundsPen(gs)
        gs[name].draw(bp)
        if bp.bounds is None:
            continue
        xmin, _, xmax, _ = bp.bounds
        dx = SPACING_SB - xmin
        new_adv = round((xmax - xmin) + 2 * SPACING_SB)
        pen = T2CharStringPen(new_adv, None)
        gs[name].draw(TransformPen(pen, (1, 0, 0, 1, dx, 0)))
        chars.charStringsIndex[chars.charStrings[name]] = pen.getCharString(
            private=top.Private, globalSubrs=top.GlobalSubrs)
        font["hmtx"].metrics[name] = (new_adv, round(xmin + dx))
    if "space" in font["hmtx"].metrics:
        font["hmtx"].metrics["space"] = (SPACE_ADV, font["hmtx"].metrics["space"][1])

def drop_ligature(font, components):
    """Remove one ligature rule, e.g. n+c+i -> nci, so the sequence decomposes."""
    if "GSUB" not in font:
        return
    for lookup in font["GSUB"].table.LookupList.Lookup:
        if lookup.LookupType != 4:
            continue
        for st in lookup.SubTable:
            for first in list(st.ligatures):
                kept = [l for l in st.ligatures[first]
                        if (first,) + tuple(l.Component) != components]
                if kept:
                    st.ligatures[first] = kept
                else:
                    del st.ligatures[first]

def add_punct_and_digits(font, w, italic):
    for name, (cps, dw, sb, strokes) in GLYPHS.items():
        adv = dw + MAX_W + 2 * sb
        add_glyph(font, name, build_polys(strokes, w, italic, sb, dw), adv)
        for sub in font["cmap"].tables:
            if sub.isUnicode():
                for cp in cps:
                    sub.cmap[cp] = name

# ---------------------------------------------------------------- metadata
def set_name(font, nid, text):
    for plat, enc, lang in ((3, 1, 0x409), (1, 0, 0)):
        font["name"].setName(text, nid, plat, enc, lang)

def drop_name(font, nid):
    font["name"].names = [n for n in font["name"].names if n.nameID != nid]

LICENSE_TEXT = ("This Font Software is licensed under the SIL Open Font License, Version 1.1. "
                "This license is available with a FAQ at: https://openfontlicense.org")

def write_metadata(font, suffix):
    wkey, italic, sub = STYLES[suffix]
    fam = CFG["family"]
    ps = f"{fam}-{suffix}"
    parts = [int(p) for p in CFG["version"].split(".")]
    major, minor = parts[0], parts[1]
    patch = parts[2] if len(parts) > 2 else 0
    ver_str = f"{major}.{minor * 100 + patch:03d}"     # 1.1.2 -> 1.102
    copyright_ = f"Copyright {CFG['year']} The {fam} Project Authors ({CFG['repo_url']})"
    light = wkey == "Light"
    legacy_family = f"{fam} Light" if light else fam
    legacy_sub = {"Light": "Regular", "LightItalic": "Italic"}.get(suffix, sub)
    set_name(font, 0, copyright_)
    set_name(font, 1, legacy_family)
    set_name(font, 2, legacy_sub)
    set_name(font, 3, f"{ver_str};{CFG['vendor_id']};{ps}")
    set_name(font, 4, f"{fam} {sub}")
    set_name(font, 5, f"Version {ver_str}")
    set_name(font, 6, ps)
    set_name(font, 8, CFG["designer"])
    set_name(font, 9, CFG["designer"])
    set_name(font, 10, "Incung (Kerinci) script. Type Latin text to get Incung syllables through "
                       "OpenType substitution; glyphs are also encoded at U+E000. Includes digits and punctuation. "
                       f"Contact: {CFG['designer_email']}, {CFG['designer_phone']}.")
    set_name(font, 11, CFG["repo_url"])
    set_name(font, 12, CFG["designer_url"])
    set_name(font, 13, LICENSE_TEXT)
    set_name(font, 14, "https://openfontlicense.org")
    if light:   # group Light under the "Incung" family in font menus
        set_name(font, 16, fam)
        set_name(font, 17, sub)
    else:
        drop_name(font, 16); drop_name(font, 17)
    font["head"].fontRevision = float(ver_str)
    font["OS/2"].achVendID = CFG["vendor_id"].ljust(4)[:4]
    font["OS/2"].fsType = 0

# ---------------------------------------------------------------- TTF
def otf_to_ttf(font):
    order = font.getGlyphOrder()
    gs = font.getGlyphSet()
    glyf = newTable("glyf"); glyf.glyphOrder = order; glyf.glyphs = {}
    for g in order:
        pen = TTGlyphPen(gs)
        gs[g].draw(Cu2QuPen(pen, 1.0, reverse_direction=True))
        glyf.glyphs[g] = pen.glyph()
    font["loca"] = newTable("loca"); font["glyf"] = glyf
    del font["CFF "]
    glyf.compile(font)
    for g in order:
        gl = glyf[g]
        adv = font["hmtx"].metrics[g][0]
        font["hmtx"].metrics[g] = (adv, getattr(gl, "xMin", 0) if gl.numberOfContours else 0)
    maxp = newTable("maxp"); maxp.tableVersion = 0x00010000
    maxp.numGlyphs = len(order)
    for f_ in ("maxZones", ):
        setattr(maxp, f_, 1)
    for f_ in ("maxTwilightPoints", "maxStorage", "maxFunctionDefs", "maxInstructionDefs",
               "maxStackElements", "maxSizeOfInstructions", "maxComponentElements",
               "maxPoints", "maxContours", "maxCompositePoints", "maxCompositeContours",
               "maxComponentDepth"):
        setattr(maxp, f_, 0)
    font["maxp"] = maxp
    post = font["post"]; post.formatType = 2.0; post.extraNames = []; post.mapping = {}; post.glyphOrder = order
    font.sfntVersion = "\x00\x01\x00\x00"
    gasp = newTable("gasp"); gasp.version = 1; gasp.gaspRange = {0xFFFF: 0x000F}; font["gasp"] = gasp
    removeOverlaps(font)
    glyf = font["glyf"]
    for g in order:
        gl = glyf[g]
        if gl.numberOfContours:
            gl.recalcBounds(glyf)
            font["hmtx"].metrics[g] = (font["hmtx"].metrics[g][0], gl.xMin)
    maxp.recalc(font)

# ---------------------------------------------------------------- main
def main():
    for d in ("fonts/otf", "fonts/ttf", "fonts/webfonts", "docs/fonts"):
        (ROOT / d).mkdir(parents=True, exist_ok=True)
    for suffix, (wkey, italic, _) in STYLES.items():
        src = SRC / f"Incung-{suffix}.otf"
        font = TTFont(src)
        drop_ligature(font, NCI_LIGATURE)
        normalize_spacing(font)
        add_punct_and_digits(font, STROKE[wkey], italic)
        write_metadata(font, suffix)
        font["OS/2"].recalcAvgCharWidth(font)
        otf = ROOT / "fonts/otf" / f"Incung-{suffix}.otf"
        font.save(otf)

        ttf_font = TTFont(otf)
        otf_to_ttf(ttf_font)
        ttf = ROOT / "fonts/ttf" / f"Incung-{suffix}.ttf"
        ttf_font.save(ttf)

        w = TTFont(ttf); w.flavor = "woff2"
        woff = ROOT / "fonts/webfonts" / f"Incung-{suffix}.woff2"
        w.save(woff)
        shutil.copy(woff, ROOT / "docs/fonts" / woff.name)
        print("built", suffix, otf.stat().st_size, ttf.stat().st_size, woff.stat().st_size)

if __name__ == "__main__":
    main()
