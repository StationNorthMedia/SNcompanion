import argparse
from pathlib import Path
import numpy as np
from PIL import Image


def key(img):
    a = np.asarray(img.convert("RGBA").resize((1376, 768), Image.LANCZOS)).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (g > 95) & (g > r * 1.25) & (g > b * 1.25)
    a[..., 3][bg] = 0
    spill = (~bg) & (g > (r + b) / 2 * 1.05)
    a[..., 1][spill] = np.minimum(g[spill], (r[spill] + b[spill]) / 2 * 1.05)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def composite(body, master_img):
    x0, y0, x1, y1 = 550, 40, 820, 255
    head = master_img.crop((x0, y0, x1, y1))
    h = np.asarray(head).astype(np.float32)
    fe = 25
    ramp = np.ones(y1 - y0, np.float32)
    ramp[-fe:] = np.linspace(1, 0, fe)
    h[..., 3] *= ramp[:, None]
    body = body.copy()
    body.alpha_composite(Image.fromarray(h.astype(np.uint8)), (x0, y0))
    return body


def main():
    default_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Key green-screen wardrobe sprites and composite companion face.")
    parser.add_argument("--companion", default="the_queen", help="Target companion ID under public/companions/<id>")
    parser.add_argument("--repo-root", default=str(default_root), help="Repository root path")
    parser.add_argument("--master", default=None, help="Optional path to master avatar PNG")
    parser.add_argument("pairs", nargs="+", help="Pairs of <src_image> <output_name>")
    args = parser.parse_args()

    if len(args.pairs) % 2 != 0:
        parser.error("Expected pairs of <src_image> <output_name>")

    public_dir = Path(args.repo_root) / "public"
    if args.master:
        master_path = Path(args.master)
    else:
        comp_base = public_dir / "companions" / args.companion / "base" / "avatar.png"
        master_path = comp_base if comp_base.exists() else (public_dir / "personas" / "persona_sn_queen" / "avatar.png")

    master_img = Image.open(master_path).convert("RGBA")
    wardrobe_dir = public_dir / "companions" / args.companion / "wardrobe"
    wardrobe_dir.mkdir(parents=True, exist_ok=True)

    for src, name in zip(args.pairs[0::2], args.pairs[1::2]):
        out = composite(key(Image.open(src)), master_img)
        out.save(wardrobe_dir / f"{name}.png")
        print("ok", name)


if __name__ == "__main__":
    main()
