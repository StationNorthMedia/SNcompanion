#!/usr/bin/env python3
import os
import sys
import subprocess
import json
import numpy as np
from PIL import Image

# Exact 16:9 Master Coordinates (1376 x 768)
BOXES = {
    "eyes":  {"x": 615, "y": 130, "w": 150, "h": 45},
    "mouth": {"x": 650, "y": 195, "w": 80,  "h": 35},
    "hair_left":  {"x": 550, "y": 80,  "w": 70,  "h": 180},
    "hair_right": {"x": 750, "y": 80,  "w": 70,  "h": 180}
}

def slice_veo_video(video_path, output_dir):
    os.makedirs(output_dir, exist_ok=True)
    temp_dir = os.path.join(output_dir, "temp_full_frames")
    os.makedirs(temp_dir, exist_ok=True)
    
    for k in BOXES:
        os.makedirs(os.path.join(output_dir, k), exist_ok=True)

    print(f"[*] Decoding Veo video: {video_path}")
    
    # 1. Extract 16:9 full frames via ffmpeg
    cmd = [
        "ffmpeg", "-y", "-i", video_path,
        "-r", "24",
        os.path.join(temp_dir, "frame_%04d.png")
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print("[-] ffmpeg error:", res.stderr)
        return False
        
    frames = sorted([f for f in os.listdir(temp_dir) if f.startswith("frame_")])
    total = len(frames)
    print(f"[+] Total frames extracted: {total}")
    
    # 2. Slice each feature box
    for idx, f in enumerate(frames):
        img_path = os.path.join(temp_dir, f)
        img = Image.open(img_path).convert("RGBA")
        
        for name, box in BOXES.items():
            x, y, w, h = box["x"], box["y"], box["w"], box["h"]
            crop_img = img.crop((x, y, x + w, y + h))
            
            # Chroma-key despill for hair boxes touching the greenscreen
            if "hair" in name:
                arr = np.array(crop_img, dtype=np.float32)
                r, g, b, a = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]
                green_diff = g - np.maximum(r, b)
                alpha_mask = np.clip(1.0 - (green_diff - 15.0) / 30.0, 0.0, 1.0)
                arr[:, :, 1] = np.where(green_diff > 0, np.maximum(r, b) * 0.95, arr[:, :, 1])
                arr[:, :, 3] = a * alpha_mask
                crop_img = Image.fromarray(arr.astype(np.uint8))
                
            crop_img.save(os.path.join(output_dir, name, f"f_{idx:03d}.png"))
            
    # Cleanup temp full frames
    for f in frames:
        os.remove(os.path.join(temp_dir, f))
    os.rmdir(temp_dir)
    
    # 3. Export manifest
    manifest = {
        "source": os.path.basename(video_path),
        "total_frames": total,
        "fps": 24,
        "boxes": BOXES
    }
    with open(os.path.join(output_dir, "manifest.json"), "w") as mf:
        json.dump(manifest, mf, indent=2)
        
    print(f"[+] Success! Sliced {total} frames into {list(BOXES.keys())} at {output_dir}")
    return True

if __name__ == "__main__":
    vid = sys.argv[1] if len(sys.argv) > 1 else "/home/plex/Dokumente/GEMINI2027/Lyra/lyra_veo.mp4"
    out = sys.argv[2] if len(sys.argv) > 2 else "/home/plex/Dokumente/GEMINI2027/companion-demo/public/assets/features_stream"
    if os.path.exists(vid):
        slice_veo_video(vid, out)
    else:
        print(f"[i] Ready and waiting for: {vid}")
