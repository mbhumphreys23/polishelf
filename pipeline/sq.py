"""Make a photo square without cutting anything off: pad the short side with the colour along its edges."""
from PIL import Image, ImageStat
def padsq(im):
    w, h = im.size
    if w == h: return im
    s = max(w, h)
    if h > w: strips = [im.crop((0, 0, max(1, w // 40), h)), im.crop((w - max(1, w // 40), 0, w, h))]
    else: strips = [im.crop((0, 0, w, max(1, h // 40))), im.crop((0, h - max(1, h // 40), w, h))]
    m = [ImageStat.Stat(x).median for x in strips]
    col = tuple(int((a + b) / 2) for a, b in zip(m[0][:3], m[1][:3]))
    out = Image.new('RGB', (s, s), col)
    out.paste(im.convert('RGB'), ((s - w) // 2, (s - h) // 2))
    return out
