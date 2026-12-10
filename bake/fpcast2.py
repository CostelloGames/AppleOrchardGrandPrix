# The cast, rougher: worn, dirty clothes with texture (dither, grime at the hems and knees, patches), hard faces
# (brows, stubble, shadowed eyes, scars), and kit (scarves, belts and pouches, gloves, slung rifles, bandanas, dog tags).
# Three views each: SIDE (facing right: idle + 4 walking), FRONT (looking straight at the camera: idle + 4 walking toward it),
# BACK (walking away, hands in the pockets: 4 frames). Thin one-pixel legs that meet at the hip.
# Writes /tmp/cast2_rows.png (20 rows x 14 frames, 44 x 44) and /tmp/cast2_preview.png.
import random
from PIL import Image, ImageDraw, ImageFont

def hx(s): s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
def mul(c, k): return tuple(max(0, min(255, int(v * k))) for v in c[:3]) + (255,)
def dirty(c, k=.28):  # pull a colour toward a grey-brown, like it's been worn for years
    g = (78, 70, 60); return tuple(int(c[i] * (1 - k) + g[i] * k) for i in range(3)) + (255,)
OUTL = (12, 10, 9, 255); BOOT = hx('1a1512'); BOOT2 = hx('2e2620'); CX = 22; FEET = 41
GRIME = hx('3a3028'); BLOOD = hx('5a1e18')

# name, height, skin, hair, hair style, top, top style, bottom, bottom style, kit (space separated)
CAST = [
  ('Old farmer',      26, 'b88a6a', 'a8a49c', 'cap',      '5a6a78', 'overalls', '46525e', 'trousers', 'beard gloves'),
  ('Drifter',         28, 'b89070', '2a2018', 'shaggy',   '3a362e', 'longcoat', '2a2622', 'trousers', 'stubble scarf rifle'),
  ('Widow',           25, 'c8a080', '3a2018', 'long',     '6a2a2a', 'shawl',    '3a302a', 'longdress','brows'),
  ('Scav',            25, 'c49a78', '8a6a3a', 'tail',     '4a5a4a', 'jacket',   '3a3e34', 'trousers', 'bandana pouch gloves'),
  ('Hood',            24, 'a8784e', '1a1410', 'hood',     '44444a', 'hoodie',   '2a323a', 'trousers', 'scar'),
  ('Grandmother',     23, 'd0ac8c', 'c8c8c4', 'bun',      '6a5068', 'cardigan', '3a3040', 'skirt',    'shawlpin'),
  ('The suit',        26, 'b89474', '1e1812', 'parted',   '24262c', 'suit',     '24262c', 'trousers', 'tie stubble blood'),
  ('Bob',             25, 'd4b090', '141010', 'bob',      '7a5230', 'shortcoat','26262a', 'trousers', 'pouch'),
  ('Boy',             18, 'c8a080', '5a3a1e', 'short',    'a03a2e', 'tee',      '343e52', 'shorts',   'dirt'),
  ('Girl',            17, 'd0aa86', 'a8522a', 'pigtails', '5a74a8', 'tee',      '5a74a8', 'dress',    'dirt'),
  ('Hunter',          26, 'b4825e', '3a2618', 'beanie',   '8a3424', 'plaid',    '3e382a', 'trousers', 'beard rifle gloves'),
  ('Curly',           25, '7a4e32', '140e0c', 'curly',    'a89a76', 'sweater',  '4a3226', 'longdress','brows'),
  ('Mechanic',        26, 'b88a66', '2e2218', 'cap',      '3e5a3e', 'coveralls','3e5a3e', 'trousers', 'stubble grease gloves'),
  ('Preacher',        27, 'bc9c80', '5a5a5a', 'widehat',  '18181c', 'longcoat', '18181c', 'trousers', 'collar scar'),
  ('Big beard',       27, 'b47c5c', '5a2e14', 'short',    '6a4c30', 'vest',     '30302e', 'trousers', 'beard tags'),
  ('Cook',            25, 'c8a07c', '2e1c12', 'braid',    '7a4a3a', 'apron',    '4a3030', 'skirt',    'blood'),
  ('Buzzcut',         26, '98623e', '201810', 'buzz',     'b8b6a8', 'tank',     '2e3440', 'trousers', 'tags scar'),
  ('Old man',         24, 'b89070', 'd0d0cc', 'bald',     '5a4c3e', 'jacket',   '3e362e', 'trousers', 'cane stubble'),
  ('Raincoat',        25, 'd0ac88', '7a3e22', 'tail',     'b89a28', 'raincoat', '30303a', 'trousers', 'dirt'),
  ('Woman in black',  26, 'dcc4b4', '0c0a0a', 'long',     '161214', 'longdress','161214', 'longdress','brows'),
]

