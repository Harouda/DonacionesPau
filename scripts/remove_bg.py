#!/usr/bin/env python3
"""
Simple background removal for logos with a near-white background.
Usage:
  pip install pillow
  python scripts/remove_bg.py images/logo.png images/logo_clean.png

This is a heuristic approach: it turns nearly-white pixels fully transparent.
If your logo has more complex background, use a proper editor or an automatic service.
"""
import sys
from PIL import Image

def remove_bg(in_path, out_path, thresh=240):
    im = Image.open(in_path).convert("RGBA")
    datas = im.getdata()
    newData = []
    for item in datas:
        r,g,b,a = item
        if r >= thresh and g >= thresh and b >= thresh:
            newData.append((255,255,255,0))
        else:
            newData.append((r,g,b,a))
    im.putdata(newData)
    im.save(out_path, "PNG")
    print(f"Saved cleaned image to {out_path}")

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: python scripts/remove_bg.py input.png output.png")
        sys.exit(1)
    in_path = sys.argv[1]
    out_path = sys.argv[2]
    remove_bg(in_path, out_path)
