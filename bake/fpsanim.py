# Adds 8 frames to every row of the Family Portrait sheet: 4 dance frames and 4 smoking frames.
# In:  /tmp/fps_combined.png (440 x 924: 21 rows x 10 frames)    Out: /tmp/fps_full.png (792 x 924: 21 rows x 18 frames)
# Columns 10-13 dance (lean right with an arm up, bounce down, lean left with the other arm up, a little hop),
# columns 14-17 smoking (cigarette held low, hand coming up, at the lips with the ember bright, breathing out smoke).
from PIL import Image

src = Image.open('/tmp/fps_combined.png').convert('RGBA')
OUT = Image.new('RGBA', (44 * 18, 44 * 21), (0, 0, 0, 0)); OUT.paste(src, (0, 0))
OUTL = (14, 12, 11, 255)
SKIN = [(200, 160, 128), (200, 154, 116), (212, 168, 130), (216, 176, 140), (212, 170, 134), (216, 176, 140), (220, 180, 144)]
PAPER, EMBER, HOT, SMOKE1, SMOKE2 = (236, 232, 222, 255), (201, 61, 33, 255), (254, 66, 22, 255), (150, 150, 156, 255), (118, 118, 126, 255)

def bbox(im):
    b = im.getbbox(); return b if b else (16, 16, 28, 42)
