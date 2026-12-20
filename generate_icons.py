

import struct
import zlib
from pathlib import Path

FONT_5X7 = {
    "0": [
        "01110",
        "10001",
        "10011",
        "10101",
        "11001",
        "10001",
        "01110",
    ],
    "5": [
        "11111",
        "10000",
        "11110",
        "00001",
        "00001",
        "10001",
        "01110",
    ],
}


def draw_text_centered(
    pixels: list[list[tuple[int, int, int, int]]],
    size: int,
    text: str,
    cx: float,
    cy: float,
    target_height: float,
    color: tuple[int, int, int, int],
) -> None:
    rows = 7
    cols = 5
    gap = 1
    total_cols = len(text) * cols + (len(text) - 1) * gap
    scale = max(1, round(target_height / rows))
    draw_w = total_cols * scale
    draw_h = rows * scale

    start_x = cx - draw_w / 2.0
    start_y = cy - draw_h / 2.0

    for idx, ch in enumerate(text):
        glyph = FONT_5X7.get(ch)
        if not glyph:
            continue
        glyph_x = start_x + idx * (cols + gap) * scale
        for r in range(rows):
            for c in range(cols):
                if glyph[r][c] == "1":
                    x0 = max(0, int(glyph_x + c * scale))
                    y0 = max(0, int(start_y + r * scale))
                    x1 = min(size, int(glyph_x + (c + 1) * scale))
                    y1 = min(size, int(start_y + (r + 1) * scale))
                    for py in range(y0, y1):
                        for px in range(x0, x1):
                            pixels[py][px] = color


def render_rgba(size: int) -> list[list[tuple[int, int, int, int]]]:
    bg = (15, 23, 42, 255)
    main_ball = (59, 130, 246, 255)   # albastru -> 50
    euro_ball = (234, 179, 8, 255)     # galben   -> 5
    border = (148, 163, 184, 255)
    text_dark = (15, 23, 42, 255)
    text_light = (248, 250, 252, 255)

    cx1, cy1 = size * 0.44, size * 0.46
    r1 = size * 0.30

    cx2, cy2 = size * 0.68, size * 0.68
    r2 = size * 0.19

    pixels = [[bg for _ in range(size)] for _ in range(size)]
    edge1 = max(2.0, size * 0.015)
    edge2 = max(2.0, size * 0.015)

    for y in range(size):
        py = y + 0.5
        for x in range(size):
            px = x + 0.5
            color = bg

            d1 = ((px - cx1) ** 2 + (py - cy1) ** 2) ** 0.5
            if d1 <= r1:
                color = main_ball if d1 <= r1 - edge1 else border

            d2 = ((px - cx2) ** 2 + (py - cy2) ** 2) ** 0.5
            if d2 <= r2:
                color = euro_ball if d2 <= r2 - edge2 else bg

            pixels[y][x] = color

    draw_text_centered(pixels, size, "50", cx1, cy1, r1 * 0.90, text_light)
    draw_text_centered(pixels, size, "5", cx2, cy2, r2 * 1.05, text_dark)
    return pixels


def encode_png(pixels: list[list[tuple[int, int, int, int]]]) -> bytes:
    size = len(pixels)
    raw_rows = bytearray()
    for y in range(size):
        raw_rows.append(0)
        for x in range(size):
            raw_rows.extend(pixels[y][x])

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", crc)

    ihdr = struct.pack("!IIBBBBB", size, size, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), level=9)

    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", idat)
        + chunk(b"IEND", b"")
    )


def make_png(size: int, path: Path) -> bytes:
    path.parent.mkdir(parents=True, exist_ok=True)
    png_bytes = encode_png(render_rgba(size))
    path.write_bytes(png_bytes)
    print(f"Created {path} ({size}x{size})")
    return png_bytes


def make_ico(sizes: list[int], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    images = [encode_png(render_rgba(s)) for s in sizes]
    header = struct.pack("<HHH", 0, 1, len(images))
    offset = 6 + 16 * len(images)

    entries = bytearray()
    for s, data in zip(sizes, images):
        w = 0 if s >= 256 else s
        h = 0 if s >= 256 else s
        entries.extend(struct.pack("<BBBBHHII", w, h, 0, 0, 1, 32, len(data), offset))
        offset += len(data)

    ico_bytes = header + bytes(entries) + b"".join(images)
    path.write_bytes(ico_bytes)
    print(f"Created {path} ({', '.join(f'{s}x{s}' for s in sizes)})")


def main() -> None:
    public_dir = Path("public")
    png_192 = make_png(192, public_dir / "pwa-192x192.png")
    png_512 = make_png(512, public_dir / "pwa-512x512.png")

    (public_dir / "pwa-maskable-512x512.png").write_bytes(png_512)
    (public_dir / "apple-touch-icon.png").write_bytes(png_192)
    make_ico([16, 32, 48], public_dir / "favicon.ico")


if __name__ == "__main__":
    main()
