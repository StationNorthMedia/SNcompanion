#!/usr/bin/env python3
import sys
import os
import subprocess
import json
import numpy as np
from PIL import Image

def process_veo_video(video_path, output_dir):
    os.makedirs(output_dir, exist_ok=True)
    temp_frames_dir = os.path.join(output_dir, 'temp_raw')
    os.makedirs(temp_frames_dir, exist_ok=True)
    
    print(f"[*] Processing Veo video: {video_path}")
    
    # 1. Extract frames with ffmpeg
    # Head crop in 1376x768 is: x=540, y=40, w=296, h=300
    cmd_extract = [
        'ffmpeg', '-y', '-i', video_path,
        '-vf', 'crop=296:300:540:40',
        '-r', '24',
        os.path.join(temp_frames_dir, 'raw_%04d.png')
    ]
    
    print("[*] Running ffmpeg head crop...")
    res = subprocess.run(cmd_extract, capture_output=True, text=True)
    if res.returncode != 0:
        print("[-] ffmpeg failed:", res.stderr)
        return False
        
    raw_files = sorted([f for f in os.listdir(temp_frames_dir) if f.startswith('raw_')])
    print(f"[+] Extracted {len(raw_files)} raw head frames")
    
    # 2. Chroma-key despill filter on each frame
    processed_count = 0
    for f in raw_files:
        p_raw = os.path.join(temp_frames_dir, f)
        img = Image.open(p_raw).convert('RGBA')
        arr = np.array(img, dtype=np.float32)
        
        r, g, b, a = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]
        
        # Greenscreen detection:
        green_diff = g - np.maximum(r, b)
        
        # Mask: 0 where pure green, 1 where character
        # Soft transition between diff=15 and diff=45
        alpha_mask = np.clip(1.0 - (green_diff - 15.0) / 30.0, 0.0, 1.0)
        
        # Despill green reflection on blond hair
        arr[:, :, 1] = np.where(green_diff > 0, np.maximum(r, b) * 0.95, arr[:, :, 1])
        arr[:, :, 3] = a * alpha_mask
        
        out_img = Image.fromarray(arr.astype(np.uint8))
        out_name = f"head_{processed_count:03d}.png"
        out_img.save(os.path.join(output_dir, out_name))
        processed_count += 1
        
    # Clean temp
    for f in raw_files:
        os.remove(os.path.join(temp_frames_dir, f))
    os.rmdir(temp_frames_dir)
    
    # 3. Write metadata
    meta = {
        "source": os.path.basename(video_path),
        "total_frames": processed_count,
        "fps": 24,
        "anchor_x": 540,
        "anchor_y": 40,
        "width": 296,
        "height": 300
    }
    with open(os.path.join(output_dir, 'meta.json'), 'w') as mf:
        json.dump(meta, mf, indent=2)
        
    print(f"[+] Successfully exported {processed_count} alpha-keyed head frames to {output_dir}")
    return True

if __name__ == '__main__':
    video = sys.argv[1] if len(sys.argv) > 1 else '/home/plex/Dokumente/GEMINI2027/Lyra/lyra_veo.mp4'
    out = sys.argv[2] if len(sys.argv) > 2 else '/home/plex/Dokumente/GEMINI2027/companion-demo/public/assets/head_stream'
    if os.path.exists(video):
        process_veo_video(video, out)
    else:
        print(f"[i] Ready and waiting for: {video}")