def outline(im):
    P = im.load(); A = [[P[x, y][3] > 0 for y in range(44)] for x in range(44)]
    for x in range(44):
        for y in range(44):
            if A[x][y]: continue
            if any(0 <= x + dx < 44 and 0 <= y + dy < 44 and A[x + dx][y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): P[x, y] = OUTL
def strip_outline(im):
    """take the dark outline off (so a moved figure can be outlined again cleanly)"""
    P = im.load()
    for x in range(44):
        for y in range(44):
            if P[x, y][:3] == OUTL[:3]:
                # keep dark pixels that are inside the figure (eyes, boots): only drop ones touching transparency
                if any(not (0 <= x + dx < 44 and 0 <= y + dy < 44) or P[x + dx, y + dy][3] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): P[x, y] = (0, 0, 0, 0)
def sample(im, x, y):
    P = im.load(); c = P[x, y]
    return c if c[3] > 0 and c[:3] != OUTL[:3] else None
def body_col(im, b):
    cx = (b[0] + b[2]) // 2
    for y in range(b[1] + 8, b[3]):
        for x in (cx, cx - 1, cx + 1):
            c = sample(im, x, y)
            if c: return c
    return (90, 90, 90, 255)

def shear(im, k, top_rows_only=39):
    """lean: each row above the boots shifts sideways in proportion to its height"""
    out = Image.new('RGBA', (44, 44)); S = im.load(); O = out.load()
    for y in range(44):
        dx = 0 if y >= top_rows_only else int(round((top_rows_only - y) * k))
        for x in range(44):
            if S[x, y][3] and 0 <= x + dx < 44: O[x + dx, y] = S[x, y]
    return out
def shift(im, dy):
    out = Image.new('RGBA', (44, 44)); out.paste(im, (0, dy)); return out
def squash(im, row):
    """bend the knees: everything above `row` comes down a pixel"""
    out = Image.new('RGBA', (44, 44)); S = im.load(); O = out.load()
    for y in range(44):
        for x in range(44):
            if not S[x, y][3]: continue
            ny = y + 1 if y < row else y
            if ny < 44: O[x, ny] = S[x, y]
    return out
def arm(im, sx, sy, ex, ey, col, hand):
    P = im.load(); n = max(abs(ex - sx), abs(ey - sy), 1)
    for i in range(n + 1):
        x = round(sx + (ex - sx) * i / n); y = round(sy + (ey - sy) * i / n)
        if 0 <= x < 44 and 0 <= y < 44: P[x, y] = col
    if 0 <= ex < 44 and 0 <= ey < 44: P[ex, ey] = hand

for r in range(21):
    who = r % 7
    base = src.crop((0, r * 44, 44, r * 44 + 44)); strip_outline(base)
    b = bbox(base); top, rx, lx = b[1], b[2] - 1, b[0]; H = b[3] - b[1]
    sleeve = tuple(max(0, int(v * .82)) for v in body_col(base, b)[:3]) + (255,)
    skin = SKIN[who] + (255,)
    sh_y = top + (6 if H > 22 else 5)
    # ---- dancing ----
    d0 = shear(base, .07); arm(d0, rx, sh_y, rx + 3, sh_y - 5, sleeve, skin); arm(d0, lx + 1, sh_y + 2, lx - 2, sh_y + 5, sleeve, skin)
    d1 = squash(base, top + H // 2); arm(d1, rx, sh_y + 2, rx + 3, sh_y + 1, sleeve, skin); arm(d1, lx, sh_y + 2, lx - 3, sh_y + 1, sleeve, skin)
    d2 = shear(base, -.07); arm(d2, lx, sh_y, lx - 3, sh_y - 5, sleeve, skin); arm(d2, rx - 1, sh_y + 2, rx + 2, sh_y + 5, sleeve, skin)
    d3 = shift(base, -2); arm(d3, rx, sh_y - 2, rx + 2, sh_y - 7, sleeve, skin); arm(d3, lx, sh_y - 2, lx - 2, sh_y - 7, sleeve, skin)
    # ---- smoking ----
    # the face: the rightmost solid pixel in the head's rows
    P = base.load(); fx = max([x for x in range(44) for y in range(top + 1, top + 5) if P[x, y][3]] or [rx])
    mouth = top + 3
    s0 = base.copy(); hx, hy = rx, top + (13 if H > 22 else 10)                  # held low by the hip, a thin trail of smoke
    arm(s0, rx - 1, sh_y + 2, hx, hy, sleeve, skin); s = s0.load()
    for (x, y, c) in ((hx + 1, hy, PAPER), (hx + 2, hy, PAPER), (hx + 3, hy, EMBER), (hx + 3, hy - 2, SMOKE2), (hx + 4, hy - 4, SMOKE2), (hx + 3, hy - 6, SMOKE1)):
        if 0 <= x < 44 and 0 <= y < 44: s[x, y] = c
    s1 = base.copy(); arm(s1, rx - 1, sh_y + 2, fx + 1, mouth + 3, sleeve, skin); s = s1.load()     # coming up
    for (x, y, c) in ((fx + 2, mouth + 3, PAPER), (fx + 3, mouth + 2, EMBER)):
        if 0 <= x < 44 and 0 <= y < 44: s[x, y] = c
    s2 = base.copy(); arm(s2, rx - 1, sh_y + 2, fx + 1, mouth + 1, sleeve, skin); s = s2.load()     # at the lips: the ember flares
    for (x, y, c) in ((fx + 1, mouth, PAPER), (fx + 2, mouth, PAPER), (fx + 3, mouth, HOT), (fx + 4, mouth, EMBER)):
        if 0 <= x < 44 and 0 <= y < 44: s[x, y] = c
    s3 = base.copy(); arm(s3, rx - 1, sh_y + 2, hx, hy - 2, sleeve, skin); s = s3.load()           # breathing out: a cloud from the face
    for (x, y, c) in ((hx + 1, hy - 2, PAPER), (hx + 2, hy - 2, EMBER),
                      (fx + 2, mouth, SMOKE1), (fx + 3, mouth - 1, SMOKE1), (fx + 4, mouth - 1, SMOKE2), (fx + 4, mouth - 2, SMOKE1), (fx + 5, mouth - 3, SMOKE1),
                      (fx + 5, mouth - 2, SMOKE2), (fx + 6, mouth - 4, SMOKE2), (fx + 4, mouth - 4, SMOKE1), (fx + 6, mouth - 6, SMOKE1), (fx + 5, mouth - 7, SMOKE2)):
        if 0 <= x < 44 and 0 <= y < 44: s[x, y] = c
    for i, f in enumerate((d0, d1, d2, d3, s0, s1, s2, s3)):
        outline(f); OUT.paste(f, ((10 + i) * 44, r * 44))
OUT.save('/tmp/fps_full.png')
prev = Image.new('RGBA', OUT.size, (190, 190, 190, 255)); prev.alpha_composite(OUT); prev.crop((400, 0, 792, 924)).resize((392 * 3, 924 * 3), Image.NEAREST).save('/tmp/fps_anim_prev.png')
print('ok', OUT.size)
