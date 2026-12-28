#!/usr/bin/env python3
"""Build js/art.js from the shared kit in the hvac-bench-art repo.

    python3 tools/import_kit_art.py ../hvac-bench-art/kit

The kit's trainer drawings are already in the bench's own coordinates, so they
drop straight into sysArt(). This script keeps only the trainer body: it takes
off the title (the game prints the trainer's name itself), the access ports
(drawn live by the game: caps come on and off), and anything another game drew
on top (Recovery's core tools, parked shafts and labels). Text colors that
should follow the page theme go back to the game's CSS variables.
Standard library only. Rerun it whenever the kit changes.
"""
import hashlib, json, re, sys, pathlib

KIT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '../hvac-bench-art/kit')
OUT = pathlib.Path(__file__).resolve().parent.parent / 'js' / 'art.js'
KIT_PANEL = 'light-dark(#eceeef,#262c30)'
PANEL = 'var(--panel)'   # the same pair, in css/game.css: light-dark() needs iOS 17.5


def children(svg):
    """Top-level elements of an SVG file, in order."""
    body = svg[svg.index('>') + 1:svg.rindex('</svg>')]
    out, depth, start = [], 0, None
    for m in re.finditer(r'<(/?)([a-zA-Z]+)\b[^>]*?(/?)>', body):
        closing, selfclose = m.group(1), m.group(3)
        if not closing:
            if depth == 0:
                start = m.start()
            if not selfclose:
                depth += 1
            elif depth == 0:
                out.append(body[start:m.end()])
        else:
            depth -= 1
            if depth == 0:
                out.append(body[start:m.end()])
    return out


def is_title(e):
    return e.startswith('<text') and ('>Refrigeration trainer<' in e or '>R-404A<' in e)


def is_port(e, ys):
    """The access port fitting and its cap, at x 258-290 on a port's line."""
    m = re.match(r'<(rect|path|line)\b', e)
    if not m:
        return False
    xs = [float(v) for v in re.findall(r'\bx1?="([\d.]+)"', e)] or [float(v) for v in re.findall(r'd="M([\d.]+)', e)]
    yv = [float(v) for v in re.findall(r'\by1?="([\d.]+)"', e)] or [float(v) for v in re.findall(r'd="M[\d.]+ ([\d.]+)', e)]
    return bool(xs and yv and 258 <= xs[0] <= 290 and any(abs(yv[0] - y) <= 12 for y in ys))


def tidy(e):
    e = re.sub(r'></(rect|path|line|circle|polyline|ellipse|polygon|stop)>', '/>', e)
    # labels on the panel follow the theme, like the rest of the bench
    e = e.replace(KIT_PANEL, PANEL)
    e = e.replace('stroke="#eceeef"', f'stroke="{PANEL}"').replace('fill="#eceeef"', f'fill="{PANEL}"')
    if e.startswith('<text') and 'fill="#1C2023"' in e:
        e = e.replace('fill="#1C2023"', 'fill="var(--ink)"')
    return e


PAGE_GRADIENTS = {'dome', 'anod', 'alum', 'brass', 'led'}
GRADIENTS = {}   # gradients the kept art uses, by id


def note_gradients(svg, art):
    """Remember the gradients that art points to, unless it carries its own copy or the page (index.html) has them."""
    for gid in re.findall(r'url\(#(\w+)\)', art):
        if gid in PAGE_GRADIENTS or f'id="{gid}"' in art:
            continue
        g = re.search(rf'<(linearGradient|radialGradient) id="{gid}".*?</\1>', svg, re.S)
        GRADIENTS[gid] = tidy(g.group(0))


def part(name):
    """A small kit part (port, cap) without its defs, to be placed live by js/drawing.js."""
    svg = (KIT / name).read_text()
    art = ''.join(tidy(e) for e in children(svg) if not e.startswith('<defs'))
    note_gradients(svg, art)
    return art


def trainer(name, ports, stop_after=None):
    svg = (KIT / name).read_text()
    els, keep = children(svg), []
    for e in els:
        if e.startswith('<defs'):          # dome, anod, alum, brass, led: the page already has these
            continue
        if is_title(e) or is_port(e, ports):
            continue
        keep.append(tidy(e))
        if stop_after and stop_after in e:   # everything after this was drawn by another game
            break
    art = ''.join(keep)
    note_gradients(svg, art)
    return art


def main():
    manifest = json.loads((KIT / 'manifest.json').read_text())
    src = {f['file']: f['from'] for f in manifest['files']}
    art = {
        # Setup A: Recovery's trainer (liquid line above the wood panel, its port on the drop below; suction port high)
        'A': trainer('system-trainer.svg', [320, 412], stop_after='>Evaporator<'),
        # Setup B: Evacuation's rack, redrawn for the kit (red liquid line, finned condenser, unit cooler, new drier)
        'B': trainer('system-trainer__discharge-port.svg', [230, 320]),
    }
    port, cap = part('schrader-port.svg'), part('service-port-cap.svg')
    defs = '<defs>' + ''.join(GRADIENTS.values()) + '</defs>'
    head = ('/* ================= shared kit art =================\n'
            ' * Built by tools/import_kit_art.py from the hvac-bench-art kit. Do not edit by hand:\n'
            ' * change the kit, then rerun the script.\n'
            f" *   A: kit/system-trainer.svg (from {src.get('system-trainer.svg')})\n"
            f" *   B: kit/system-trainer__discharge-port.svg (from {src.get('system-trainer__discharge-port.svg')})\n"
            ' *   port and cap: kit/schrader-port.svg and kit/service-port-cap.svg, placed by js/drawing.js\n'
            ' * Setup C needs no file: the kit\'s setup C trainer is the game\'s own drawing. */\n')
    text = (head + 'const KIT_TRAINER=' + json.dumps(art, ensure_ascii=False) + ';\n'
                   + ''.join(f'const {k}={json.dumps(v, ensure_ascii=False)};\n' for k, v in (('KIT_DEFS', defs), ('KIT_PORT', port), ('KIT_CAP', cap))))
    # The seal lets tests/rules.test.js tell when this file was edited by hand.
    seal = hashlib.sha256(text.encode()).hexdigest()[:16]
    OUT.write_text(text.replace(' * change the kit, then rerun the script.\n', f' * change the kit, then rerun the script.\n * seal: {seal}\n', 1), newline='\n')
    print(f'wrote {OUT} ({OUT.stat().st_size:,} bytes)')


if __name__ == '__main__':
    main()
