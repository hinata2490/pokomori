"""白背景の画像から、キャラを1体ずつ透過PNGで切り出す"""
import sys
from collections import deque
from PIL import Image

def knock_out_white(im, tol=38):
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    def is_bg(p):
        r, g, b, a = p
        return r > 255 - tol and g > 255 - tol and b > 255 - tol
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        i = y * w + x
        if seen[i]:
            continue
        seen[i] = 1
        if not is_bg(px[x, y]):
            continue
        px[x, y] = (255, 255, 255, 0)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                q.append((nx, ny))
    # 縁のにじみ：背景に接する半端な白っぽい画素を半透明に
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a and min(r, g, b) > 200:
                if any(px[x + dx, y + dy][3] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    px[x, y] = (r, g, b, 90)
    return im

def components(im, min_area=2000):
    w, h = im.size
    a = im.split()[3].load()
    seen = bytearray(w * h)
    boxes = []
    for y0 in range(0, h, 2):
        for x0 in range(0, w, 2):
            if seen[y0 * w + x0] or a[x0, y0] < 10:
                continue
            q = deque([(x0, y0)]); seen[y0 * w + x0] = 1
            minx = maxx = x0; miny = maxy = y0; n = 0
            while q:
                x, y = q.popleft(); n += 1
                minx = min(minx, x); maxx = max(maxx, x); miny = min(miny, y); maxy = max(maxy, y)
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and a[nx, ny] >= 10:
                        seen[ny * w + nx] = 1; q.append((nx, ny))
            if n >= min_area:
                boxes.append((minx, miny, maxx, maxy))
    return boxes

def save_sprite(im, box, out, size=256, pad=6):
    x0, y0, x1, y1 = box
    crop = im.crop((max(0, x0 - pad), max(0, y0 - pad), x1 + pad + 1, y1 + pad + 1))
    cw, ch = crop.size
    s = max(cw, ch)
    canvas = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    canvas.paste(crop, ((s - cw) // 2, (s - ch) // 2))
    canvas.resize((size, size), Image.LANCZOS).save(out)

if __name__ == "__main__":
    src, prefix, expect = sys.argv[1], sys.argv[2], int(sys.argv[3])
    im = knock_out_white(Image.open(src))
    boxes = components(im)
    boxes.sort(key=lambda b: (round(((b[1] + b[3]) / 2) / (im.size[1] / 3)), b[0]))
    print(len(boxes), "parts")
    boxes = sorted(boxes, key=lambda b: -(b[2] - b[0]) * (b[3] - b[1]))[:expect]
    boxes.sort(key=lambda b: (0 if (b[1] + b[3]) / 2 < im.size[1] / 2 else 1, b[0]) if expect > 1 else 0)
    for i, b in enumerate(boxes):
        save_sprite(im, b, f"{prefix}{i + 1}.png")
        print(f"{prefix}{i + 1}.png", b)
