"""합성 TI4 사진 3장과 정답 목록(manifest)을 만든다. 시험 전용. 상자는 그린 육각과 맞춘다.
usage: python3 -I make-ti4-photos.py <outdir>"""
import json, math, sys, os
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
W, H = 1600, 1200
try: font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 30); small = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 18)
except Exception: font = small = ImageFont.load_default()
COL = {'red': (220, 40, 40), 'blue': (40, 90, 230), 'green': (40, 170, 70), 'yellow': (235, 200, 30), 'unknown': (120, 120, 120)}
MARK = {'galaxy': (255, 0, 0), 'player-red': (0, 255, 0), 'player-blue': (0, 0, 255)}
def box1000(x0, y0, x1, y1):
    c = lambda v, m: max(0, min(1000, round(v / m * 1000)))
    return [c(y0, H), c(x0, W), c(y1, H), c(x1, W)]  # [ymin,xmin,ymax,xmax]
photos = {}
# --- galaxy: 37 flat-top hexes, tilted 8 degrees, foreshortened 0.86 vertically ---
s, tilt, fy, cx, cy = 92, math.radians(8), 0.86, 800, 590
def tf(x, y):
    xr, yr = x * math.cos(tilt) - y * math.sin(tilt), x * math.sin(tilt) + y * math.cos(tilt)
    return cx + xr, cy + yr * fy
def hexc(q, r): return 1.5 * s * q, s * math.sqrt(3) * (r + q / 2)
cells = [(q, r) for q in range(-3, 4) for r in range(-3, 4) if abs(q + r) <= 3]
cells.sort(key=lambda c: (max(abs(c[0]), abs(c[1]), abs(c[0] + c[1])), c))
pool = [str(i) for i in range(19, 52)] + ['1', '2', '3']
ids = {cells[0]: '18'}
for c, i in zip(cells[1:], pool): ids[c] = i
img = Image.new('RGB', (W, H), (18, 18, 30)); d = ImageDraw.Draw(img)
items = []
def poly(q, r, k=0.97):
    x, y = hexc(q, r); return [tf(x + k * s * math.cos(math.radians(60 * i)), y + k * s * math.sin(math.radians(60 * i))) for i in range(6)]
for (q, r), tid in ids.items():
    p = poly(q, r); d.polygon(p, fill=(30, 40, 70) if tid != '18' else (70, 60, 40), outline=(200, 200, 220))
    x, y = tf(*hexc(q, r)); d.text((x - 16, y - 40), tid, fill=(255, 255, 255), font=font)
    xs, ys = [a for a, _ in p], [b for _, b in p]
    items.append({'id': 't' + tid, 'k': 'systems', 'ar': 'galaxy', 'b': box1000(min(xs), min(ys), max(xs), max(ys)), 'q': 1, 'u': 's', 'values': {'tileLabel': tid}})
def at(tid):
    return next(c for c, i in ids.items() if i == tid)
def unit(tid, dx, dy, color, kind, qty, u='s', known_color=True):
    q, r = at(tid); x, y = hexc(q, r); X, Y = tf(x + dx * s, y + dy * s)
    w, h = 26, 40  # standing piece: footprint (bottom) inside the hex
    x0, y0, x1, y1 = X - w / 2, Y - h * 0.85, X + w / 2, Y + h * 0.15
    d.rectangle([x0, y0, x1, y1], fill=COL[color if known_color else 'unknown'], outline=(255, 255, 255))
    if qty > 1: d.text((x1 + 2, y0), str(qty), fill=(255, 255, 255), font=small)
    v = {'unitType': kind}
    if known_color: v['observedColor'] = color
    items.append({'id': f'u-{tid}-{color}-{kind}', 'k': 'units', 'ar': 'galaxy', 'b': box1000(x0, y0, x1, y1), 'q': qty, 'u': u, 'values': v})
def token(tid, dx, dy, color):
    q, r = at(tid); x, y = hexc(q, r); X, Y = tf(x + dx * s, y + dy * s)
    d.ellipse([X - 14, Y - 14, X + 14, Y + 14], fill=COL[color], outline=(0, 0, 0))
    items.append({'id': f'c-{tid}-{color}', 'k': 'command', 'ar': 'galaxy', 'b': box1000(X - 14, Y - 14, X + 14, Y + 14), 'q': 1, 'u': 's', 'values': {'observedColor': color}})
