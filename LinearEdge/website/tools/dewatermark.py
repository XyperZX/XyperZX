"""Remove the supplier's semi-transparent tiled watermark from product photos.

Model: a watermark blended with alpha a toward colour c changes each pixel by  a*(c - I).
In the high-pass band this is approximately  hp = A(p) + B(p) * L(p),  where L is the blurred image.
A(p), B(p) are fitted per pixel and per channel by least squares across all images of the same size
(the watermark is pixel-aligned in every photo). They are then subtracted from each image.

Usage: python3 -I tools/dewatermark.py <in_dir> <out_dir> [sigma]
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

SIGMA = float(sys.argv[3]) if len(sys.argv) > 3 else 8.0
# file-name prefixes left out of the fit (photos with their own fixed-position text, e.g. stainless series)
EXCLUDE = [x for x in (sys.argv[4].split(',') if len(sys.argv) > 4 else []) if x]

def bands(im):
    a = np.asarray(im, dtype=np.float32)
    L = np.asarray(im.filter(ImageFilter.GaussianBlur(SIGMA)), dtype=np.float32)
    return a, L, a - L

def fit(files):
    n = 0
    for f in files:
        a, L, hp = bands(Image.open(f).convert('RGB'))
        if n == 0:
            sh = np.zeros_like(a); sl = np.zeros_like(a); sll = np.zeros_like(a); shl = np.zeros_like(a)
        sh += hp; sl += L; sll += L * L; shl += hp * L; n += 1
    mh, ml = sh / n, sl / n
    var = sll / n - ml * ml
    B = (shl / n - mh * ml) / np.maximum(var, 25.0)  # guard flat pixels
    A = mh - B * ml
    return A, B

def mask_of(files):
    """Where the watermark actually lives, from a robust median of the high-pass band (content averages out,
    the aligned watermark does not). Dilated and feathered; elsewhere pixels stay untouched."""
    hp = []
    for f in files[:: max(1, len(files) // 120)]:
        im = Image.open(f).convert('L'); w, h = im.size
        im = im.resize((w // 2, h // 2))
        a = np.asarray(im, dtype=np.float32); b = np.asarray(im.filter(ImageFilter.GaussianBlur(4)), dtype=np.float32)
        hp.append(a - b)
    W = np.abs(np.median(np.stack(hp), axis=0))
    m = (W > max(1.5, np.percentile(W, 90))).astype(np.uint8) * 255
    m = Image.fromarray(m).resize((w, h))
    m = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3))
    return (np.asarray(m, dtype=np.float32) / 255.0)[..., None]

def clean(f, A, B, M):
    a, L, _ = bands(Image.open(f).convert('RGB'))
    out = np.clip(a - M * (A + B * L), 0, 255).astype(np.uint8)
    return Image.fromarray(out)

def main():
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    groups = {}
    for n in sorted(os.listdir(src)):
        p = os.path.join(src, n)
        groups.setdefault(Image.open(p).size, []).append(p)
    for size, files in groups.items():
        if len(files) < 20:  # too few to estimate reliably: copy unchanged
            for p in files: Image.open(p).convert('RGB').save(os.path.join(dst, os.path.basename(p)), 'WEBP', quality=92)
            print('copied', size, len(files)); continue
        fitset = [p for p in files if not EXCLUDE or not any(x in os.path.basename(p) for x in EXCLUDE)]
        A, B = fit(fitset)
        M = mask_of(fitset)
        for p in files:
            clean(p, A, B, M).save(os.path.join(dst, os.path.basename(p)), 'WEBP', quality=92)
        print('cleaned', size, len(files))

if __name__ == '__main__':
    main()
