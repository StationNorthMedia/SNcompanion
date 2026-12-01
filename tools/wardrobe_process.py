import sys, numpy as np
from PIL import Image
ROOT = "/home/plex/Dokumente/GEMINI2027/companion-demo/public"
MASTER = Image.open(f"{ROOT}/personas/persona_sn_queen/avatar.png").convert("RGBA")

def key(img):
    a = np.asarray(img.convert("RGBA").resize((1376, 768), Image.LANCZOS)).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (g > 95) & (g > r * 1.25) & (g > b * 1.25)
    a[..., 3][bg] = 0
    spill = (~bg) & (g > (r + b) / 2 * 1.05)
    a[..., 1][spill] = np.minimum(g[spill], (r[spill] + b[spill]) / 2 * 1.05)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))

def composite(body):
    x0, y0, x1, y1 = 550, 40, 820, 255
    head = MASTER.crop((x0, y0, x1, y1))
    h = np.asarray(head).astype(np.float32)
    fe = 25
    ramp = np.ones(y1 - y0, np.float32)
    ramp[-fe:] = np.linspace(1, 0, fe)
    h[..., 3] *= ramp[:, None]
    body = body.copy()
    body.alpha_composite(Image.fromarray(h.astype(np.uint8)), (x0, y0))
    return body

for src, name in zip(sys.argv[1::2], sys.argv[2::2]):
    out = composite(key(Image.open(src)))
    out.save(f"{ROOT}/companions/the_queen/wardrobe/{name}.png")
    print("ok", name)
