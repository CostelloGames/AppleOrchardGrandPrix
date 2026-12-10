# The cast, rougher: worn, dirty clothes with texture (dither, grime at the hems and knees, patches), hard faces
# (brows, stubble, shadowed eyes, scars), and kit (scarves, belts and pouches, gloves, slung rifles, bandanas, dog tags).
# Three views each: SIDE (facing right: idle + 4 walking), FRONT (looking straight at the camera: idle + 4 walking toward it),
# BACK (walking away, hands in the pockets: 4 frames). Thin one-pixel legs that meet at the hip.
# Writes /tmp/cast5_rows.png (20 rows x 14 frames, 44 x 44) and /tmp/cast5_preview.png.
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
  # ---- rich to poor, business to night life ----
  ('Executive',       27, 'c8a284', '1c1612', 'slick',    '22262e', 'blazer',   '22262e', 'trousers', 'clean tie'),
  ('Businesswoman',   26, 'd8b496', '2a1a12', 'bun',      '3a3e48', 'blazer',   '3a3e48', 'cocktail', 'clean stockings heels jewel'),
  ('Heiress',         26, 'e8ccb4', 'e0c070', 'victory',  'e8e0d4', 'fur',      '1a1418', 'gown',     'clean jewel heels purse'),
  ('Socialite',       26, 'd8b090', '6a2a1a', 'long',     '6a1a2a', 'sequin',   '6a1a2a', 'gown',     'clean jewel heels barelegs'),
  ('Cocktail dress',  26, 'c89070', '141010', 'bob',      '18181e', 'tee',      '18181e', 'cocktail', 'clean barelegs heels choker purse'),
  ('Party girl',      25, 'e0bc9c', 'f0d080', 'long',     'e83a8a', 'crop',     '2a2a3a', 'mini',     'clean barelegs heels jewel'),
  ('Clubber',         25, 'b0784c', '0e0a0a', 'tail',     '9a3ae8', 'sequin',   '9a3ae8', 'mini',     'clean fishnet heels'),
  ('Dancer',          26, 'd0a080', '3a1a10', 'long',     'c81a3a', 'corset',   '141014', 'hotpants', 'clean fishnet heels choker'),
  ('Night walker',    26, 'e0c0a4', 'c83a5a', 'bob',      '6a4a5a', 'fur',      '1a1418', 'mini',     'clean fishnet heels purse'),
  ('Goth',            26, 'eee4e0', '0a0808', 'long',     '120e12', 'corset',   '120e12', 'gown',     'clean choker stockings'),
  ('Goth boy',        27, 'e8dcd8', '0a0808', 'sidecut',  '141014', 'leather',  '141014', 'trousers', 'clean choker'),
  ('Cyberpunk',       26, 'c8986e', '40f0e0', 'sidecut',  '1a1e2a', 'leather',  '1a1e2a', 'trousers', 'clean neon visor'),
  ('Netrunner',       25, 'd4a888', 'ff3ad0', 'pixie',    '20182a', 'crop',     '20182a', 'hotpants', 'clean neon stockings heels visor'),
  ('Street samurai',  28, 'a8744c', '101010', 'mohawk',   '2a2a2e', 'longcoat', '1e1e22', 'trousers', 'clean neon shades'),
  ('Bouncer',         28, '6a4430', '0a0808', 'buzz',     '101012', 'leather',  '101012', 'trousers', 'clean shades'),
  ('Bartender',       25, 'd0aa88', '5a2a1a', 'tail',     'e8e4dc', 'vest',     '18181c', 'trousers', 'clean'),
  ('Club kid',        24, 'c89c78', 'a8f040', 'mohawk',   'f0e040', 'tee',      '3a3ae8', 'shorts',   'clean fishnet'),
  ('Rich old man',    25, 'd0b090', 'e0e0dc', 'bald',     '2a1e3a', 'blazer',   '2a2a30', 'trousers', 'clean cane jewel'),
  ('Panhandler',      25, 'a87c5c', '6a6a64', 'shaggy',   '5a5248', 'longcoat', '3a3630', 'trousers', 'beard dirt'),
  # ---- the fifties, in modern colours ----
  ('Greaser',         26, 'c8a080', '0e0a08', 'pompadour','141416', 'leather',  '2a4a7a', 'trousers', 'clean'),
  ('Letterman',       26, 'd4aa86', 'a8682a', 'pompadour','2aa898', 'letterman','e8e0cc', 'trousers', 'clean'),
  ('Poodle skirt',    24, 'e0bc98', 'f08a6a', 'tail',     'f0ece0', 'tee',      'ff8a7a', 'poodle',   'clean barelegs choker'),
  ('Beehive',         25, 'd8b090', 'e8c860', 'beehive',  '8a6ae8', 'blazer',   '8a6ae8', 'cocktail', 'clean barelegs heels jewel'),
  ('Housewife',       25, 'dcb898', '7a3a2a', 'victory',  'e8b84a', 'apron',    '3ab8a8', 'poodle',   'clean barelegs'),
  ('Rockabilly',      25, 'e8c8b0', '0c0808', 'victory',  'e83a4a', 'crop',     '1a1a2a', 'cocktail', 'clean stockings heels'),
  ('Crooner',         26, 'c8a080', '1a120c', 'slick',    'e8e4d8', 'blazer',   '2a2a30', 'trousers', 'clean tie'),
  ('Detective',       27, 'c49a7a', '2a1e14', 'fedora',   'a89070', 'longcoat', '3a362e', 'trousers', 'clean stubble'),
  ('Police officer',  27, 'b88a6a', '1e1812', 'cap',      '1c2a4a', 'jacket',   '1a2030', 'trousers', 'clean tags pouch badge'),
  ('Sock hop',        23, 'd8b090', '1a1210', 'tail',     '4ae8c8', 'tee',      '1a1a1e', 'poodle',   'clean barelegs'),
  ('Biker',           27, 'b88a66', '3a2a1e', 'slick',    '0e0e10', 'leather',  '2a3a5a', 'trousers', 'clean shades stubble'),
]

