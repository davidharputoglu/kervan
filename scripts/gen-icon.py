#!/usr/bin/env python3
"""Génère les icônes de Kervan (build/icon.png 512x512, build/icon.ico 256x256, electron/icon.png).
N'utilise que la bibliothèque standard Python. Usage : python3 scripts/gen-icon.py"""
import os
import struct
import zlib

S = 512          # taille finale
SS = 3           # suréchantillonnage (anti-aliasing)
W = S * SS


def rrect(x, y, x0, y0, x1, y1, r):
    """Vrai si le point (x, y) est dans le rectangle arrondi."""
    if x < x0 or x > x1 or y < y0 or y > y1:
        return False
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    dx = x - cx
    dy = y - cy
    return dx * dx + dy * dy <= r * r


def rect(x, y, x0, y0, x1, y1):
    return x0 <= x <= x1 and y0 <= y <= y1


def circle(x, y, cx, cy, r):
    dx = x - cx
    dy = y - cy
    return dx * dx + dy * dy <= r * r


def clamp(v):
    return 0 if v < 0 else 255 if v > 255 else int(v)


def over(dst, i, r, g, b, a):
    """Compose (r, g, b, a) sur le tampon RGBA dst à l'index i (a dans [0, 1])."""
    da = dst[i + 3] / 255.0
    out_a = a + da * (1 - a)
    if out_a <= 0:
        return
    for k, c in enumerate((r, g, b)):
        dc = dst[i + k]
        dst[i + k] = clamp((c * a + dc * da * (1 - a)) / out_a)
    dst[i + 3] = clamp(out_a * 255)


def lerp(a, b, t):
    return a + (b - a) * t


def build_hi():
    buf = bytearray(W * W * 4)
    # Positions en unités 512 (converties avec l'échelle SS)
    scale = 1.0 / SS
    for py in range(W):
        y = (py + 0.5) * scale
        for px in range(W):
            x = (px + 0.5) * scale
            i = (py * W + px) * 4
            if not rrect(x, y, 10, 10, 502, 502, 104):
                continue
            # Fond : dégradé vertical + halo cyan derrière le train
            t = (y - 10) / 492.0
            r = lerp(15, 8, t)
            g = lerp(95, 51, t)
            b = lerp(117, 68, t)
            dx = x - 256
            dy = y - 250
            d = (dx * dx + dy * dy) ** 0.5
            halo = max(0.0, 1.0 - d / 250.0) ** 1.6 * 0.75
            r = lerp(r, 34, halo)
            g = lerp(g, 211, halo)
            b = lerp(b, 238, halo)
            over(buf, i, r, g, b, 1.0)

            # Fumée / vapeur (derrière le train)
            if circle(x, y, 290, 110, 15):
                over(buf, i, 224, 242, 254, 0.85)
            if circle(x, y, 328, 78, 21):
                over(buf, i, 224, 242, 254, 0.62)
            if circle(x, y, 374, 44, 16):
                over(buf, i, 224, 242, 254, 0.42)

            # Rails
            if rrect(x, y, 76, 398, 436, 428, 14):
                over(buf, i, 8, 31, 42, 0.92)
            if rrect(x, y, 100, 409, 412, 415, 3):
                over(buf, i, 34, 211, 238, 0.9)

            # Caisse du train (avant)
            if rrect(x, y, 140, 126, 372, 382, 44):
                over(buf, i, 248, 250, 252, 1.0)
            # Toit
            if rrect(x, y, 168, 126, 344, 144, 8):
                over(buf, i, 226, 232, 240, 1.0) if rrect(x, y, 140, 126, 372, 382, 44) else None
            # Pare-brise
            if rrect(x, y, 170, 160, 342, 254, 24):
                over(buf, i, 8, 47, 73, 1.0)
            # Reflets du pare-brise
            if circle(x, y, 312, 180, 9):
                over(buf, i, 103, 232, 249, 0.75)
            if circle(x, y, 288, 174, 4):
                over(buf, i, 103, 232, 249, 0.6)
            # Bande turquoise
            if rrect(x, y, 140, 276, 372, 294, 4):
                over(buf, i, 14, 116, 144, 1.0)
            # Grille
            if rrect(x, y, 196, 344, 316, 364, 8):
                over(buf, i, 8, 31, 42, 1.0)
            # Phares (halo puis coeur)
            if circle(x, y, 200, 324, 36):
                over(buf, i, 253, 230, 138, 0.28)
            if circle(x, y, 312, 324, 36):
                over(buf, i, 253, 230, 138, 0.28)
            if circle(x, y, 200, 324, 19):
                over(buf, i, 253, 230, 138, 1.0)
            if circle(x, y, 312, 324, 19):
                over(buf, i, 253, 230, 138, 1.0)
            if circle(x, y, 200, 324, 9):
                over(buf, i, 255, 255, 255, 1.0)
            if circle(x, y, 312, 324, 9):
                over(buf, i, 255, 255, 255, 1.0)
            # Attelage inférieur
            if rect(x, y, 214, 382, 232, 398) or rect(x, y, 280, 382, 298, 398):
                over(buf, i, 8, 31, 42, 1.0)
    return buf


