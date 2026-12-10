#!/usr/bin/env python3
"""Original 2-frame stick-figure GIFs for bag kickboxing. No third-party art.

    python3 icons/generate-kickboxing-gifs.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'images' / 'gifs'
W, H = 240, 150
BG = (18, 20, 26)
GOLD = (232, 192, 64)
BAG = (0, 190, 206)
FLOOR = (58, 62, 72)

# Points are head, shoulder, hip, lead hand, rear hand, lead foot, rear foot.
# The figure faces the bag on the right. Lead side is the forward (left) side.


def blank():
    im = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(im)
    d.line((16, 132, 224, 132), fill=FLOOR, width=2)
    d.line((186, 10, 186, 28), fill=BAG, width=2)
    d.rounded_rectangle((170, 28, 204, 118), radius=10, outline=BAG, width=3)
    return im, d


def person(d, head, shoulder, hip, lead_hand, rear_hand, lead_foot, rear_foot):
    d.line((shoulder, hip), fill=GOLD, width=5)
    d.line((hip, lead_foot), fill=GOLD, width=5)
    d.line((hip, rear_foot), fill=GOLD, width=5)
    d.line((shoulder, lead_hand), fill=GOLD, width=5)
    d.line((shoulder, rear_hand), fill=GOLD, width=5)
    d.line((head[0], head[1] + 7, shoulder[0], shoulder[1]), fill=GOLD, width=4)
    r = 8
    d.ellipse((head[0] - r, head[1] - r, head[0] + r, head[1] + r), fill=GOLD)


def save(name, poses):
    frames = []
    for pose in poses:
        im, d = blank()
        person(d, *pose)
        frames.append(im)
    path = OUT / name
    frames[0].save(
        path,
        save_all=True,
        append_images=frames[1:],
        duration=420,
        loop=0,
        optimize=True,
    )
    print(f'{name} {path.stat().st_size}')


# Shared stance pieces
H0, S0, P0 = (108, 36), (110, 54), (104, 92)
GUARD_L, GUARD_R = (132, 58), (86, 66)
FEET = ((118, 132), (78, 132))

STANCE = (H0, S0, P0, GUARD_L, GUARD_R, *FEET)

MOVES = {
    'kb-jab.gif': [
        STANCE,
        (H0, S0, P0, (166, 56), GUARD_R, *FEET),
    ],
    'kb-cross.gif': [
        STANCE,
        ((116, 38), (118, 56), (112, 92), GUARD_L, (164, 58), (124, 132), (70, 132)),
    ],
    'kb-jab-cross.gif': [
        (H0, S0, P0, (166, 56), GUARD_R, *FEET),
        ((116, 38), (118, 56), (112, 92), GUARD_L, (164, 58), (124, 132), (70, 132)),
    ],
    'kb-hook.gif': [
        STANCE,
        ((112, 40), (116, 58), (108, 94), (160, 70), GUARD_R, (126, 132), (80, 132)),
    ],
    'kb-uppercut.gif': [
        ((108, 42), (108, 62), (104, 98), (120, 96), GUARD_R, *FEET),
        (H0, S0, (108, 88), (158, 48), GUARD_R, *FEET),
    ],
    'kb-front-kick.gif': [
        STANCE,
        ((104, 34), (106, 52), (100, 88), GUARD_L, GUARD_R, (168, 78), (82, 132)),
    ],
    'kb-roundhouse.gif': [
        STANCE,
        ((96, 40), (100, 58), (108, 90), GUARD_L, GUARD_R, (166, 70), (70, 128)),
    ],
    'kb-knee.gif': [
        STANCE,
        ((112, 34), (114, 52), (118, 86), (150, 50), (150, 70), (162, 96), (84, 132)),
    ],
    'kb-jab-cross-hook.gif': [
        (H0, S0, P0, (166, 56), GUARD_R, *FEET),
        ((112, 40), (116, 58), (108, 94), (160, 70), (150, 60), (126, 132), (80, 132)),
    ],
    'kb-bob-weave.gif': [
        ((100, 58), (102, 74), (96, 108), (124, 78), (78, 82), (112, 132), (74, 132)),
        ((122, 58), (120, 74), (112, 108), (140, 78), (96, 82), (130, 132), (90, 132)),
    ],
    'kb-flurry.gif': [
        (H0, S0, P0, (150, 52), (142, 66), *FEET),
        ((110, 34), (112, 52), (106, 90), (168, 48), (160, 64), (122, 132), (76, 132)),
    ],
    'kb-shadowbox.gif': [
        ((100, 36), (102, 54), (96, 92), (140, 50), (78, 66), (112, 132), (72, 132)),
        ((108, 36), (112, 54), (104, 92), (124, 62), (150, 52), (120, 132), (78, 132)),
    ],
    'kb-sprawl.gif': [
        STANCE,
        ((92, 78), (110, 86), (128, 78), (70, 108), (150, 108), (150, 132), (78, 132)),
    ],
}

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, poses in MOVES.items():
        save(name, poses)
