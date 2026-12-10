# the cinema art pack: each picture kept exactly as drawn. The curtain's pale checker backdrop (fake transparency) is made truly
# transparent by flooding in from the edges over light, grey pixels only; then empty margins are trimmed. Nothing else is touched.
import sys, json, base64, io
from PIL import Image
import numpy as np
from scipy import ndimage
def cut(path):
    a = np.array(Image.open(path).convert('RGBA')).astype(int); rgb = a[:, :, :3]
    light = (rgb.min(2) > 200) & (rgb.max(2) - rgb.min(2) < 14)
    lab, n = ndimage.label(light); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge)); a[:, :, 3] = np.where(bg, 0, 255)
    ys, xs = np.where(~bg); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return Image.fromarray(a.astype(np.uint8))
out = {}
for key, path, mode in [('backdrop', sys.argv[1], 'as is'), ('curtain', sys.argv[2], 'cut')]:
    im = Image.open(path).convert('RGBA') if mode == 'as is' else cut(path)
    im.save('/tmp/cin/%s.png' % key); b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
    out[key] = {'w': im.size[0], 'h': im.size[1], 'src': 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()}
    print(key, im.size, len(b.getvalue()))
open(sys.argv[3], 'w').write('/* the cinema art pack: the pictures as drawn */\nconst CINE_ART = ' + json.dumps(out) + ';\n')
# the shower silhouettes: every frame of each GIF, black where it's drawn and see-through elsewhere, laid out 6 across, 2 down
from PIL import ImageSequence
for key, path in [('silFront', sys.argv[4]), ('silBack', sys.argv[5])]:
    src = Image.open(path); fr = [np.array(f.convert('RGBA')).astype(int) for f in ImageSequence.Iterator(src)]
    W, H = fr[0].shape[1], fr[0].shape[0]; n = len(fr); cols = 6; rows = (n + cols - 1) // cols
    sheet = np.zeros((H * rows, W * cols, 4), np.uint8); top, bot = H, 0
    for i, f in enumerate(fr):
        dark = f[:, :, 3] > 127; t = f.astype(np.uint8).copy(); t[:, :, 3] = np.where(dark, 255, 0)
        ys = np.where(dark[:, 12:-12].sum(1) > 3)[0]; ys = ys[(ys > 3) & (ys < H - 4)]; top = min(top, ys.min()); bot = max(bot, ys.max())
        sheet[(i // cols) * H:(i // cols + 1) * H, (i % cols) * W:(i % cols + 1) * W] = t
    im = Image.fromarray(sheet); b = io.BytesIO(); im.save(b, 'PNG', optimize=True); im.save('/tmp/cin/%s.png' % key)
    out[key] = {'w': im.size[0], 'h': im.size[1], 'cw': W, 'ch': H, 'n': n, 'cols': cols, 'top': int(top), 'bot': int(bot), 'ms': src.info.get('duration', 100),
                'src': 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()}
    print(key, im.size, n, top, bot, len(b.getvalue()))
open(sys.argv[3], 'w').write('/* the cinema art pack: the pictures as drawn */\nconst CINE_ART = ' + json.dumps(out) + ';\n')
