"""Build the original round-dot display numerals. Requires fonttools.

Only numeric/punctuation glyphs are included. Labels and units fall back to
the skin font. Run from any directory: python tools/build-dot-numbers.py.
"""
from pathlib import Path
from math import cos, sin, pi
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# Original 5 x 7 grids, with the open diagonals and round dots of an LED display.
GRIDS = {
    '0': ['01110','10001','10001','10001','10001','10001','01110'],
    '1': ['00100','01100','00100','00100','00100','00100','00100'],
    '2': ['01110','10001','00001','00110','01000','10000','11111'],
    '3': ['11111','00010','00100','00010','00001','10001','01110'],
    '4': ['00010','00110','01010','10010','11111','00010','00010'],
    '5': ['11111','10000','10000','11110','00001','10001','01110'],
    '6': ['00110','01000','10000','11110','10001','10001','01110'],
    '7': ['11111','00001','00010','00100','01000','01000','01000'],
    '8': ['01110','10001','10001','01110','10001','10001','01110'],
    '9': ['01110','10001','10001','01111','00001','00010','01100'],
    '.': ['0','0','0','0','0','0','1'],
    ':': ['0','0','1','0','1','0','0'],
    '-': ['00000','00000','00000','11111','00000','00000','00000'],
}

def dot(pen, x, y, radius=39):
    pen.moveTo((x + radius, y))
    # Eight quadratic arcs, clockwise contours, sub-unit approximation error.
    for i in range(8):
        a, b = -i*pi/4, -(i+1)*pi/4
        m = (a+b)/2
        pen.qCurveTo((x+radius/cos(pi/8)*cos(m), y+radius/cos(pi/8)*sin(m)),
                     (x+radius*cos(b), y+radius*sin(b)))
    pen.closePath()

def build(heavy=False, compact=False):
    names={c: 'uni%04X' % ord(c) for c in GRIDS}
    order=['.notdef']+list(names.values())
    glyphs={'.notdef': TTGlyphPen(None).glyph()}
    metrics={'.notdef': (560,0)}
    for c, rows in GRIDS.items():
        pen=TTGlyphPen(None)
        for row, values in enumerate(rows):
            for col, on in enumerate(values):
                if on=='1': dot(pen,60+col*100,100+(6-row)*105,46 if heavy else 39)
        glyphs[names[c]]=pen.glyph()
        metrics[names[c]]=(200 if c=='.' else 240 if c==':' else 560,14 if heavy else 21)
        if compact and c == '1':
            metrics[names[c]] = (300, 21)
    fb=FontBuilder(1000,isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({**{ord(c):n for c,n in names.items()},0x2212:names['-']})
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=850,descent=-150)
    family='Liquid Dot Numbers Compact' if compact else 'Liquid Dot Numbers Heavy' if heavy else 'Liquid Dot Numbers'
    fb.setupNameTable({'familyName':family,'styleName':'Regular',
        'uniqueFontIdentifier':family.replace(' ','')+'-1.0','fullName':family+' Regular',
        'psName':family.replace(' ','')+'-Regular','version':'Version 1.0',
        'copyright':'Original numeric grid font for the Liquid Aqua maintained fork.',
        'licenseDescription':'Distributed under the same license as this repository.'})
    fb.setupOS2(sTypoAscender=850,sTypoDescender=-150,sTypoLineGap=0,
               usWinAscent=850,usWinDescent=150,sCapHeight=769,sxHeight=769,fsType=0)
    fb.setupPost()
    fb.setupMaxp()
    # Stable generated asset: do not put the build wall-clock into the font.
    fb.font['head'].created=fb.font['head'].modified=3868732800
    fb.font.recalcTimestamp=False
    fb.font.flavor='woff'
    out=Path(__file__).resolve().parents[1]/('dot-numbers-compact.woff' if compact else 'dot-numbers-heavy.woff' if heavy else 'dot-numbers.woff')
    fb.save(out)
    print(f'Built {out.name}: {out.stat().st_size} bytes')

if __name__=='__main__':
    build()
    build(heavy=True)
    build(compact=True)