def draw(c, view, phase, walking, seed, pose='walk'):
    name, H, sk, hair, hs, top, ts, bot, bs, kit = c
    kit = kit.split(); R = random.Random(seed)
    legc = None
    sk, hair = hx(sk), hx(hair)
    clean = 'clean' in kit                                     # the well-off and the night crowd: crisp colours, no mud
    top, bot = (hx(top), hx(bot)) if clean else (dirty(hx(top)), dirty(hx(bot)))
    legc = mul(sk, .92) if 'barelegs' in kit else hx('1a1418') if 'stockings' in kit else hx('2a2024') if 'fishnet' in kit else None
    im = Image.new('RGBA', (44, 44), (0, 0, 0, 0)); P = im.load(); clothes = set()
    def px(x, y, col, cl=False):
        if 0 <= x < 44 and 0 <= y < 44 and col:
            P[x, y] = col
            if cl: clothes.add((x, y))
    def row(y, x0, x1, col, cl=False):
        for x in range(x0, x1 + 1): px(x, y, col, cl)
    kid = H < 20; side = view == 'side'; front = view == 'front'; back = view == 'back'
    bob = 1 if walking and phase in (1, 3) else 0
    t = FEET - H + 1 - bob; hh = 3; sh = t + hh + 1; hip = sh + (6 if kid else 9)
    if pose == 'sit': t += 6 if not kid else 4; sh = t + hh + 1; hip = sh + (6 if kid else 9)
    if pose == 'lean' and phase == 1: t -= 0
    # ---- legs ----
    if pose == 'sit':
        LG = legc or bot
        for k, col in ((0, LG), (1, mul(LG, .7))):            # thighs forward along the step, shins down to the step below
            yy = hip + k
            for x in range(CX - 1, CX + 4): px(x, yy, col, True)
            for y in range(yy, FEET - 1): px(CX + 3 + k, y, col, True)
            px(CX + 3 + k, FEET - 1, BOOT); px(CX + 3 + k, FEET, BOOT); px(CX + 4 + k, FEET, BOOT2)
    elif pose == 'lean' and side:
        LG = legc or bot
        for y in range(hip + 1, FEET - 1): px(CX - 1, y, LG, True)                       # the standing leg
        px(CX - 1, FEET - 1, BOOT); px(CX - 1, FEET, BOOT); px(CX, FEET, BOOT2)
        kn = (CX + 1, hip + 5)                                                           # the other knee forward, the foot flat on the wall behind
        for i in range(5): px(CX + round(i / 4), hip + 1 + i, mul(LG, .7), True)
        for i in range(5): px(kn[0] - round(i * 3 / 4), kn[1] + i, mul(LG, .7), True)
        px(CX - 3, kn[1] + 4, BOOT); px(CX - 3, kn[1] + 5, BOOT)
    elif side:
        spread = [2, 1, -2, 1][phase] if walking else 0
        LG = legc or bot
        for leg, sgn, col in ((0, 1, LG), (1, -1, mul(LG, .7))):
            d = spread * sgn; n = FEET - 1 - (hip + 1)
            for i in range(n + 1):
                x = CX + (round(d * i / max(1, n)) if walking else (0 if leg == 0 else -1)); px(x, hip + 1 + i, col, True)
            fx = CX + (d if walking else (0 if leg == 0 else -1)); px(fx, FEET - 1, BOOT); px(fx, FEET, BOOT); px(fx + 1, FEET, (hx(c[5]) if 'heels' in kit else BOOT2))
    else:
        # facing or walking away: two thin legs a pixel apart; a step lifts one foot (shorter leg, boot up a pixel)
        lift = [1, 0, 2, 0][phase] if walking else 0
        LG = legc or bot
        for lx, up, col in ((CX - 2, lift if phase in (0, 1) else 0, LG), (CX + 1, lift if phase in (2, 3) else 0, mul(LG, .8))):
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
    # ---- the nightlife and the fifties: short skirts, fitted dresses, gowns, swing skirts, hot pants ----
    if bs == 'mini': flare(hip, hip + 3, bot, 3 if side else 4, 1)
    if bs == 'cocktail': flare(hip, hip + 6, bot, 3 if side else 4, .5)
    if bs == 'gown':
        flare(hip, FEET - 1, bot, 3 if side else 4, 2.5)
        if not back and walking and phase in (0, 2): [px(CX + (1 if side else 0), y, mul(sk, .9)) for y in range(FEET - 8, FEET - 2)]   # the slit
    if bs == 'poodle':
        flare(hip, hip + 7, bot, 4 if side else 5, 5)
        if not back: px(CX, hip + 4, hx('f0f0e8')); px(CX - 1, hip + 5, hx('f0f0e8'))
    if bs == 'hotpants': row(hip + 1, CX - 2, CX + 1, bot, True)
    if 'fishnet' in kit:
        for y in range(hip + 2, FEET - 1):
            for x in range(CX - 3, CX + 3):
                if (x + y) % 2 == 0 and P[x, y][3] and P[x, y][:3] == legc[:3]: P[x, y] = mul(sk, .8)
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
    if 'badge' in kit and not back: px(CX - (0 if side else 1), sh + 1, hx('e8c84a'))
    # belt and kit at the waist
    row(hip, CX - sw // 2, CX + sw // 2 - 1, hx('241a12'), True)
    if not back: px(CX if front else CX + 1, hip, hx('8a7a4a'))
    if 'pouch' in kit: px(CX - sw // 2, hip + 1, hx('4a3a22')); px(CX - sw // 2, hip + 2, hx('4a3a22'))
    if 'rifle' in kit:
        if back or side:
            for k in range(11): px(CX - 3 + k // 2 + (1 if side else 0), sh - 2 + k, hx('3a2a1c') if k < 8 else hx('2a2a2e'))   # slung across the back
        else:
            for k in range(6): px(CX + 2 - k // 3, sh + k, hx('3a2a1c'))      # the sling over the shoulder
    # ---- tops: cropped, blazers, leather, fur, corsets, sequins, letterman, cyber ----
    if ts == 'crop':
        for y in range(sh + 4, hip): row(y, CX - sw // 2, CX + sw // 2 - 1, mul(sk, .9))
    if ts == 'blazer' and not back: px(CX - (0 if side else 1), sh, mul(top, 1.4)); px(CX - (0 if side else 1), sh + 1, mul(top, 1.4)); px(CX + (1 if side else 0), sh + 2, hx('e8e4dc'))
    if ts == 'leather': [px(CX - sw // 2 + 1, y, mul(top, 1.7)) for y in range(sh + 1, hip - 1, 2)]
    if ts == 'fur':
        for y in range(sh - 1, hip + 3):
            for x in (CX - sw // 2 - 1, CX + sw // 2):
                if R.random() < .7: px(x, y, mul(top, 1.1 if x < CX else .8), True)
        row(sh - 1, CX - sw // 2, CX + sw // 2 - 1, mul(top, 1.2), True)
    if ts == 'corset':
        for y in range(sh + 2, hip): px(CX - (0 if side else 1) + (1 if back else 0), y, hx('c8b8a8') if y % 2 else mul(top, .5))
        row(sh, CX - sw // 2, CX + sw // 2 - 1, mul(sk, .95))
    if ts == 'sequin':
        for (x, y) in list(clothes):
            if R.random() < .22: P[x, y] = mul(top, 1.6)
    if ts == 'letterman':
        for y in range(sh, hip): px(CX - sw // 2, y, hx('e8e0cc')); px(CX + sw // 2 - 1, y, hx('e8e0cc'))
        if not back: px(CX, sh + 2, hx('e8e0cc')); px(CX, sh + 3, hx('e8e0cc'))
    if 'neon' in kit:
        nc = hx(c[5]) if False else hx('40f0e0')
        for y in range(sh, hip + (6 if ts in ('longcoat',) else 1)): px(CX - sw // 2, y, nc)
        px(CX + sw // 2 - 1, sh, hx('ff3ad0')); px(CX + sw // 2 - 1, sh + 1, hx('ff3ad0'))
    if 'jewel' in kit and not back: px(CX - (0 if side else 1), sh, hx('e8c84a')); px(CX + (0 if side else 0), sh + 1, hx('e8c84a'))
    if 'choker' in kit: px(CX, sh - 1, hx('101010')); px(CX - 1, sh - 1, hx('101010'))
    if 'purse' in kit: px(CX + (3 if side else sw // 2 + 1), hip + 1, hx(c[5])); px(CX + (3 if side else sw // 2 + 1), hip + 2, mul(hx(c[5]), .7))
    # ---- arms ----
    hand = hx('2a2420') if 'gloves' in kit else sk
    sleeve = mul(top, .8)
    if pose != 'walk':
        pass
    elif side:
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
    # ---- neck and head: small and quiet. Three pixels across; the face is only a sliver of shadowed skin, no drawn features ----
    hx0 = CX - 1 if not side else CX - 1
    px(CX, sh - 1, mul(sk, .7)); px(CX - 1, sh - 1, mul(sk, .7)) if not side else None
    hairD = mul(hair, .85)
    for i in range(hh): row(t + i, hx0, hx0 + 2, hairD)
    if side and 'lookcam' in kit:
        row(t + 1, hx0, hx0 + 2, mul(sk, .62)); row(t + 2, hx0, hx0 + 2, mul(sk, .85)); px(hx0 + 1, t + 1, mul(sk, .8))
    elif side:
        px(hx0 + 2, t + 1, mul(sk, .9)); px(hx0 + 2, t + 2, mul(sk, .7)); px(hx0 + 1, t + 2, mul(sk, .55))   # the face turned away from us: a sliver
        if 'beard' in kit: px(hx0 + 2, t + 2, hair); px(hx0 + 2, t + 3, hair)
        if 'bandana' in kit: px(hx0 + 2, t + 2, hx('6a2620'))
    elif front:
        row(t + 1, hx0, hx0 + 2, mul(sk, .62)); row(t + 2, hx0, hx0 + 2, mul(sk, .85)); px(hx0 + 1, t + 1, mul(sk, .8))   # the eyes are just shadow
        if 'beard' in kit: row(t + 2, hx0, hx0 + 2, hair); px(hx0 + 1, t + 3, hair)
        if 'bandana' in kit: row(t + 2, hx0, hx0 + 2, hx('6a2620'))
        if 'scar' in kit: px(hx0 + 2, t + 1, hx('7a3a2e'))
    # hair and hats, small
    if hs == 'bald': row(t, hx0, hx0 + 2, mul(sk, .9))
    if hs == 'long':
        for y in range(t, sh + 3): px(hx0 - 1, y, hair); (px(hx0 + 3, y, hair) if not side else None)
    if hs in ('tail', 'braid'):
        if not front: [px(hx0 - 1, y, hair) for y in range(t + 1, t + (5 if hs == 'tail' else 8))]
    if hs == 'bun': px(hx0 + (0 if side else 1), t - 1, hair)
    if hs in ('bob', 'curly', 'shaggy'): [px(hx0 - 1, y, hair) for y in range(t, t + 3)]; (px(hx0 + 3, t, hair), px(hx0 + 3, t + 1, hair)) if not side else None
    if hs == 'curly': row(t - 1, hx0, hx0 + 2, hair)
    if hs == 'pigtails': px(hx0 - 1, t + 2, hair); (px(hx0 + 3, t + 2, hair) if not side else None)
    if hs == 'cap':
        cc = mul(hx(c[5]), .65); row(t, hx0, hx0 + 2, cc)
        if side: px(hx0 + 3, t, cc)
    if hs == 'beanie': row(t - 1, hx0, hx0 + 2, hx('2e3a2e')); row(t, hx0, hx0 + 2, hx('2e3a2e'))
    if hs == 'widehat':
        hb = hx('121214'); row(t, hx0 - 2, hx0 + 4, hb); row(t - 1, hx0, hx0 + 2, hb)
        if front: row(t + 1, hx0, hx0 + 2, mul(sk, .4))
    if hs == 'hood':
        row(t - 1, hx0, hx0 + 2, top); [px(hx0 - 1, y, top) for y in range(t, t + 3)]
        if front: [px(hx0 + 3, y, top) for y in range(t, t + 3)]
        if back: [row(t + i, hx0, hx0 + 2, top) for i in range(hh)]
    # ---- more hair: pompadours, beehives, victory rolls, mohawks, pixie cuts, fedoras, neon hair; shades ----
    if hs == 'pompadour': row(t - 1, hx0, hx0 + 3 if side else hx0 + 2, hair); px(hx0 + 3, t - 2, hair) if side else px(hx0 + 1, t - 2, hair)
    if hs == 'beehive': [row(t - k, hx0, hx0 + 2, hair) for k in range(1, 4)]
    if hs == 'victory': px(hx0 - 1, t, hair); px(hx0 + (3 if not side else 1), t - 1, hair); px(hx0, t - 1, hair); [px(hx0 - 1, y, hair) for y in range(t, t + 3)]
    if hs == 'mohawk': [px(hx0 + 1, t - k, hair) for k in range(1, 4)]
    if hs == 'pixie': px(hx0 + (2 if side else 0), t, hair)
    if hs == 'slick': row(t, hx0, hx0 + 2, mul(hair, 1.25))
    if hs == 'fedora': fb = hx('2a2a30') if not clean else mul(hx(c[5]), .8); row(t, hx0 - 1, hx0 + 3, fb); row(t - 1, hx0, hx0 + 2, fb); px(hx0 + 1, t - 1, mul(fb, 1.6))
    if hs == 'sidecut': [px(hx0 - 1, y, hair) for y in range(t, t + 5)]; row(t - 1, hx0 - 1, hx0 + 1, hair)
    if 'shades' in kit and not back:
        if side: px(hx0 + 2, t + 1, hx('080808')); px(hx0 + 3, t + 1, hx('080808'))
        else: row(t + 1, hx0, hx0 + 2, hx('080808'))
    if 'visor' in kit and not back:
        if side: px(hx0 + 2, t + 1, hx('ff3ad0')); px(hx0 + 3, t + 1, hx('40f0e0'))
        else: row(t + 1, hx0, hx0 + 2, hx('40f0e0'))
    # ---- texture: wear, dither, grime and stains on the clothes ----
    for (x, y) in list(clothes):
        c0 = P[x, y]; r = R.random()
        if r < (.07 if clean else .16): P[x, y] = mul(c0, .86 if clean else .82)
        elif r < (.1 if clean else .2): P[x, y] = mul(c0, 1.12)
        if not clean and y >= FEET - 7 and R.random() < .35: P[x, y] = GRIME            # mud up the legs and hems
    if 'grease' in kit or 'dirt' in kit:
        for _ in range(4):
            x, y = R.choice(sorted(clothes)); P[x, y] = GRIME
    if 'blood' in kit:
        for _ in range(3):
            x, y = R.choice(sorted(p for p in clothes if p[1] < hip + 4)); P[x, y] = BLOOD
    if ts in ('jacket', 'longcoat', 'shortcoat') and len(clothes) > 10:
        x, y = R.choice(sorted(p for p in clothes if sh + 1 < p[1] < hip)); px(x, y, mul(top, 1.3)); px(x + 1, y, mul(top, 1.3))   # a patch
    # ---- what they're doing: the arms and what's in their hands ----
    def line(x0, y0, x1, y1, col, cl=False):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1): px(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), col, cl)
    SCREEN, FACEGLOW, PAPER, INK = (96, 206, 252, 255), (150, 212, 238, 255), (214, 208, 190, 255), (120, 116, 104, 255)
    EMB, HOT, SMK1, SMK2, CIG = (201, 61, 33, 255), (254, 66, 22, 255), (150, 150, 156, 255), (118, 118, 126, 255), (236, 232, 222, 255)
    if pose != 'walk':
        hx0 = CX - 1
        if pose == 'phone':
            if side:
                line(CX + 1, sh + 1, CX + 1, sh + 5, sleeve); line(CX + 1, sh + 5, CX + 3, sh + 4, sleeve); px(CX + 3, sh + 4, hand)
                px(CX + 3, sh + 3, hx('18181c')); px(CX + 4, sh + 3, hx('18181c')); px(CX + 3, sh + 2, SCREEN)
                px(hx0 + 2, t + 2, FACEGLOW)                                                    # the screen lights the face
            else:
                for x0 in (CX - sw // 2 - 1, CX + sw // 2): line(x0, sh + 1, x0, sh + 4, sleeve)
                line(CX - sw // 2 - 1, sh + 4, CX - 1, sh + 4, sleeve); line(CX + sw // 2, sh + 4, CX, sh + 4, sleeve)
                px(CX - 1, sh + 3, hx('18181c')); px(CX, sh + 3, hx('18181c')); row(t + 2, hx0, hx0 + 2, FACEGLOW)
        elif pose in ('paper', 'turn'):
            if side:
                line(CX + 1, sh + 1, CX + 1, sh + 4, sleeve); line(CX + 1, sh + 4, CX + 2, sh + 3, sleeve)
                w = 5 if pose == 'paper' or phase == 0 else 3; y0 = sh - 1 - (1 if pose == 'turn' and phase == 1 else 0)
                for y in range(y0, sh + 5):
                    for x in range(CX + 2, CX + 2 + w): px(x, y, PAPER if (y - y0) % 2 or x == CX + 2 else INK)
                if pose == 'turn' and phase == 1: line(CX + 4, y0 - 2, CX + 6, y0 + 1, PAPER)        # the page flipping over
                px(CX + 2, sh + 3, hand)
            else:
                for y in range(t + 1, sh + 6):
                    for x in range(CX - 3, CX + 3): px(x, y, PAPER if (y % 2) or x in (CX - 3, CX + 2) else INK)
                px(CX - 4, sh + 2, hand); px(CX + 3, sh + 2, hand); row(t + 1, CX - 3, CX + 2, mul(PAPER, .8))
        elif pose in ('smoke', 'sit'):
            ar = [(CX + 2, hip + 1), (CX + 2, sh + 4), (hx0 + 3, t + 3), (CX + 2, hip)][phase]
            line(CX + 1, sh + 1, CX + 1, min(ar[1], sh + 4), sleeve); line(CX + 1, min(ar[1], sh + 4), ar[0], ar[1], sleeve); px(ar[0], ar[1], hand)
            if phase == 2: px(ar[0] + 1, ar[1] - 1, CIG); px(ar[0] + 2, ar[1] - 1, HOT)
            else: px(ar[0] + 1, ar[1], CIG); px(ar[0] + 2, ar[1], EMB)
            if phase == 0: px(ar[0] + 2, ar[1] - 2, SMK2); px(ar[0] + 3, ar[1] - 4, SMK1)
            if phase == 3:
                for (dx, dy, cc) in ((3, 1, SMK1), (4, 0, SMK1), (5, -1, SMK2), (5, -2, SMK1), (6, -3, SMK2), (4, -3, SMK1), (6, -5, SMK1)): px(hx0 + dx, t + dy + 2, cc)
        elif pose == 'lean':
            row(sh + 3, CX - 2, CX + 1, sleeve); row(sh + 4, CX - 2, CX + 1, mul(sleeve, .85)); px(CX + 2, sh + 3, hand); px(CX - 3, sh + 4, hand)
            if phase == 1: px(hx0 + 2, t + 2, mul(sk, .6))
        elif pose == 'dance':          # front, six moves: arms up, pumping, sway left, sway right, arms wide, hands on hips
            L0, R0 = (CX - sw // 2 - 1, sh + 1), (CX + sw // 2, sh + 1)
            mv = [((CX - 4, sh - 2), (CX - 4, t - 1), (CX + 3, sh - 2), (CX + 3, t - 1)), ((CX - 5, sh + 3), (CX - 3, sh), (CX + 4, sh + 3), (CX + 2, sh)),
                  ((CX - 5, sh - 1), (CX - 5, t - 1), (CX + 3, sh + 3), (CX + 2, hip + 1)), ((CX - 4, sh + 3), (CX - 3, hip + 1), (CX + 4, sh - 1), (CX + 4, t - 1)),
                  ((CX - 6, sh + 1), (CX - 8, sh), (CX + 5, sh + 1), (CX + 7, sh)), ((CX - 5, sh + 3), (CX - 3, hip - 1), (CX + 4, sh + 3), (CX + 2, hip - 1)),
                  ((CX - 5, sh + 3), (CX - 3, hip - 1), (CX + 4, sh + 3), (CX + 2, hip - 1)), ((CX - 5, sh + 3), (CX - 3, hip - 1), (CX + 4, sh + 3), (CX + 2, hip - 1)),
                  ((CX - 4, sh - 2), (CX - 3, t - 2), (CX + 3, sh - 2), (CX + 2, t - 2)), ((CX - 3, sh - 2), (CX + 1, t - 2), (CX + 3, sh), (CX + 1, t - 1)),
                  ((CX - 4, sh), (CX - 2, t - 1), (CX + 2, sh - 2), (CX - 2, t - 2)), ((CX - 6, sh + 2), (CX - 8, sh + 3), (CX + 5, sh + 2), (CX + 7, sh + 3)),
                  ((CX - 6, sh + 1), (CX - 8, sh - 1), (CX + 5, sh + 1), (CX + 7, sh - 1)), ((CX - 4, sh - 2), (CX - 4, t - 1), (CX + 3, sh - 2), (CX + 3, t - 1))][phase]
            line(L0[0], L0[1], mv[0][0], mv[0][1], sleeve); line(mv[0][0], mv[0][1], mv[1][0], mv[1][1], sleeve); px(mv[1][0], mv[1][1], hand)
            line(R0[0], R0[1], mv[2][0], mv[2][1], sleeve); line(mv[2][0], mv[2][1], mv[3][0], mv[3][1], sleeve); px(mv[3][0], mv[3][1], hand)
            if phase in (0, 4): row(t + 2, hx0, hx0 + 2, mul(sk, .55))          # head thrown back, mouth open
        elif pose == 'laugh':          # side: doubled over laughing, a hand on the knee, mouth open
            line(CX + 1, sh + 1, CX + 2, hip + 1, sleeve); px(CX + 2, hip + 2, hand); px(hx0 + 2, t + 2, mul(sk, .4))
        elif pose == 'pat':            # side: a hand up on the other one's shoulder
            hp = [(CX + 5, sh - 1), (CX + 5, sh)][phase]; line(CX + 1, sh + 1, CX + 3, sh, sleeve); line(CX + 3, sh, hp[0], hp[1], sleeve); px(hp[0], hp[1], hand); px(hx0 + 2, t + 2, mul(sk, .45))
        elif pose == 'slap':           # side: reach, the slap, the hand coming back
            hp = [(CX + 4, sh + 2), (CX + 5, sh - 1), (CX + 3, sh + 3)][phase]; el = (CX + 2, sh + 3)
            line(CX + 1, sh + 1, el[0], el[1], sleeve); line(el[0], el[1], hp[0], hp[1], sleeve); px(hp[0], hp[1], hand); px(hp[0] + 1, hp[1], hand)
        elif pose == 'push':           # side: both arms out, shoving
            for k, col in ((0, sleeve), (1, mul(sleeve, .75))):
                hp = (CX + 5 + phase, sh + 2 + k); line(CX + 1 - k, sh + 1 + k, hp[0], hp[1], col); px(hp[0], hp[1], hand)
        elif pose == 'point':          # side: arm straight out, pointing down the street
            line(CX + 1, sh + 1, CX + 6, sh + 1, sleeve); px(CX + 7, sh + 1, hand)
        elif pose == 'stumble':        # side: thrown backward, arms flung up
            line(CX + 1, sh + 1, CX - 2, t - 1, sleeve); px(CX - 2, t - 2, hand); line(CX, sh + 1, CX + 3, t, mul(sleeve, .75)); px(CX + 4, t - 1, hand)
        elif pose == 'talk':
            ar = [(CX + 2, hip + 1), (CX + 4, sh + 4), (CX + 4, sh + 1), (CX + 3, sh + 5)][phase]
            line(CX + 1, sh + 1, CX + 1, sh + 4, sleeve); line(CX + 1, sh + 4, ar[0], ar[1], sleeve); px(ar[0], ar[1], hand)
            if phase in (1, 2): px(hx0 + 2, t + 2, mul(sk, .45))                                 # mouth open
    # ---- outline ----
    A = [[P[x, y][3] > 0 for y in range(44)] for x in range(44)]
    for x in range(44):
        for y in range(44):
            if not A[x][y] and any(0 <= x + dx < 44 and 0 <= y + dy < 44 and A[x + dx][y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): P[x, y] = OUTL
    return im

# frames per person: 0 side idle, 1-4 side walk, 5 front idle, 6-9 front walk (toward the camera), 10-13 back walk (hands in pockets)
FR = [('side', 0, False, 'walk')] + [('side', p, True, 'walk') for p in range(4)] + [('front', 0, False, 'walk')] + [('front', p, True, 'walk') for p in range(4)] + [('back', p, True, 'walk') for p in range(4)]
FR += [('side', p, True, 'phone') for p in range(4)] + [('front', p, True, 'phone') for p in range(4)]
FR += [('side', p, True, 'paper') for p in range(4)] + [('side', 0, False, 'turn'), ('side', 1, False, 'turn')] + [('front', p, True, 'paper') for p in range(4)]
FR += [('side', p, False, 'smoke') for p in range(4)] + [('side', p, False, 'sit') for p in range(4)] + [('side', 0, False, 'lean'), ('side', 1, False, 'lean')] + [('side', p, False, 'talk') for p in range(4)]
EX = [('front', p, False, 'dance') for p in range(6)] + [('side', p, False, 'slap') for p in range(3)] + [('side', p, False, 'push') for p in range(2)] + [('side', 0, False, 'point')]
EX += [('side', 0, False, 'stumble'), ('side', 0, False, 'floor'), ('side', 0, False, 'lie'), ('side', 1, False, 'lie'), ('side', 0, False, 'slump'), ('side', 1, False, 'slump')]
def shear(im, k, pivot):   # lean the body: rows above the pivot slide sideways
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    for y in range(44):
        dx = round((pivot - y) * k) if y < pivot else 0
        out.paste(im.crop((0, y, 44, y + 1)), (dx, y))
    return out
def drop(im, dy): out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste(im, (0, dy)); return out
def extra(c, v, ph, po, seed):
    H = c[1]; t = FEET - H + 1; hip = t + 4 + (9 if H >= 20 else 6)
    if po == 'dance': im = draw(c, v, ph, False, seed, 'dance'); return drop(im, 1) if ph in (1, 5) else im          # knees bent on the pump and the hips
    if po == 'push': im = draw(c, v, ph, False, seed, 'push'); return shear(im, .12 * (ph + 1), hip) if True else im
    if po == 'stumble': return shear(draw(c, v, 0, False, seed, 'stumble'), -.3, hip)
    if po == 'floor':    # knocked down: sitting on the pavement, legs out in front, leaning back on a hand
        im = draw(c, v, 0, False, seed, 'sit'); return drop(im, FEET - hip - 6)
    if po == 'lie':      # asleep on the ground: the body laid flat, head to the left; the chest rises
        im = draw(c, 'side', 0, False, seed, 'walk').rotate(90, expand=False); bb = im.getbbox(); out = Image.new('RGBA', (44, 44), (0, 0, 0, 0))
        if bb: out.paste(im.crop(bb), (max(0, 22 - (bb[2] - bb[0]) // 2), FEET + 1 - (bb[3] - bb[1]) - (1 if ph else 0) * 0))
        if ph:
            P = out.load(); bb2 = out.getbbox(); x0 = (bb2[0] + bb2[2]) // 2
            for x in range(x0 - 3, x0 + 2):
                for y in range(bb2[1], bb2[3]):
                    if P[x, y][3]: P[x, y - 1] = P[x, y]; break
        return out
    if po == 'slump':    # sat against the wall, head hanging; it nods
        im = draw(c, v, 0, False, seed, 'sit'); t2 = FEET - H + 7; P = im.load(); out = im.copy(); O = out.load()
        for y in range(t2 - 2, t2 + 5):
            for x in range(44): O[x, y] = (0, 0, 0, 0)
        for y in range(t2 - 2, t2 + 5):
            for x in range(43):
                if P[x, y][3]: O[x + 1, y + 1 + ph] = P[x, y]
        return out
    return draw(c, v, ph, False, seed, po)
ex = Image.new('RGBA', (44 * len(EX), 44 * len(CAST)), (0, 0, 0, 0))
for r, c in enumerate(CAST):
    for f, (v, ph, w, po) in enumerate(EX): ex.paste(extra(c, v, ph, po, r * 7 + 1), (f * 44, r * 44))
ex.save('/tmp/cast7_extra.png'); print('extras', ex.size)
EX2 = [('side', p, True, 'look') for p in range(4)] + [('side', p, False, 'laugh') for p in range(2)] + [('side', p, False, 'pat') for p in range(2)] + [('front', p, False, 'dance') for p in range(6, 14)]
def extra2(c, v, ph, po, seed):
    H = c[1]; t = FEET - H + 1; hip = t + 4 + (9 if H >= 20 else 6)
    if po == 'look': c2 = c[:9] + (c[9] + ' lookcam',); return draw(c2, 'side', ph, True, seed, 'walk')
    if po == 'laugh': return shear(draw(c, 'side', ph, False, seed, 'laugh'), .45 + .1 * ph, hip)
    if po == 'pat': return draw(c, 'side', ph, False, seed, 'pat')
    if po == 'dance':
        if ph == 13: return draw(c, 'side', 0, False, seed, 'stumble')                        # mid-spin, side on, arms up
        im = draw(c, 'front', ph, False, seed, 'dance')
        if ph == 6: return shear(im, .18, hip)
        if ph == 7: return shear(im, -.18, hip)
        if ph == 8: return shear(im, .25, hip + 2)
        if ph == 9: return shear(im, .12, hip)
        if ph == 10: return shear(im, -.12, hip)
        if ph == 11: return drop(im, 3)
        if ph == 12:
            P = im.load(); LG = (0, 0, 0, 0)
            for k in range(6): P[CX + 1 + k, hip + 2 + k // 2] = (40, 36, 40, 255)
            return im
        return im
ex2 = Image.new('RGBA', (44 * len(EX2), 44 * len(CAST)), (0, 0, 0, 0))
for r, c in enumerate(CAST):
    for f, (v, ph, w, po) in enumerate(EX2): ex2.paste(extra2(c, v, ph, po, r * 7 + 1), (f * 44, r * 44))
ex2.save('/tmp/cast7_extra2.png'); print('extras2', ex2.size)
rows = Image.new('RGBA', (44 * len(FR), 44 * len(CAST)), (0, 0, 0, 0))
for r, c in enumerate(CAST):
    for f, (v, ph, w, po) in enumerate(FR):
        rows.paste(draw(c, v, ph, w, seed=r * 7 + 1, pose=po), (f * 44, r * 44))     # same seed every frame: the stains stay put
rows.save('/tmp/cast7_rows.png')
S = 2; cw, chh = len(FR) * 26, 46
prev = Image.new('RGBA', (cw * S, len(CAST) * chh * S), (46, 46, 50, 255)); d = ImageDraw.Draw(prev)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
except Exception: font = None
for i, c in enumerate(CAST):
    gx, gy = 0, i * chh * S
    for f in range(len(FR)):
        fr = rows.crop((f * 44 + 9, i * 44 + 8, f * 44 + 35, i * 44 + 44)).resize((26 * S, 36 * S), Image.NEAREST)
        prev.alpha_composite(fr, (gx + f * 26 * S, gy + 8 * S))
    d.text((gx + 8, gy + 4), f'{i + 1}. {c[0]}', fill=(232, 226, 210), font=font)
prev.save('/tmp/cast7_preview.png'); print(prev.size)
