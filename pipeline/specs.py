"""Read a shade's specs from its shop description: finishes, color families and coverage.

Shops describe a shade in one key sentence ("Castle in the Sky is a deep sea teal blue nail polish
with red-bronze-gold-green multichrome magnetic pigment"). The words before "with" are the base
color; the whole sentence names the finish. Story text, care notes and collection blurbs are skipped
so that shimmer colors, top coat tips and sister shades don't leak into the specs."""
import re

# finish keys match the app's FIN list; order is the order they show in
FINW = [('holo', r'holo'), ('magnetic', r'magnet|cat ?eye'), ('matte', r'\bmatte'), ('topper', r'topper|clear base|transparent base|over (?:any|your favou?rite|other)'),
        ('jelly', r'jell|\bsheer\b'), ('crelly', r'crelly'), ('creme', r'cr[eè]me|\bcream (?:finish|nail|stamping|polish)|classic cream|studio colou?r'), ('shimmer', r'shimmer|sparkl'),
        ('glitter', r'glitter|speckle'), ('flake', r'flak'), ('multichrome', r'multichrome|duochrome|dupchrome|chrome shift|colou?r.shift|iridescent'),
        ('metallic', r'metallic|\bfoil|chrome\b(?! shift)'), ('reflective', r'reflective'), ('thermal', r'thermal|solar|uv.reactive|photochrom|colou?r.chang|temperature|when (?:it\'s )?(?:cold|warm)'),
        ('glow', r'glow.in.the.dark')]

# color words -> app color families (FAM in js/core.js)
COLW = [
    ('red', r'red|crimson|scarlet|cherry|burgundy|wine|oxblood|ruby|garnet|cranberry|brick|blood|merlot|maroon'),
    ('pink', r'pink|fuchsia|magenta|rose|blush|bubblegum|raspberry|berry|flamingo|mauve|watermelon|rosy'),
    ('orange', r'orange|coral|peach|apricot|tangerine|rust|copper|terracotta|creamsicle|pumpkin|amber|cantaloupe|persimmon|marigold'),
    ('yellow', r'yellow|gold|golden|lemon|mustard|butter|chartreuse|canary|sunflower|banana'),
    ('green', r'green|lime|olive|emerald|jade|mint|sage|forest|kelly|chartreuse|khaki|pistachio|moss|seafoam|neon green'),
    ('teal', r'teal|turquoise|aqua|cyan|aquamarine|seafoam'),
    ('blue', r'blue|navy|cobalt|sapphire|periwinkle|cerulean|denim|indigo|cornflower|azure|ocean'),
    ('purple', r'purple|violet|lavender|lilac|plum|grape|amethyst|orchid|eggplant|ube|indigo|mauve|periwinkle|aubergine|wisteria|magenta'),
    ('neutral', r'brown|beige|nude|tan|taupe|chocolate|mocha|caramel|coffee|bronze|espresso|latte|camel|cocoa|champagne|toffee|cinnamon|sand|mushroom|greige'),
    ('dark', r'black|gr[ae]y|charcoal|slate|gunmetal|onyx|silver|smoke|smoky|graphite|pewter|greige'),
    ('light', r'white|clear|ivory|milky|snow|pearl|colou?rless|transparent|vanilla|off-white'),
]
COLRX = [(f, re.compile(r'\b(?:' + rx + r')\b', re.I)) for f, rx in COLW]
TAGCOL = {'red': 'red', 'reds': 'red', 'pink': 'pink', 'pinks': 'pink', 'orange': 'orange', 'oranges': 'orange', 'coral': 'orange',
          'yellow': 'yellow', 'yellows': 'yellow', 'gold': 'yellow', 'green': 'green', 'greens': 'green', 'teal': 'teal', 'teals': 'teal',
          'turquoise': 'teal', 'aqua': 'teal', 'blue': 'blue', 'blues': 'blue', 'purple': 'purple', 'purples': 'purple', 'violet': 'purple',
          'brown': 'neutral', 'browns': 'neutral', 'neutral': 'neutral', 'neutrals': 'neutral', 'nude': 'neutral', 'nudes': 'neutral', 'bronze': 'neutral',
          'black': 'dark', 'blacks': 'dark', 'gray': 'dark', 'grey': 'dark', 'grays': 'dark', 'greys': 'dark', 'silver': 'dark',
          'white': 'light', 'whites': 'light', 'clear': 'light', 'indigo': 'blue', 'magenta': 'pink', 'cyan': 'teal', 'rose-gold': 'pink',
          'lavender': 'purple', 'lilac': 'purple', 'mint': 'green', 'burgundy': 'red', 'beige': 'neutral', 'tan': 'neutral', 'navy': 'blue'}