def downsample(buf, size, factor):
    out_size = size // factor
    out = bytearray(out_size * out_size * 4)
    for y in range(out_size):
        for x in range(out_size):
            rs = gs = bs = as_ = 0
            for dy in range(factor):
                row = ((y * factor + dy) * size + x * factor) * 4
                for dx in range(factor):
                    i = row + dx * 4
                    a = buf[i + 3]
                    rs += buf[i] * a
                    gs += buf[i + 1] * a
                    bs += buf[i + 2] * a
                    as_ += a
            j = (y * out_size + x) * 4
            if as_ > 0:
                out[j] = rs // as_
                out[j + 1] = gs // as_
                out[j + 2] = bs // as_
            out[j + 3] = as_ // (factor * factor)
    return out


def png_bytes(w, h, rgba):
    raw = bytearray()
    stride = w * 4
    for y in range(h):
        raw.append(0)
        raw += rgba[y * stride:(y + 1) * stride]

    def chunk(tag, data):
        c = struct.pack('>I', len(data)) + tag + data
        return c + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

    png = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(bytes(raw), 9))
    png += chunk(b'IEND', b'')
    return png


def ico_bytes(png256):
    # ICONDIR + une entrée ICONDIRENTRY pointant vers un PNG 256x256
    header = struct.pack('<HHH', 0, 1, 1)
    entry = struct.pack('<BBBBHHII', 0, 0, 0, 0, 1, 32, len(png256), 6 + 16)
    return header + entry + png256


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    hi = build_hi()
    img512 = downsample(hi, W, SS)
    # 512 -> 256 par moyenne 2x2
    img256 = bytearray(256 * 256 * 4)
    for y in range(256):
        for x in range(256):
            r = g = b = a = 0
            for dy in range(2):
                for dx in range(2):
                    i = ((y * 2 + dy) * 512 + (x * 2 + dx)) * 4
                    r += img512[i]
                    g += img512[i + 1]
                    b += img512[i + 2]
                    a += img512[i + 3]
            j = (y * 256 + x) * 4
            img256[j] = r // 4
            img256[j + 1] = g // 4
            img256[j + 2] = b // 4
            img256[j + 3] = a // 4

    png512 = png_bytes(512, 512, img512)
    png256 = png_bytes(256, 256, img256)
    for rel in ('build/icon.png', 'electron/icon.png'):
        p = os.path.join(root, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'wb') as f:
            f.write(png512)
        print('wrote', rel, len(png512), 'bytes')
    ico = os.path.join(root, 'build', 'icon.ico')
    with open(ico, 'wb') as f:
        f.write(ico_bytes(png256))
    print('wrote build/icon.ico', os.path.getsize(ico), 'bytes')


if __name__ == '__main__':
    main()
