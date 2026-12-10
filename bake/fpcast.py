# Twenty new people without cloaks, drawn in a new style: small heads, slim bodies, thin one-pixel legs that meet at the hip
# and open into a thin V when walking, small dark boots. Each: idle front (facing right), walk front x4, idle back, walk back x4.
# Writes /tmp/cast_preview.png (a labelled lineup) and /tmp/cast_rows.png (20 rows x 10 frames, 44 x 44 each).
from PIL import Image, ImageDraw, ImageFont

def hx(s): s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
def mul(c, k): return tuple(max(0, min(255, int(v * k))) for v in c[:3]) + (255,)
OUTL = (14, 12, 11, 255); BOOT = hx('1c1714'); CX = 22; FEET = 41

# name, height, skin, hair, hair style, top, top style, bottom, bottom style, extra
CAST = [
  ('Old farmer',      26, 'c89a7a', 'c8c4bc', 'cap',     '6a7a8a', 'overalls', '4a5a6a', 'trousers', 'beard'),
  ('Lanky drifter',   28, 'c8a080', '3a2a1e', 'short',   '3e3a34', 'longcoat', '2a2622', 'trousers', ''),
  ('Woman in shawl',  25, 'd8b08c', '5a3020', 'long',    '8a3a3a', 'shawl',    '5a4a3a', 'longdress', ''),
  ('Ponytail',        25, 'd4aa86', 'a87a3a', 'tail',    '4a6a8a', 'jacket',   '3a4a6a', 'trousers', ''),
  ('Hoodie teen',     24, 'b8865e', '1e1814', 'hood',    '5a5a62', 'hoodie',   '2e3a4a', 'trousers', ''),
  ('Grandmother',     23, 'dcb898', 'dcdcd8', 'bun',     '8a6a8a', 'cardigan', '4a3a4a', 'skirt',    ''),
  ('Man in a suit',   26, 'c8a080', '2a2018', 'parted',  '2e3036', 'suit',     '2e3036', 'trousers', 'tie'),
  ('Bob and boots',   25, 'e0bc98', '1a1412', 'bob',     '9a6a3a', 'shortcoat','2a2a2e', 'trousers', ''),
  ('Boy',             18, 'd4aa86', '6a4a2a', 'short',   'c84a3a', 'tee',      '3a4a6a', 'shorts',   ''),
  ('Girl',            17, 'dcb490', 'b8622a', 'pigtails','6a8ac8', 'tee',      '6a8ac8', 'dress',    ''),
  ('Hunter',          26, 'c49272', '4a3020', 'beanie',  'a83a2a', 'plaid',    '4a4030', 'trousers', ''),
  ('Curly',           25, '8a5a3a', '1a1210', 'curly',   'c8b48a', 'sweater',  '5a3a2a', 'longdress',''),
  ('Mechanic',        26, 'c89a74', '3a2a1e', 'cap',     '4a6a4a', 'coveralls','4a6a4a', 'trousers', ''),
  ('Preacher',        27, 'c8a888', '6a6a6a', 'widehat', '1e1e22', 'longcoat', '1e1e22', 'trousers', 'collar'),
  ('Big beard',       27, 'c88a6a', '6a3a1a', 'short',   '7a5a3a', 'vest',     '3a3a3a', 'trousers', 'beard'),
  ('Cook',            25, 'd8b08c', '3a2418', 'braid',   '8a5a4a', 'apron',    '5a3a3a', 'skirt',    ''),
  ('Buzzcut',         26, 'a87050', '2a1e14', 'buzz',    'd8d8d0', 'tank',     '3a4050', 'trousers', ''),
  ('Old man, cane',   24, 'c8a080', 'e0e0dc', 'bald',    '6a5a4a', 'jacket',   '4a4038', 'trousers', 'cane'),
  ('Raincoat',        25, 'e0bc98', '8a4a2a', 'tail',    'd8b830', 'raincoat', '3a3a42', 'trousers', ''),
  ('Woman in black',  26, 'e8d0c0', '0e0c0c', 'long',    '1a1618', 'longdress','1a1618', 'longdress',''),
]