def draw(c, view, phase, walking, seed):
    name, H, sk, hair, hs, top, ts, bot, bs, kit = c
    kit = kit.split(); R = random.Random(seed)
    sk, hair = hx(sk), hx(hair); top, bot = dirty(hx(top)), dirty(hx(bot))
    im = Image.new('RGBA', (44, 44), (0, 0, 0, 0)); P = im.load(); clothes = set()
    def px(x, y, col, cl=False):
        if 0 <= x < 44 and 0 <= y < 44 and col:
            P[x, y] = col
            if cl: clothes.add((x, y))
    def row(y, x0, x1, col, cl=False):
        for x in range(x0, x1 + 1): px(x, y, col, cl)
    kid = H < 20; side = view == 'side'; front = view == 'front'; back = view == 'back'
    bob = 1 if walking and phase in (1, 3) else 0
    t = FEET - H + 1 - bob; hh = 4; sh = t + hh + 1; hip = sh + (5 if kid else 7)
    # ---- legs ----
    if side:
        spread = [2, 1, -2, 1][phase] if walking else 0
        for leg, sgn, col in ((0, 1, bot), (1, -1, mul(bot, .7))):
            d = spread * sgn; n = FEET - 1 - (hip + 1)
            for i in range(n + 1):
                x = CX + (round(d * i / max(1, n)) if walking else (0 if leg == 0 else -1)); px(x, hip + 1 + i, col, True)
            fx = CX + (d if walking else (0 if leg == 0 else -1)); px(fx, FEET - 1, BOOT); px(fx, FEET, BOOT); px(fx + 1, FEET, BOOT2)
    else:
        # facing or walking away: two thin legs a pixel apart; a step lifts one foot (shorter leg, boot up a pixel)
        lift = [1, 0, 2, 0][phase] if walking else 0
        for lx, up, col in ((CX - 2, lift if phase in (0, 1) else 0, bot), (CX + 1, lift if phase in (2, 3) else 0, mul(bot, .8))):
            for y in range(hip + 1, FEET - 1 - up): px(lx, y, col, True)
            px(lx, FEET - 1 - up, BOOT); px(lx, FEET - up, BOOT); px(lx + (1 if lx > CX else -1), FEET - up, BOOT2)
    # ---- skirts, dresses, long coats ----
    def flare(y0, y1, col, w0, grow):
        for y in range(y0, y1 + 1):
            u = (y - y0) / max(1, y1 - y0); w = int(w0 + grow * u); x0 = CX - w // 2 - (0 if not side else 0)
            row(y, x0, x0 + w - 1, col, True); px(x0, y, mul(col, 1.15)); px(x0 + w - 1, y, mul(col, .7))
            if y == y1:
                for x in range(x0, x0 + w):
                    if R.random() < .4: px(x, y + 1, mul(col, .6))      # a ragged hem
    if bs in ('skirt', 'longdress', 'dress'): flare(hip, {'skirt': FEET - 6, 'longdress': FEET - 2, 'dress': FEET - 5}[bs], bot, 3 if side else 4, 2.5)
    if bs == 'shorts': row(hip + 1, CX - 2, CX + 1, bot, True); row(hip + 2, CX - 2, CX + 1, bot, True)
    if ts in ('longcoat', 'raincoat'): flare(hip, FEET - (4 if ts == 'longcoat' else 6), top, 4 if side else 6, 1.5)
    # ---- body ----
    sw = (4 if side else 6) if not kid else (3 if side else 4)
    for y in range(sh, hip + 1):
        u = (y - sh) / max(1, hip - sh); w = sw if u < .6 else sw - 1; x0 = CX - w // 2
        row(y, x0, x0 + w - 1, top, True); px(x0, y, mul(top, 1.15)); px(x0 + w - 1, y, mul(top, .72))
    if ts == 'shortcoat':
        for y in range(hip, hip + 3): row(y, CX - sw // 2, CX + sw // 2 - 1, top, True)
    if ts in ('overalls', 'coveralls') and not back:
        px(CX - 1, sh + 1, hx('c8c0b0')); px(CX if front else CX - 1, sh + 2, hx('c8c0b0'))
    if ts == 'plaid':
        for y in range(sh, hip + 1):
            for x in range(CX - 3, CX + 3):
                if (x + y) % 3 == 0 and (x, y) in clothes: px(x, y, hx('24140e'), True)
    if ts == 'apron' and not back:
        for y in range(sh + 2, hip + 5): row(y, CX - (1 if side else 2), CX + 1, dirty(hx('d8d4c8')), True)
    if ts == 'vest': row(sh + 1, CX - 1, CX, hx('c8c0b0'))
    if ts == 'tank': px(CX - sw // 2, sh, sk); px(CX + sw // 2 - 1, sh, sk)
    if ts == 'shawl':
        for y in range(sh, sh + 4): row(y, CX - sw // 2 - 1 + (y - sh) // 2, CX + sw // 2 - (y - sh) // 2, hx('4a1e1e'), True)
    if 'scarf' in kit:
        row(sh, CX - sw // 2, CX + sw // 2 - 1, hx('7a2a1e')); row(sh + 1, CX - sw // 2, CX + sw // 2 - 1, hx('6a241a'))
        if not front: px(CX - sw // 2 - 1, sh + 2, hx('6a241a')); px(CX - sw // 2 - 1, sh + 3, hx('6a241a'))
    if 'tie' in kit and not back: [px(CX if front else CX + 1, y, hx('6a1a1a')) for y in range(sh, sh + 4)]
    if 'collar' in kit and not back: px(CX if front else CX + 1, sh, hx('e0e0d8'))
    if 'tags' in kit and not back: px(CX - (0 if side else 1), sh + 2, hx('a8a8a0'))
    # belt and kit at the waist
    row(hip, CX - sw // 2, CX + sw // 2 - 1, hx('241a12'), True)
    if not back: px(CX if front else CX + 1, hip, hx('8a7a4a'))
    if 'pouch' in kit: px(CX - sw // 2, hip + 1, hx('4a3a22')); px(CX - sw // 2, hip + 2, hx('4a3a22'))
    if 'rifle' in kit:
        if back or side:
            for k in range(11): px(CX - 3 + k // 2 + (1 if side else 0), sh - 2 + k, hx('3a2a1c') if k < 8 else hx('2a2a2e'))   # slung across the back
        else:
            for k in range(6): px(CX + 2 - k // 3, sh + k, hx('3a2a1c'))      # the sling over the shoulder
    # ---- arms ----
    hand = hx('2a2420') if 'gloves' in kit else sk
    sleeve = mul(top, .8)
    if side:
        sw2 = [1, 0, -1, 0][phase] if walking else 0; ax = CX + 2; ae = hip + 2
        for y in range(sh + 1, ae): px(ax + round(sw2 * (y - sh) / max(1, ae - sh)), y, sleeve, True)
        px(ax + sw2, ae, hand)
        if 'cane' in kit: [px(ax + sw2 + 1, y, hx('4a2e18')) for y in range(ae, FEET + 1)]
    elif front:
        sw2 = [1, 0, -1, 0][phase] if walking else 0
        for s, x in ((-1, CX - sw // 2 - 1), (1, CX + sw // 2)):
            k = sw2 * s; ae = hip + 2 - (1 if k > 0 else 0)
            for y in range(sh + 1, ae): px(x, y, sleeve, True)
            px(x, ae, hand)
        if 'cane' in kit: [px(CX + sw // 2 + 1, y, hx('4a2e18')) for y in range(hip + 2, FEET + 1)]
    else:
        # hands in the pockets: elbows out a touch, the arms ending at the hips
        for s, x in ((-1, CX - sw // 2 - 1), (1, CX + sw // 2)):
            for y in range(sh + 1, hip): px(x + (s if y > sh + 3 else 0), y, sleeve, True)
            px(x, hip, sleeve, True)
    # ---- neck and head ----
    hx0 = CX - 2
    row(sh - 1, CX - 1, CX, mul(sk, .82))
    for i in range(hh): row(t + i, hx0, hx0 + 3, sk)
    eye = hx('1a1210'); brow = mul(hair, .7) if hs not in ('bald',) else mul(sk, .6)
    if side:
        row(t, hx0, hx0 + 3, hair); px(hx0, t + 1, hair); px(hx0, t + 2, hair)
        px(hx0 + 3, t + 1, eye); px(hx0 + 3, t, brow); px(hx0 + 4, t + 2, sk); px(hx0 + 2, t + 2, mul(sk, .8))     # eye under a brow, nose, a hollow cheek
        if 'stubble' in kit or 'beard' in kit: px(hx0 + 2, t + 3, mul(sk, .55)); px(hx0 + 3, t + 3, mul(sk, .6))
        if 'beard' in kit: row(t + 3, hx0 + 1, hx0 + 3, hair); px(hx0 + 2, t + 4, hair); px(hx0 + 3, t + 4, hair)
        if 'scar' in kit: px(hx0 + 2, t + 1, hx('8a4a3a'))
        if 'bandana' in kit: row(t + 3, hx0 + 1, hx0 + 4, hx('6a2620')); px(hx0, t + 3, hx('6a2620'))
    elif front:
        row(t, hx0, hx0 + 3, hair); px(hx0, t + 1, hair); px(hx0 + 3, t + 1, hair)
        px(hx0 + 1, t + 1, brow); px(hx0 + 2, t + 1, brow) if False else None
        px(hx0 + 1, t + 2, eye); px(hx0 + 2, t + 2, eye); px(hx0, t + 2, mul(sk, .75)); px(hx0 + 3, t + 2, mul(sk, .75))   # two dark eyes, shadowed sockets
        px(hx0 + 1, t + 1, mul(brow, 1)); px(hx0 + 2, t + 1, mul(brow, 1))
        row(t + 3, hx0 + 1, hx0 + 2, mul(sk, .6))                                                                        # a hard mouth
        if 'stubble' in kit or 'beard' in kit: px(hx0, t + 3, mul(sk, .55)); px(hx0 + 3, t + 3, mul(sk, .55))
        if 'beard' in kit: row(t + 3, hx0, hx0 + 3, hair); row(t + 4, hx0 + 1, hx0 + 2, hair)
        if 'scar' in kit: px(hx0 + 3, t + 1, hx('8a4a3a')); px(hx0 + 3, t + 2, hx('8a4a3a'))
        if 'bandana' in kit: row(t + 3, hx0, hx0 + 3, hx('6a2620'))
    else:
        for i in range(hh - (0 if hs not in ('bald', 'buzz') else 2)): row(t + i, hx0, hx0 + 3, hair)
    # hair styles and hats
    if hs == 'bald': row(t, hx0, hx0 + 3, sk); px(hx0 + 1, t, mul(sk, 1.1))
    if hs == 'buzz': row(t, hx0, hx0 + 3, mul(hair, 1.5))
    if hs == 'shaggy': px(hx0 - 1, t + 1, hair); px(hx0 + 1, t - 1, hair); px(hx0 + 3, t - 1, hair); px(hx0 - 1, t + 3, hair)
    if hs == 'long':
        for y in range(t, sh + 4): px(hx0 - 1, y, hair); px(hx0 + 4, y, hair) if not side else px(hx0, y, hair)
    if hs == 'tail':
        if side or back: [px(hx0 - 1, y, hair) for y in range(t + 1, t + 6)]
    if hs == 'braid': [px(hx0 - 1 if side else CX, y, hair if y % 2 else mul(hair, .7)) for y in range(t + (1 if side else 4), sh + 5)]
    if hs == 'bun': row(t - 1, hx0 + (0 if side else 1), hx0 + (1 if side else 2), hair); row(t - 2, hx0 + (0 if side else 1), hx0 + (1 if side else 2), hair)
    if hs == 'bob': [px(hx0 - 1, y, hair) for y in range(t, t + 4)]; [px(hx0 + 4, y, hair) for y in range(t, t + 4)] if not side else None
    if hs == 'pigtails': px(hx0 - 1, t + 2, hair); px(hx0 - 1, t + 3, hair); (px(hx0 + 4, t + 2, hair), px(hx0 + 4, t + 3, hair)) if not side else None
    if hs == 'curly': row(t - 1, hx0, hx0 + 3, hair); px(hx0 - 1, t, hair); px(hx0 - 1, t + 1, hair); px(hx0 + 4, t, hair); px(hx0 - 1, t + 2, hair)
    if hs == 'cap':
        cc = mul(hx(c[5]), .7); row(t - 1, hx0, hx0 + 3, cc); row(t, hx0, hx0 + 3, cc)
        if side: px(hx0 + 4, t, mul(cc, .8)); px(hx0 + 5, t, mul(cc, .8))
        if front: row(t + 1, hx0, hx0 + 3, mul(cc, .6))
    if hs == 'beanie': cb = hx('2e3a2e'); row(t - 1, hx0, hx0 + 3, cb); row(t, hx0, hx0 + 3, cb); px(hx0 + 1, t - 2, cb)
    if hs == 'widehat':
        hb = hx('121214'); row(t, hx0 - 2, hx0 + 5, hb); row(t - 1, hx0, hx0 + 3, hb); row(t - 2, hx0, hx0 + 3, hb)
        if front: row(t + 1, hx0, hx0 + 3, mul(sk, .5))          # the brim's shadow over the eyes
    if hs == 'hood':
        row(t - 1, hx0, hx0 + 3, top); px(hx0 - 1, t, top); px(hx0 - 1, t + 1, top); px(hx0 - 1, t + 2, top); row(t, hx0, hx0 + 3, top)
        if front: px(hx0 + 4, t, top); px(hx0 + 4, t + 1, top); px(hx0 + 4, t + 2, top)
        if back: [row(t + i, hx0, hx0 + 3, top) for i in range(hh)]
    # ---- texture: wear, dither, grime and stains on the clothes ----
    for (x, y) in list(clothes):
        c0 = P[x, y]; r = R.random()
        if r < .16: P[x, y] = mul(c0, .82)
        elif r < .2: P[x, y] = mul(c0, 1.12)
        if y >= FEET - 7 and R.random() < .35: P[x, y] = GRIME            # mud up the legs and hems
    if 'grease' in kit or 'dirt' in kit:
        for _ in range(4):
            x, y = R.choice(sorted(clothes)); P[x, y] = GRIME
    if 'blood' in kit:
        for _ in range(3):
            x, y = R.choice(sorted(p for p in clothes if p[1] < hip + 4)); P[x, y] = BLOOD
    if ts in ('jacket', 'longcoat', 'shortcoat') and len(clothes) > 10:
        x, y = R.choice(sorted(p for p in clothes if sh + 1 < p[1] < hip)); px(x, y, mul(top, 1.3)); px(x + 1, y, mul(top, 1.3))   # a patch
    # ---- outline ----
    A = [[P[x, y][3] > 0 for y in range(44)] for x in range(44)]
    for x in range(44):
        for y in range(44):
            if not A[x][y] and any(0 <= x + dx < 44 and 0 <= y + dy < 44 and A[x + dx][y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): P[x, y] = OUTL
    return im

# frames per person: 0 side idle, 1-4 side walk, 5 front idle, 6-9 front walk (toward the camera), 10-13 back walk (hands in pockets)
FR = [('side', 0, False)] + [('side', p, True) for p in range(4)] + [('front', 0, False)] + [('front', p, True) for p in range(4)] + [('back', p, True) for p in range(4)]
rows = Image.new('RGBA', (44 * len(FR), 44 * len(CAST)), (0, 0, 0, 0))
for r, c in enumerate(CAST):
    for f, (v, ph, w) in enumerate(FR):
        rows.paste(draw(c, v, ph, w, seed=r * 7 + 1), (f * 44, r * 44))     # same seed every frame: the stains stay put
rows.save('/tmp/cast2_rows.png')
S = 3; cw, chh = 14 * 26, 46
prev = Image.new('RGBA', (2 * cw * S, 10 * chh * S), (46, 46, 50, 255)); d = ImageDraw.Draw(prev)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
except Exception: font = None
for i, c in enumerate(CAST):
    gx, gy = (i % 2) * cw * S, (i // 2) * chh * S
    for f in range(len(FR)):
        fr = rows.crop((f * 44 + 9, i * 44 + 8, f * 44 + 35, i * 44 + 44)).resize((26 * S, 36 * S), Image.NEAREST)
        prev.alpha_composite(fr, (gx + f * 26 * S, gy + 8 * S))
    d.text((gx + 8, gy + 4), f'{i + 1}. {c[0]}', fill=(232, 226, 210), font=font)
prev.save('/tmp/cast2_preview.png'); print(prev.size)
