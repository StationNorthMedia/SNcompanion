#!/usr/bin/env python3
import json, os, re, shutil, sys, zipfile

if len(sys.argv) != 3:
    print("Usage: import_companion_zip.py <zip_path> <companions_root>", file=sys.stderr)
    sys.exit(2)

zip_path, companions_root = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
REQUIRED = [
    "companion.json", "persona.md", "roles.json",
    "base/avatar.png", "base/background.webp",
    "face/blink.png", "face/viseme_1.png", "face/viseme_2.png", "face/viseme_3.png", "face/viseme_4.png"
]

with zipfile.ZipFile(zip_path, "r") as zf:
    names = [n for n in zf.namelist() if not n.endswith("/")]
    for n in names:
        if os.path.isabs(n) or ".." in n.replace("\\", "/").split("/"):
            raise ValueError(f"Unsicherer Pfad im ZIP: {n}")

    # Erlaubt entweder Dateien im Root des ZIPs oder in genau einem Unterordner <id>/
    prefix = ""
    if "companion.json" not in names:
        top_dirs = {n.split("/")[0] for n in names if "/" in n}
        if len(top_dirs) == 1:
            candidate = next(iter(top_dirs)) + "/"
            if candidate + "companion.json" in names:
                prefix = candidate
    if not prefix and "companion.json" not in names:
        raise ValueError("companion.json fehlt im ZIP-Paket")

    for req in REQUIRED:
        if prefix + req not in names:
            raise ValueError(f"Pflichtdatei fehlt im ZIP-Paket: {req}")

    meta = json.loads(zf.read(prefix + "companion.json").decode("utf-8"))
    comp_id = re.sub(r"[^a-z0-9_]", "_", str(meta.get("id", "")).lower()).strip("_")
    if not comp_id:
        raise ValueError("Ungültige companion.json id")

    target_dir = os.path.abspath(os.path.join(companions_root, comp_id))
    if not target_dir.startswith(companions_root + os.sep):
        raise ValueError("Ungültiges Zielverzeichnis")

    tmp_dir = target_dir + "_tmp_import"
    if os.path.exists(tmp_dir):
        shutil.rmtree(tmp_dir)
    os.makedirs(tmp_dir, exist_ok=True)

    for n in names:
        rel = n[len(prefix):] if prefix and n.startswith(prefix) else n
        if not rel:
            continue
        dst = os.path.abspath(os.path.join(tmp_dir, rel))
        if not dst.startswith(tmp_dir + os.sep):
            raise ValueError("Path Traversal erkannt")
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with zf.open(n) as src, open(dst, "wb") as out:
            shutil.copyfileobj(src, out)

    for sub in ["base", "face", "motion", "fx", "sfx", "wardrobe"]:
        os.makedirs(os.path.join(tmp_dir, sub), exist_ok=True)

    if os.path.exists(target_dir):
        shutil.rmtree(target_dir)
    os.rename(tmp_dir, target_dir)
    print(json.dumps({"id": comp_id, "name": meta.get("name", comp_id)}))