def frame(c, back, phase, walking):
    name, H, sk, hair, hs, top, ts, bot, bs, extra = c
    sk, hair, top, bot = hx(sk), hx(hair), hx(top), hx(bot)
    im = Image.new('RGBA', (44, 44), (0, 0, 0, 0)); P = im.load()
    def px(x, y, col):
        if 0 <= x < 44 and 0 <= y < 44 and col: P[x, y] = col
    def row(y, x0, x1, col):
        for x in range(x0, x1 + 1): px(x, y, col)
    kid = H < 20
    bob = 1 if walking and phase in (1, 3) else 0
    t = FEET - H + 1 - bob
    hh = 4                                    # head height
    sh = t + hh + 1                           # shoulders
    hip = sh + (5 if kid else 7)
    # ---- legs: one pixel each, meeting at the hip; walking opens them into a thin V (front foot forward = right) ----
    spread = [2, 1, -2, 1][phase] if walking else 0      # front foot ahead (+) or behind (-)
    legtop = hip + 1
    for leg, sgn, col in ((0, 1, mul(bot, 1.0)), (1, -1, mul(bot, .72))):
        d = spread * sgn if walking else (0 if leg == 0 else -1)
        n = FEET - 1 - legtop
        for i in range(n + 1):
            y = legtop + i; x = CX + round(d * i / max(1, n)) + (0 if walking else 0)
            if not walking: x = CX + (0 if leg == 0 else -1)
            px(x, y, col)
        fx = CX + (d if walking else (0 if leg == 0 else -1))
        px(fx, FEET, BOOT); px(fx + (0 if back else 1), FEET, BOOT); px(fx, FEET - 1, BOOT)
    # ---- skirts and dresses over the legs ----
    if bs in ('skirt', 'longdress', 'dress'):
        end = {'skirt': FEET - 6, 'longdress': FEET - 2, 'dress': FEET - 5}[bs]
        for y in range(hip, end + 1):
            u = (y - hip) / max(1, end - hip); w = int(3 + 2.5 * u); x0 = CX - w // 2
            row(y, x0, x0 + w - 1, bot); px(x0, y, mul(bot, 1.2)); px(x0 + w - 1, y, mul(bot, .75))
    if bs == 'shorts':
        row(hip + 1, CX - 1, CX + 1, bot); row(hip + 2, CX - 1, CX + 1, bot)
    # ---- body ----
    sw = 4 if not kid else 3
    for y in range(sh, hip + 1):
        u = (y - sh) / max(1, hip - sh); w = sw if u < .6 else sw - 1; x0 = CX - w // 2
        row(y, x0, x0 + w - 1, top); px(x0, y, mul(top, 1.18)); px(x0 + w - 1, y, mul(top, .78))
    if ts in ('longcoat', 'raincoat'):
        for y in range(hip, FEET - (4 if ts == 'longcoat' else 6)):
            u = (y - hip) / 8; w = int(4 + u * 1.5); x0 = CX - w // 2
            row(y, x0, x0 + w - 1, top); px(x0, y, mul(top, 1.18)); px(x0 + w - 1, y, mul(top, .7))
    if ts == 'shortcoat':
        for y in range(hip, hip + 3): row(y, CX - 2, CX + 1, top)
    if ts == 'overalls' and not back:
        row(sh + 1, CX - 1, CX, hx('d8d0c0')); px(CX - 1, sh + 2, hx('d8d0c0'))
    if ts == 'plaid':
        for y in range(sh, hip + 1, 2): px(CX - 1, y, hx('2a1a14')); px(CX + 1, y + 1, hx('2a1a14'))
    if ts == 'apron' and not back:
        for y in range(sh + 2, hip + 4): px(CX, y, hx('e8e4da')); px(CX + 1, y, hx('e8e4da'))
    if ts == 'vest': px(CX, sh + 1, hx('d8d0c0')); px(CX, sh + 2, hx('d8d0c0'))
    if ts == 'tank': px(CX - 2, sh, sk); px(CX + 1, sh, sk)
    if ts == 'hoodie' and not back: px(CX, sh + 3, mul(top, .7)); px(CX + 1, sh + 3, mul(top, .7))
    if ts == 'shawl':
        for y in range(sh, sh + 4): row(y, CX - 3 + (y - sh) // 2, CX + 2 - (y - sh) // 2, hx('6a2a2a'))
    if extra == 'tie' and not back:
        for y in range(sh, sh + 4): px(CX + 1, y, hx('8a2a2a'))
    if extra == 'collar' and not back: px(CX + 1, sh, hx('e8e8e0'))
    row(hip, CX - 2, CX + 1, mul(top, .6)) if ts in ('jacket', 'suit', 'overalls', 'coveralls', 'tee', 'tank', 'plaid', 'hoodie', 'sweater', 'vest') else None
    # ---- the near arm: one pixel, swinging with the walk; a hand at the end ----
    sw2 = [1, 0, -1, 0][phase] if walking else 0
    ax = CX + 2 if not back else CX - 3
    arm_end = hip + 2
    for y in range(sh + 1, arm_end):
        k = (y - sh) / max(1, arm_end - sh); px(ax + round(sw2 * k), y, mul(top, .8))
    px(ax + sw2, arm_end, sk)
    if extra == 'cane' and not back:
        for y in range(arm_end, FEET + 1): px(ax + sw2 + 1, y, hx('5a3a20'))
    # ---- neck and head ----
    px(CX - 1, sh - 1, mul(sk, .85)); px(CX, sh - 1, mul(sk, .85))
    for i in range(hh): row(t + i, CX - 2, CX + 1, sk)
    if back:
        for i in range(hh - (0 if hs not in ('bald', 'buzz') else 2)): row(t + i, CX - 2, CX + 1, hair)
    else:
        row(t, CX - 2, CX + 1, hair); px(CX - 2, t + 1, hair); px(CX - 2, t + 2, hair)
        px(CX + 1, t + 1, hx('1a1512')); px(CX + 2, t + 2, sk)
        if extra == 'beard': row(t + 3, CX - 1, CX + 1, hair); px(CX + 1, t + 2, hair); row(t + 4, CX - 1, CX + 1, hair)
    if hs == 'bald':
        row(t, CX - 2, CX + 1, sk); px(CX - 2, t + 1, hair); px(CX - 2, t + 2, hair)
    if hs == 'buzz': row(t, CX - 2, CX + 1, mul(hair, 1.4))
    if hs == 'long':
        for y in range(t, sh + 3): px(CX - 3, y, hair); px(CX - 2, y, hair)
    if hs == 'tail':
        for y in range(t + 1, t + 6): px(CX - 3, y, hair)
    if hs == 'braid':
        for y in range(t + 1, sh + 5): px(CX - 3, y, hair if (y % 2) else mul(hair, .7))
    if hs == 'bun': row(t - 1, CX - 2, CX - 1, hair); row(t - 2, CX - 2, CX - 1, hair)
    if hs == 'bob':
        for y in range(t, t + 4): px(CX - 3, y, hair)
        if not back: px(CX + 1, t + 3, hair)
    if hs == 'pigtails': px(CX - 3, t + 2, hair); px(CX - 3, t + 3, hair); px(CX + 2, t + 2, hair) if back else None
    if hs == 'curly':
        row(t - 1, CX - 2, CX + 1, hair); px(CX - 3, t, hair); px(CX - 3, t + 1, hair); px(CX - 3, t + 2, hair); px(CX + 2, t, hair)
    if hs == 'cap':
        row(t - 1, CX - 2, CX + 1, mul(hx(c[5]), .9)); row(t, CX - 2, CX + 1, mul(hx(c[5]), .9))
        if not back: px(CX + 2, t, mul(hx(c[5]), .7)); px(CX + 3, t, mul(hx(c[5]), .7))
    if hs == 'beanie': row(t - 1, CX - 2, CX + 1, hx('3a4a3a')); row(t, CX - 2, CX + 1, hx('3a4a3a')); px(CX - 1, t - 2, hx('3a4a3a'))
    if hs == 'widehat': row(t, CX - 4, CX + 3, hx('16161a')); row(t - 1, CX - 2, CX + 1, hx('16161a')); row(t - 2, CX - 2, CX + 1, hx('16161a'))
    if hs == 'hood':
        row(t - 1, CX - 2, CX + 1, top); px(CX - 3, t, top); px(CX - 3, t + 1, top); px(CX - 3, t + 2, top); row(t, CX - 2, CX + 1, top)
        if back:
            for i in range(hh): row(t + i, CX - 2, CX + 1, top)
    # ---- outline ----
    A = [[P[x, y][3] > 0 for y in range(44)] for x in range(44)]
    for x in range(44):
        for y in range(44):
            if not A[x][y] and any(0 <= x + dx < 44 and 0 <= y + dy < 44 and A[x + dx][y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): P[x, y] = OUTL
    return im

rows = Image.new('RGBA', (440, 44 * len(CAST)), (0, 0, 0, 0))
for r, c in enumerate(CAST):
    for f in range(10):
        back = f == 1 or f >= 6; walking = f >= 2; phase = (f - 2) % 4 if walking else 0
        rows.paste(frame(c, back, phase, walking), (f * 44, r * 44))
rows.save('/tmp/cast_rows.png')
# a lineup to look at: 20 people in a grid, each with idle front, the four walking frames and idle back
S = 4; cw = 6 * 30; ch = 44 + 14
prev = Image.new('RGBA', (5 * cw * S // 1, 4 * ch * S), (58, 60, 66, 255)); d = ImageDraw.Draw(prev)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13 * S // 2)
except Exception: font = None
for i, c in enumerate(CAST):
    gx, gy = (i % 5) * cw * S, (i // 5) * ch * S
    for j, f in enumerate((0, 2, 3, 4, 5, 1)):
        fr = rows.crop((f * 44 + 8, i * 44 + 10, f * 44 + 38, i * 44 + 44)).resize((30 * S, 34 * S), Image.NEAREST)
        prev.alpha_composite(fr, (gx + j * 30 * S, gy + 6 * S))
    d.text((gx + 8, gy + 4), f'{i + 1}. {c[0]}', fill=(230, 230, 220), font=font)
prev.save('/tmp/cast_preview.png'); print(prev.size)