# sentences that are about something other than this shade
NOISE = re.compile(r'top coat|base coat|\bwand\b|look(?:s)? best|\bnote:|our .{0,30}polishes|check out|part of|\bset includes|collection,|'
                   r'sold separately|pair (?:it )?with|layer(?:ed)? (?:it )?over|ingredients|cruelty|5-free|vegan|ships? to|shipping|'
                   r'revitalizer|primer|stamp over|we love|monitor|batch|bottle design|\bcarton\b|\bcollection\b|\bbundle\b|sidelines', re.I)
# where the base color ends and the effect starts
EFFECT = re.compile(r'\b(?:with|filled|loaded|packed|featuring|full of|infused|containing|that|which|accented|enhanced|inundated|'
                    r'sprinkled|dotted|and (?:a|an|tons|lots)|plus)\b|[,;.!(]', re.I)
NOTCOL = re.compile(r'\b(?:rose gold|red carpet|gold standard|golden hour|black friday|blood moon|ink(?:y)? (?:wash|blot))\b', re.I)


def sentences(t):
    return [s.strip() for s in re.split(r'(?<=[.!?])\s+', t.replace('\u200b', '')) if s.strip()]


NOUN = r'(?:nail polish|polish|lacquer|shade|hue|base|cr[eè]me|jelly|crelly|glitter|shimmer|holo\w*|topper|flak\w*|metallic)'


def key_sentences(name, t):
    """The sentences that describe the shade itself: '<name> is a ...', else the one naming a color and a polish word."""
    ss = [s for s in sentences(t) if not NOISE.search(s)]
    nm = re.escape(re.sub(r'\s+', ' ', name.strip().lower()))
    hit = [s for s in ss if re.search(nm + r'\s*(?:\([^)]*\)\s*)?(?:is|are)\s+(?:a|an)\b', s, re.I)]
    if not hit:
        hit = [s for s in ss if re.search(r'\b(?:is|are) (?:a|an)\b.{0,80}\b(?:polish|lacquer|shade|hue|jelly|cr[eè]me|topper|base)\b', s, re.I)]
    if not hit:
        scored = [(bool(re.search(r'\b' + NOUN + r'\b', s, re.I)) + bool(colors(s)), -i, s) for i, s in enumerate(ss)]
        scored = [x for x in scored if x[0]]
        hit = [max(scored)[2]] if scored else []
    return hit[:2]


def base_phrase(s):
    """'X is a deep teal blue nail polish with red shimmer' -> 'deep teal blue nail polish'."""
    cands = []
    for rx in (r'\b(?:is|are)\s+(?:a|an)\s+(.*)', r'\b(?:this|the|a|an|our|your)\s+((?:[\w\'’-]+\s+){0,6}?' + NOUN + r'\b.*)'):
        m = re.search(rx, s, re.I)
        if m:
            b = m.group(1)
            e = EFFECT.search(b)
            cands.append(b[:e.start()] if e else b)
    if not cands:
        e = EFFECT.search(s)
        cands = [s[:e.start()] if e else s]
    b = next((c for c in cands if re.search(r'\b' + NOUN + r'\b', c, re.I)), cands[0])
    # glitter shades: "glitter in a tinted blush pink jelly base" -> the base is the color
    g = re.search(r'\bin (?:a|an)\s+([^,.;]*?\bbase)\b', s, re.I)
    if g and re.search(r'glitter|flak|holo|shimmer|topper', b, re.I):
        b = g.group(1)
    return b


def colors(t):
    t = t.lower().replace('-', ' ')
    rg = t.find('rose gold')
    t = NOTCOL.sub(lambda m: ' ' * len(m.group(0)), t)
    hits = []
    for f, rx in COLRX:
        m = rx.search(t)
        if m:
            hits.append((m.start(), f))
    # rose gold is a pink-gold metal
    if rg >= 0:
        hits += [(rg + 1, 'pink'), (rg, 'yellow')]
    out = []
    for _, f in sorted(hits, key=lambda h: -h[0]):  # last color word is the main hue ("blue-gray" is gray)
        if f not in out:
            out.append(f)
    return out


