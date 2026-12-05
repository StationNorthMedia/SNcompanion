#!/usr/bin/env python3
import json
import os
import re
import shutil
import stat
import sys
import zipfile

MAX_ENTRIES = 500
MAX_TOTAL_UNCOMPRESSED_BYTES = 80 * 1024 * 1024  # 80 MB
MAX_FILE_BYTES = 25 * 1024 * 1024  # 25 MB

REQUIRED = [
    "companion.json", "persona.md", "roles.json",
    "base/avatar.png", "base/background.webp",
    "face/blink.png", "face/viseme_1.png", "face/viseme_2.png", "face/viseme_3.png", "face/viseme_4.png"
]


def is_symlink_zipinfo(info):
    mode = info.external_attr >> 16
    return stat.S_ISLNK(mode)


def safe_copy_capped(src, dst, max_bytes):
    copied = 0
    while True:
        chunk = src.read(65536)
        if not chunk:
            break
        copied += len(chunk)
        if copied > max_bytes:
            raise ValueError(f"Datei im ZIP überschreitet Einzel-Limit ({max_bytes} Bytes)")
        dst.write(chunk)
    return copied


def main():
    if len(sys.argv) != 3:
        print("Usage: import_companion_zip.py <zip_path> <companions_root>", file=sys.stderr)
        sys.exit(2)

    zip_path = os.path.abspath(sys.argv[1])
    companions_root = os.path.abspath(sys.argv[2])
    if not os.path.isfile(zip_path):
        raise ValueError("ZIP-Datei nicht gefunden")

    with zipfile.ZipFile(zip_path, "r") as zf:
        infos = zf.infolist()
        if len(infos) > MAX_ENTRIES:
            raise ValueError(f"Zu viele Einträge im ZIP (max. {MAX_ENTRIES})")

        total_declared = 0
        file_infos = []
        for info in infos:
            if is_symlink_zipinfo(info):
                raise ValueError(f"Symlinks sind im ZIP nicht erlaubt: {info.filename}")
            norm_name = info.filename.replace("\\", "/")
            if os.path.isabs(norm_name) or ".." in norm_name.split("/") or norm_name.startswith("/"):
                raise ValueError(f"Unsicherer Pfad im ZIP: {info.filename}")
            if info.is_dir():
                continue
            if info.file_size > MAX_FILE_BYTES:
                raise ValueError(f"Einzeldatei zu groß: {info.filename}")
            total_declared += info.file_size
            if total_declared > MAX_TOTAL_UNCOMPRESSED_BYTES:
                raise ValueError("Entpackte ZIP-Gesamtgröße überschreitet 80 MB Limit")
            file_infos.append((info, norm_name))

        names = [n for _, n in file_infos]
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

        meta_raw = zf.read(prefix + "companion.json")
        if len(meta_raw) > 1024 * 1024:
            raise ValueError("companion.json ist zu groß")
        meta = json.loads(meta_raw.decode("utf-8"))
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

        try:
            total_written = 0
            for info, norm_name in file_infos:
                rel = norm_name[len(prefix):] if prefix and norm_name.startswith(prefix) else norm_name
                if not rel:
                    continue
                dst = os.path.abspath(os.path.join(tmp_dir, rel))
                if not dst.startswith(tmp_dir + os.sep):
                    raise ValueError("Path Traversal erkannt")
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                with zf.open(info) as src, open(dst, "wb") as out:
                    total_written += safe_copy_capped(src, out, MAX_FILE_BYTES)
                    if total_written > MAX_TOTAL_UNCOMPRESSED_BYTES:
                        raise ValueError("Entpackte ZIP-Gesamtgröße überschreitet 80 MB Limit")

            for sub in ["base", "face", "motion", "fx", "sfx", "wardrobe"]:
                os.makedirs(os.path.join(tmp_dir, sub), exist_ok=True)

            if os.path.exists(target_dir):
                shutil.rmtree(target_dir)
            os.rename(tmp_dir, target_dir)
        except Exception:
            if os.path.exists(tmp_dir):
                shutil.rmtree(tmp_dir, ignore_errors=True)
            raise

        print(json.dumps({"id": comp_id, "name": meta.get("name", comp_id)}))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)