# Mecatol: red fleet
unit('18', -0.45, 0.35, 'red', 'dreadnought', 2); unit('18', -0.05, 0.35, 'red', 'carrier', 1); unit('18', 0.35, 0.35, 'red', 'fighter', 3, u='g'); unit('18', 0.0, -0.1, 'red', 'infantry', 2); token('18', 0.45, -0.35, 'red')
# ring 1: blue
b1 = ids[cells[1]]; unit(b1, -0.3, 0.3, 'blue', 'cruiser', 1); unit(b1, 0.25, 0.3, 'blue', 'destroyer', 2); token(b1, 0.0, -0.35, 'blue')
# crowded hex with six groups (overflow test)
cr = ids[cells[8]]
for i, (col, kind, n) in enumerate([('green', 'dreadnought', 1), ('green', 'carrier', 1), ('green', 'fighter', 2), ('green', 'infantry', 3), ('yellow', 'destroyer', 1), ('yellow', 'cruiser', 1)]):
    unit(cr, -0.55 + 0.22 * i, 0.45 if i % 2 else 0.1, col, kind, n)
# unit with unread colour
uc = ids[cells[20]]; unit(uc, 0.0, 0.3, 'unknown', 'war sun', 1, known_color=False)
# space dock on a planet-less? just another unit
unit(ids[cells[12]], 0.0, 0.3, 'yellow', 'space dock', 1)
# a unit outside the galaxy (off-map) and one with no box (b:null)
d.rectangle([60, 1050, 86, 1090], fill=COL['blue'])
items.append({'id': 'u-off-blue-flagship', 'k': 'units', 'ar': 'galaxy', 'b': box1000(60, 1050, 86, 1090), 'q': 1, 'u': 's', 'values': {'observedColor': 'blue', 'unitType': 'flagship'}})
items.append({'id': 'u-nobox-red-pds', 'k': 'units', 'ar': 'galaxy', 'b': None, 'q': 1, 'u': 's', 'values': {'observedColor': 'red', 'unitType': 'PDS'}})
# two cards off the map
for i, (name, ctype, ar) in enumerate([('Leadership', 'strategy', 'faction'), ('Mutiny', 'agenda', 'agenda')]):
    x0, y0 = 1380, 80 + i * 260; d.rectangle([x0, y0, x0 + 160, y0 + 230], fill=(230, 220, 190), outline=(0, 0, 0)); d.text((x0 + 10, y0 + 100), name, fill=(0, 0, 0), font=small)
    items.append({'id': 'card-' + name, 'k': 'cards', 'ar': ar, 'b': box1000(x0, y0, x0 + 160, y0 + 230), 'q': 1, 'u': 's', 'values': {'printedName': name, 'cardType': ctype}})
d.rectangle([0, 0, 50, 50], fill=MARK['galaxy']); img.save(os.path.join(out, 'ti4-galaxy.jpg'), quality=90); photos['galaxy'] = items
# --- player areas ---
def player(key, color, groups):
    img = Image.new('RGB', (W, H), (40, 35, 30)); d = ImageDraw.Draw(img); its = []
    d.rectangle([200, 200, 1400, 1000], fill=(60, 55, 50), outline=(200, 200, 200))
    for i, (kind, n, extra) in enumerate(groups):
        x0, y0 = 300 + (i % 3) * 360, 320 + (i // 3) * 340
        for j in range(n): d.ellipse([x0 + j * 22, y0, x0 + j * 22 + 40, y0 + 40], fill=COL[color] if kind != 'trade' else (230, 180, 40), outline=(0, 0, 0))
        b = box1000(x0, y0, x0 + (n - 1) * 22 + 40, y0 + 40)
        if kind == 'cards':
            d.rectangle([x0, y0, x0 + 160, y0 + 230], fill=(230, 220, 190)); d.text((x0 + 10, y0 + 100), extra, fill=(0, 0, 0), font=small); b = box1000(x0, y0, x0 + 160, y0 + 230)
            its.append({'id': f'{key}-card', 'k': 'cards', 'ar': 'faction', 'b': b, 'q': 1, 'u': 's', 'values': {'printedName': extra, 'cardType': 'action'}})
        elif kind == 'trade': its.append({'id': f'{key}-trade', 'k': 'trade', 'ar': 'faction', 'b': b, 'q': n, 'u': 'g', 'values': {'observedColor': color, 'resourceType': 'trade good'}})
        else: its.append({'id': f'{key}-cmd-{i}', 'k': 'command', 'ar': 'faction', 'b': b, 'q': n, 'u': 'g', 'values': {'observedColor': color}})
    d.rectangle([0, 0, 50, 50], fill=MARK[key]); img.save(os.path.join(out, f'ti4-{key}.jpg'), quality=90); photos[key] = its
player('player-red', 'red', [('command', 3, ''), ('command', 2, ''), ('trade', 4, ''), ('cards', 1, 'Sabotage')])
player('player-blue', 'blue', [('command', 5, ''), ('trade', 2, '')])
json.dump({'width': W, 'height': H, 'marks': MARK, 'photos': photos}, open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
print({k: len(v) for k, v in photos.items()})