def coverage(t):
    t = t.replace('–', '-').replace('—', '-')
    m = re.search(r'(?:opaque|coverage|opacity)\D{0,25}?(\d|one|two|three)(?:\s*(?:-|to)\s*(\d|two|three|four))?\s*(?:thin\s+|full\s+)?coats?', t, re.I) \
        or re.search(r'\b(\d|one|two|three)(?:\s*(?:-|to)\s*(\d|two|three|four))?\s*(?:thin\s+|full\s+)?coats?\s+(?:for|to)\s+(?:full\s+|max(?:imum)?\.?\s+)?(?:opacity|coverage)', t, re.I)
    w = {'one': '1', 'two': '2', 'three': '3', 'four': '4'}
    if m:
        a, b = w.get(m.group(1).lower(), m.group(1)), m.group(2) and w.get(m.group(2).lower(), m.group(2))
        if b and b != a:
            return f'Opaque in {a}–{b} coats'
        return f'Opaque in {a} coat' + ('' if a == '1' else 's')
    if re.search(r'\ba one[- ]coat(?:er)?\b', t, re.I):
        return 'Opaque in 1 coat'
    return None


def spec(name, body, tags=(), extra='', attrs=None, title_spec=''):
    """Specs for one shade.
    body: description text; tags: shop tags (lowercase); extra: a shop's short spec line
    (ILNP short description, Maniology title suffix); attrs: ILNP attributes."""
    attrs = attrs or {}
    ks = key_sentences(name, body)
    key = ' '.join(ks)
    base = ' '.join(base_phrase(s) for s in ks)
    # finish: the key sentences, the short spec line, finish tags and attributes
    ftxt = ' '.join([key, extra, title_spec, ' '.join(x[7:] for x in tags if x.startswith('finish:')),
                     ' '.join(x for x in tags if x in ('solar', 'creme', 'shimmer', 'holographic', 'glitter', 'jelly', 'matte', 'magnetic', 'thermal', 'flakes', 'flakie', 'topper', 'iridescent', 'multichrome', 'metallic')),
                     ' '.join(attrs.get('Primary Effect', [])), ' '.join(o for o in attrs.get('Opacity', []) if o not in ('Opaque', 'Jelly / Crelly')),
                     'topper' if 'Clear' in attrs.get('Opacity', []) else '', ' '.join(x for x in attrs.get('Holographic Finish', []) if x != 'n/a')]).lower()
    ftxt = re.sub(r'\b(?:no|without|non)[- ](?:shimmer|glitter|holo\w*)', ' ', ftxt)
    fin = [k for k, rx in FINW if re.search(rx, ftxt)]
    if 'creme' in fin and len(fin) > 1 and not re.search(r'cr[eè]me', key + extra + title_spec, re.I):
        fin.remove('creme')  # "Studio Color" or a cream-finish tag next to a real effect
    if 'crelly' in fin and 'jelly' in fin and not re.search(r'\bjelly\b', ftxt.replace('jelly / crelly', '')):
        fin.remove('jelly')
    if 'Jelly / Crelly' in attrs.get('Opacity', []) and 'jelly' not in fin and 'crelly' not in fin:
        fin.insert(0, 'jelly')
        if 'creme' in fin:  # a sheer Studio Color cream is a crelly
            fin = ['crelly'] + [f for f in fin if f not in ('jelly', 'creme')]  # ILNP lumps the two together; the text says which when it matters
    if not fin and re.search(r'\bopaque\b|\bsolid\b', ftxt + ' ' + ' '.join(attrs.get('Opacity', [])).lower()):
        fin = ['creme']
    # color families: base color words, then the shop's own color tags/attributes
    fam = colors(extra) if extra else []  # ILNP's short line: "Blackened Eggplant Studio Color Nail Polish"
    if not fam and base:
        fam = colors(base)
    if not fam and key:  # "a multichrome lacquer that shifts between magenta pink and purple"
        fam = colors(key)
    if not fam and title_spec:
        fam = colors(title_spec)
    shop = []
    for c in attrs.get('Primary Color', []) + [x[6:] for x in tags if x.startswith('color:')] + [x for x in tags if x in TAGCOL]:
        f = TAGCOL.get(c.lower().replace('color:', ''))
        if f and f not in shop:
            shop.append(f)
    both = [f for f in fam if f in shop]
    if both:
        # the description and the shop's color tags agree: keep those, the shop's main color first
        fam = sorted(both, key=lambda f: (f not in shop[:1], both.index(f)))
    elif shop and (len(shop) <= 2 or not fam):
        fam = shop[:2]
    return fin[:4], fam[:3], coverage(' '.join([body, extra]))
