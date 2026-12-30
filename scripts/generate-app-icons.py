#!/usr/bin/env python3
"""PWA 앱 아이콘(public/icons/*.png)을 만든다. Pillow가 필요하다: python3 scripts/generate-app-icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

S = 1024
NAVY = "#2B2D42"
GOLD = "#FFD166"
CREAM = "#FFF8E7"


def render(shape: str, content_scale: float) -> Image.Image:
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if shape == "rounded":
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=NAVY)
    else:
        d.rectangle([0, 0, S, S], fill=NAVY)

    def pt(x: float, y: float) -> tuple[float, float]:
        return ((32 + (x - 32) * content_scale) * S / 64, (32 + (y - 32) * content_scale) * S / 64)

    def scale(v: float) -> float:
        return v * content_scale * S / 64

    def round_line(x1, y1, x2, y2, color, width):
        p1, p2 = pt(x1, y1), pt(x2, y2)
        w = max(2, round(scale(width)))
        d.line([p1, p2], fill=color, width=w)
        r = w / 2
        for (x, y) in (p1, p2):
            d.ellipse([x - r, y - r, x + r, y + r], fill=color)

    # 간판 판
    x0, y0 = pt(10, 13)
    x1, y1 = pt(54, 38)
    d.rounded_rectangle([x0, y0, x1, y1], radius=round(scale(6)), fill=GOLD)
    # 간판 글자 줄
    round_line(19, 21, 34, 21, NAVY, 4)
    round_line(19, 29, 41, 29, NAVY, 4)
    # 고리
    round_line(20, 38, 20, 45, GOLD, 4)
    round_line(44, 38, 44, 45, GOLD, 4)
    # 바닥 선
    round_line(16, 53, 48, 53, CREAM, 4)
    return img


def save(img: Image.Image, name: str, size: int) -> None:
    resized = img.resize((size, size), Image.LANCZOS)
    resized.save(OUT / name, format="PNG", optimize=True)
    print(f"  {name}: {size}x{size}")


def main() -> None:
    rounded = render("rounded", 1.0)
    square = render("square", 1.0)
    maskable = render("square", 0.8)
    print("앱 아이콘 생성:")
    save(rounded, "icon-192.png", 192)
    save(rounded, "icon-512.png", 512)
    save(maskable, "icon-maskable-512.png", 512)
    save(square, "apple-touch-icon.png", 180)
    save(rounded, "favicon-32.png", 32)


if __name__ == "__main__":
    main()
