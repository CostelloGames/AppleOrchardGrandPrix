# The "Shroud" patch for the Family Portrait family: slimmer, more serious figures with small heads under the same cloaks,
# and the same figures with the cloaks off. Same feet, same height, same frames as the original sheet:
# per row 10 frames of 44 x 44: idle front, idle back, walk front x4, walk back x4. Front = facing right (3/4), back = walking away.
# Output: a combined sheet of 21 rows: 0-6 the original family, 7-13 Shroud with cloaks, 14-20 Shroud without.
import base64, io, re, sys
from PIL import Image

SRC = '/home/claude/orchard/src/fpsprite.js'
OUT = '/tmp/fps_combined.png'
src = open(SRC).read()
b64 = re.search(r"FPS_SHEET = '(data:image/png;base64,[^']+)'", src).group(1).split(',', 1)[1]
orig = Image.open(io.BytesIO(base64.b64decode(b64))).convert('RGBA')

def hx(s): s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
def mul(c, k): return tuple(max(0, min(255, int(v * k))) for v in c[:3]) + (255,)
OUTL = hx('0e0c0b')

# name, height (px, feet included), cloak base, cloak light, accent (belt/strap/stripes), skin, hair, hair style, shirt, trousers, skirt?
CH = [
  ('Grandpa',        26, '5a4e40', '736351', '383028', 'c8a080', 'b8b4ac', 'short_grey', '6e5e4a', '3a342c', False),
  ('Elder son',      26, '3d4533', '4e5841', '262b1f', 'c89a74', '3a2a1e', 'short',      '5a6448', '2e3226', False),
  ('Younger son',    25, '6a4a32', '875e40', '412d1e', 'd4a882', '1e1814', 'shaggy',     '7a5a3e', '34281e', False),
  ('Wife',           25, '7a6a4a', '9c875e', 'a04332', 'd8b08c', '5a3020', 'long',       '8a7a56', '4a3e2c', True),
  ('Daughter',       24, '4a3e4e', '5e4f63', '7f5832', 'd4aa86', '2a1e18', 'tail',       '5e4f63', '332b36', True),
  ('Grandson',       20, '4a5560', '5e6c7a', '333b43', 'd8b08c', '6a4a2a', 'short',      '5e6c7a', '2e363d', False),
  ('Granddaughter',  18, '867636', 'ab9745', '94473a', 'dcb490', '94473a', 'bob',        'ab9745', '552921', True),
]
CX = 22; FEET = 41

