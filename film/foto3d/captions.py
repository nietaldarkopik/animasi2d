"""Karaoke captions burned onto rendered frames.
usage: python3 captions.py <frames_dir> <out_dir> [--test f1,f2,...]
Style: one dark rounded box per line, spoken words white, current word on a highlight pill, upcoming words dimmed.
Word times = script words aligned to faster-whisper word timestamps (work/whisper_words.json); chunks = work/phrases.json."""
import json, re, sys, os, difflib
from PIL import Image, ImageDraw, ImageFont

FPS = 30
W, H = 1080, 1920
FONT = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 64)
BOX = (34, 28, 24, 225)          # warm dark brown box
HI = (233, 162, 59, 255)         # amber highlight pill
HI_TXT = (32, 24, 16, 255)
SAID = (255, 255, 255, 255)
TODO = (181, 170, 156, 255)      # warm grey for upcoming words
Y_CENTER = 1530                  # lower-middle, clear of the YouTube Shorts UI at the bottom
MAX_W = 900
Y_TOP, Y_TOP_FROM = 400, 2271 / 30   # final close-up: caption goes up, off the smiling face
PADX, PADY, GAP, LINE_GAP, RAD = 26, 12, 24, 18, 22

norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())

def word_times():
    script = open("script.txt", encoding="utf8").read().split()
    wh = json.load(open("work/whisper_words.json", encoding="utf8"))
    a, b = [norm(w) for w in script], [norm(w[0]) for w in wh]
    t = [None] * len(script)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size): t[blk.a + k] = (wh[blk.b + k][1], wh[blk.b + k][2])
    # interpolate unmatched words between neighbours
    for i in range(len(t)):
        if t[i] is None:
            j = i
            while j < len(t) and t[j] is None: j += 1
            s0 = t[i - 1][1] if i else 0.0
            s1 = t[j][0] if j < len(t) else s0 + 0.4 * (j - i)
            n = j - i
            for k in range(n): t[i + k] = (s0 + (s1 - s0) * k / n, s0 + (s1 - s0) * (k + 1) / n)
    return script, t

def chunks(script, t):
    ph = json.load(open("work/phrases.json", encoding="utf8"))["phrases"]
    out, i = [], 0
    for p in ph:
        n = len(p["text"].split())
        out.append(list(range(i, i + n))); i += n
    assert i == len(script), (i, len(script))
    # merge very short chunks (1 word) into the next one so captions don't flicker
    merged = []
    for c in out:
        if merged and len(merged[-1]) < 2 and len(merged[-1]) + len(c) <= 7 and not script[merged[-1][-1]].endswith(('.', '?', '!')): merged[-1] += c
        else: merged.append(c)
    return merged

def layout(words):
    lines, cur, cw = [], [], 0
    for w in words:
        ww = FONT.getlength(w)
        need = ww if not cur else cw + GAP + ww
        if cur and need > MAX_W - 2 * PADX: lines.append(cur); cur, cw = [w], ww
        else: cur.append(w); cw = need
    if cur: lines.append(cur)
    if len(lines) == 2:   # balance two lines (no one-word orphan)
        ws = lines[0] + lines[1]; lw = lambda L: sum(FONT.getlength(w) for w in L) + GAP * (len(L) - 1)
        best = min(range(1, len(ws)), key=lambda k: max(lw(ws[:k]), lw(ws[k:])))
        lines = [ws[:best], ws[best:]]
    return lines

def draw(img, script, t, chunk, sec):
    words = [script[i] for i in chunk]
    lines = layout(words)
    asc, desc = FONT.getmetrics(); lh = asc + desc
    total_h = len(lines) * (lh + 2 * PADY) + (len(lines) - 1) * LINE_GAP
    y = (Y_TOP if sec >= Y_TOP_FROM else Y_CENTER) - total_h // 2
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    k = 0
    for ln in lines:
        widths = [FONT.getlength(w) for w in ln]
        lw = sum(widths) + GAP * (len(ln) - 1)
        x0 = (W - lw) / 2
        d.rounded_rectangle([x0 - PADX, y, x0 + lw + PADX, y + lh + 2 * PADY], RAD, fill=BOX)
        x = x0
        for w, ww in zip(ln, widths):
            idx = chunk[k]; s, e = t[idx]
            nxt = t[chunk[k + 1]][0] if k + 1 < len(chunk) else e + 0.25
            if s <= sec < max(e, nxt):
                d.rounded_rectangle([x - 10, y + 6, x + ww + 10, y + lh + 2 * PADY - 6], 14, fill=HI); col = HI_TXT
            elif sec >= e: col = SAID
            else: col = TODO
            d.text((x, y + PADY - 4), w, font=FONT, fill=col)
            x += ww + GAP; k += 1
        y += lh + 2 * PADY + LINE_GAP
    return Image.alpha_composite(img.convert("RGBA"), ov).convert("RGB")

def main():
    src, dst = sys.argv[1], sys.argv[2]
    test = None
    if "--test" in sys.argv: test = [int(x) for x in sys.argv[sys.argv.index("--test") + 1].split(",")]
    os.makedirs(dst, exist_ok=True)
    script, t = word_times(); C = chunks(script, t)
    spans = []
    for j, c in enumerate(C):
        a = t[c[0]][0] - 0.12
        b = t[C[j + 1][0]][0] - 0.12 if j + 1 < len(C) else t[c[-1]][1] + 1.0
        if j + 1 < len(C) and b - t[c[-1]][1] > 0.9: b = t[c[-1]][1] + 0.6   # long pause: clear the caption
        spans.append((a, b, c))
    frames = sorted(f for f in os.listdir(src) if f.endswith(".jpg"))
    for fn in frames:
        f = int(fn[1:5])
        if test and f not in test: continue
        sec = f / FPS
        img = Image.open(os.path.join(src, fn))
        cur = next((c for a, b, c in spans if a <= sec < b), None)
        if cur: img = draw(img, script, t, cur, sec)
        img.save(os.path.join(dst, fn), quality=95)
    print("done", len(test) if test else len(frames))

if __name__ == "__main__":
    main()
