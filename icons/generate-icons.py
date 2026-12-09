#!/usr/bin/env python3
"""Draw FitWin icons (standard library only).

    python3 icons/generate-icons.py

The mark is a gold dumbbell on the app's dark surface, kept inside the
center so iOS corner rounding and Android maskable crops don't clip it.
Maskable files use a smaller scale so the mark sits in the 80% safe zone.
"""
import struct
import zlib
from pathlib import Path

BG = (5, 8, 12)
SURFACE = (6, 22, 30)
CYAN = (0, 229, 255)
CYAN_DIM = (0, 70, 88)
GOLD = (232, 192, 64)     # #e8c040
GOLD_LT = (255, 220, 120)

OUT = Path(__file__).resolve().parent


def write_png(path, size, rgb):
    stride = size * 3
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        raw.extend(rgb[y * stride:(y + 1) * stride])

    def chunk(tag, data):
        return (struct.pack('>I', len(data)) + tag + data
                + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff))

    ihdr = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    png = (b'\x89PNG\r\n\x1a\n'
           + chunk(b'IHDR', ihdr)
           + chunk(b'IDAT', zlib.compress(bytes(raw), 9))
           + chunk(b'IEND', b''))
    path.write_bytes(png)


def lerp(a, b, t):
    if t <= 0:
        return a
    if t >= 1:
        return b
    return tuple(int(a[i] + (b[i] - a[i]) * t + 0.5) for i in range(3))


def cover(dist, aa):
    return max(0.0, min(1.0, 0.5 - dist / aa))


def rounded_rect_dist(x, y, x0, y0, x1, y1, r):
    hx = (x1 - x0) * 0.5 - r
    hy = (y1 - y0) * 0.5 - r
    dx = abs(x - (x0 + x1) * 0.5) - hx
    dy = abs(y - (y0 + y1) * 0.5) - hy
    ox = dx if dx > 0 else 0.0
    oy = dy if dy > 0 else 0.0
    outside = (ox * ox + oy * oy) ** 0.5
    inside = dx if dx > dy else dy
    if inside > 0:
        inside = 0.0
    return outside + inside - r


def grid_hit(v):
    phase = ((v + 1) * 0.5) * 7
    return abs(phase - round(phase)) < 0.04


def color_at(nx, ny, scale, aa):
    x = nx / scale
    y = ny / scale
    r = (x * x + y * y) ** 0.5
    aa_s = aa / scale
    col = BG
    if grid_hit(nx) or grid_hit(ny):
        col = lerp(col, CYAN_DIM, 0.85)
    col = lerp(col, SURFACE, cover(r - 0.70, aa_s))
    glow = max(0.0, 1.0 - abs(r - 0.72) / 0.09)
    col = lerp(col, CYAN, glow * 0.35)
    ring = min(cover(r - 0.755, aa_s), cover(0.685 - r, aa_s))
    col = lerp(col, CYAN, ring)

    def plate(x0, x1, y0, y1):
        return cover(rounded_rect_dist(x, y, x0, y0, x1, y1, 0.04), aa_s)

    plates = 0.0
    for box in (
        (-0.60, -0.48, -0.46, 0.46),
        (-0.44, -0.34, -0.32, 0.32),
        (0.34, 0.44, -0.32, 0.32),
        (0.48, 0.60, -0.46, 0.46),
    ):
        plates = max(plates, plate(*box))
    col = lerp(col, GOLD, plates)
    bar = cover(rounded_rect_dist(x, y, -0.38, -0.07, 0.38, 0.07, 0.07), aa_s)
    col = lerp(col, GOLD_LT, bar)
    return col


def render(size, scale):
    ss = 2
    big = size * ss
    acc_r = [0] * (size * size)
    acc_g = [0] * (size * size)
    acc_b = [0] * (size * size)
    aa = 2.0 / big
    for sy in range(big):
        ny = ((sy + 0.5) / big) * 2 - 1
        row = sy // ss
        for sx in range(big):
            nx = ((sx + 0.5) / big) * 2 - 1
            c = color_at(nx, ny, scale, aa)
            i = row * size + (sx // ss)
            acc_r[i] += c[0]
            acc_g[i] += c[1]
            acc_b[i] += c[2]
    samples = ss * ss
    out = bytearray(size * size * 3)
    for i in range(size * size):
        out[i * 3] = acc_r[i] // samples
        out[i * 3 + 1] = acc_g[i] // samples
        out[i * 3 + 2] = acc_b[i] // samples
    return bytes(out)


def main():
    # scale 1 fills the design; maskable is shrunk so the ring stays
    # inside the center 80% circle Android is allowed to crop to.
    specs = {
        'favicon-32.png': (32, 1.0),
        'apple-touch-icon.png': (180, 1.0),
        'icon-192.png': (192, 1.0),
        'icon-512.png': (512, 1.0),
        'icon-maskable-192.png': (192, 0.82),
        'icon-maskable-512.png': (512, 0.82),
    }
    for name, (size, scale) in specs.items():
        write_png(OUT / name, size, render(size, scale))
        print(f'wrote {name} ({size}x{size})')


if __name__ == '__main__':
    main()