def frame(c, cloak, back, phase, walking):
    """draw one 44x44 frame; phase 0..3 of the walk"""
    name, H, cb, cl, ac, sk, hair, hs, shirt, pants, skirt = c
    cb, cl, ac, sk, hair, shirt, pants = map(hx, (cb, cl, ac, sk, hair, shirt, pants))
    shade = mul(cb, .72); deep = mul(cb, .55)
    im = Image.new('RGBA', (44, 44), (0, 0, 0, 0)); P = im.load()
    def px(x, y, col):
        if 0 <= x < 44 and 0 <= y < 44: P[x, y] = col
    def row(y, x0, x1, col):
        for x in range(x0, x1 + 1): px(x, y, col)
    kid = H < 22
    bob = 1 if walking and phase in (1, 3) else 0          # up a pixel at the passing steps
    top = FEET - H + 1 - bob
    head = 4 if not kid else 4                              # small heads: about 1/6.5 of the height for grown-ups
    neck = top + head
    sh = neck + 1                                           # shoulders
    waist = sh + (7 if not kid else 5)
    hem = FEET - 3                                          # where the cloak ends, above the boots
    # the legs and boots: a walk spreads them, front leg toward the way you face (right)
    spread = [(-1, 1), (0, 0), (1, -1), (0, 0)][phase] if walking else (0, 0)
    lx = CX - 3 + spread[0]; rx = CX + 1 + spread[1]
    for (bx, near) in ((lx, False), (rx, True)):
        bc = mul(pants, .9) if near else mul(pants, .7)
        if not cloak:
            for y in range(waist + 2, FEET - 1): row(y, bx, bx + 1, bc)      # trousers
        row(FEET - 2, bx, bx + 1, hx('1a1512')); row(FEET - 1, bx, bx + 1, hx('1a1512'))
        row(FEET, bx, bx + (1 if back else 2), hx('1a1512'))                    # boots, toes forward when facing right
    if cloak:
        # the hood: small and close, a point at the back of the head
        for i in range(head + 2):
            y = top + i; w = [3, 4, 5, 5, 5, 5][min(i, 5)]; x0 = CX - 2 - (1 if i > 1 else 0)
            row(y, x0, x0 + w - 1, cb)
            px(x0, y, cl)                                                      # light from the left
        if not back:   # the face in the hood's shadow, a glint of skin
            for y in range(top + 1, top + head + 1): row(y, CX + 1, CX + 2, hx('14100e'))
            px(CX + 2, top + 2, mul(sk, .75)); px(CX + 2, top + 3, mul(sk, .55))
        else:
            for y in range(top + 1, top + head + 2): px(CX, y, shade)          # the hood's back seam
        # the cloak: narrow at the shoulders, falling straight, a little wider at the hem; the body under it is slim
        sway = [0, 1, 0, -1][phase] if walking else 0
        for y in range(sh, hem + 1):
            t = (y - sh) / max(1, hem - sh); w = int(round(6 + 2.4 * t)); x0 = CX - w // 2 - (1 if not kid else 0) + (sway if t > .6 else 0)
            row(y, x0, x0 + w - 1, cb); px(x0, y, cl); px(x0 + 1, y, cl if t < .5 else cb); px(x0 + w - 1, y, shade)
            if y > waist and (y - x0) % 7 == 0: px(x0 + 3, y, shade)            # a fold
            if y == hem and (x0 + w) % 2: px(x0 + w - 1, y + 1, deep)           # a ragged hem
        if not back:
            row(waist, CX - 2, CX + 1, ac); px(CX + 1, waist, hx('b89a50'))     # belt and buckle
            for y in range(sh + 2, waist + 4): px(CX + 2, y, shade)             # the arm under the cloak
        else:
            for k in range(waist - sh + 3): px(CX - 2 + k // 2, sh + k, ac)      # the strap across the back
        if name in ('Wife', 'Daughter'):
            for y in (waist + 3, waist + 6): row(y, CX - 3, CX + 2, ac)          # the stripes they had
        if name == 'Granddaughter':
            for i in range(head + 2): row(top + i, CX - 3, CX + 1, hx('94473a') if i < head else cb)
            if not back: row(top + 1, CX + 1, CX + 2, hx('14100e')); px(CX + 2, top + 2, mul(sk, .8))
    else:
        # head: small, skin, hair by style; facing right the face is on the right
        for i in range(head):
            row(top + i, CX - 2, CX + 1, sk)
        hairc = hair
        if back:
            for i in range(head): row(top + i, CX - 2, CX + 1, hairc)
        else:
            row(top, CX - 2, CX + 1, hairc); px(CX - 2, top + 1, hairc); px(CX - 2, top + 2, hairc)
            px(CX + 1, top + 1, hx('1a1512'))                                 # eye
            px(CX + 2, top + 2, sk)                                            # nose
            px(CX + 1, top + 3, mul(sk, .8))                                   # jaw
        if hs == 'long':
            for y in range(top + 1, sh + 3): px(CX - 3, y, hairc); px(CX - 2, y, hairc)
        if hs == 'tail':
            for y in range(top + 1, top + 5): px(CX - 3, y, hairc)
        if hs == 'bob':
            for y in range(top, top + head): px(CX - 3, y, hairc)
        if hs == 'shaggy':
            px(CX - 3, top + 1, hairc); px(CX + 1, top, hairc); px(CX + 2, top, hairc)
        if hs == 'short_grey' and not back:
            px(CX - 1, top, mul(sk, .95))                                     # thinning on top
        row(neck, CX - 1, CX, mul(sk, .85))                                    # neck
        # torso: shoulders 6, waist 4; the shirt shaded from the left
        for y in range(sh, waist + 1):
            t = (y - sh) / max(1, waist - sh); w = 6 if t < .3 else 5 if t < .7 else 4; x0 = CX - w // 2 - 1
            row(y, x0, x0 + w - 1, shirt); px(x0, y, mul(shirt, 1.18)); px(x0 + w - 1, y, mul(shirt, .75))
        row(waist + 1, CX - 3, CX, hx('241c16'));
        if not back: px(CX, waist + 1, hx('b89a50'))
        if skirt:
            for y in range(waist + 1, FEET - 3):
                t = (y - waist) / max(1, FEET - 3 - waist); w = int(4 + 3 * t); x0 = CX - w // 2 - 1
                row(y, x0, x0 + w - 1, pants); px(x0, y, mul(pants, 1.2)); px(x0 + w - 1, y, mul(pants, .7))
        # the near arm swings with the walk; the hand at hip height
        sw = [1, 0, -1, 0][phase] if walking else 0
        ax = CX + (1 if not back else -3)
        for y in range(sh + 1, waist + 3): px(ax + (sw if y > waist - 1 else 0), y, mul(shirt, .82))
        px(ax + sw, waist + 3, sk)
    # outline: a dark line round everything
    A = [[P[x, y][3] > 0 for y in range(44)] for x in range(44)]
    for x in range(44):
        for y in range(44):
            if A[x][y]: continue
            if any(0 <= x + dx < 44 and 0 <= y + dy < 44 and A[x + dx][y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): P[x, y] = OUTL
    return im

sheet = Image.new('RGBA', (440, 44 * 21), (0, 0, 0, 0))
sheet.paste(orig, (0, 0))
for v, cloak in ((1, True), (2, False)):
    for r, c in enumerate(CH):
        for f in range(10):
            back = f in (1,) or f >= 6; walking = f >= 2; phase = (f - 2) % 4 if walking else 0
            sheet.paste(frame(c, cloak, back, phase, walking), (f * 44, (v * 7 + r) * 44))
sheet.save(OUT)
prev = Image.new('RGBA', sheet.size, (190, 190, 190, 255)); prev.alpha_composite(sheet); prev.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save('/tmp/fps_preview.png')
print('ok', sheet.size)
