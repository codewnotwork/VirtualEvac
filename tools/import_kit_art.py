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
import json, re, sys, pathlib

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
    e = e.replace('stroke="#eceeef"', f'stroke="{PANEL}"')
    if e.startswith('<text') and 'fill="#1C2023"' in e:
        e = e.replace('fill="#1C2023"', 'fill="var(--ink)"')
    return e


def inline_sight_glass(cx, cy, k=.36):
    """The kit's own sight glass (brass body, flare nut each side), sized to sit in a trainer's line at cx, cy.
    Its copper stubs are left off, because the trainer draws the line it sits in."""
    keep = [e for e in children((KIT / 'sight-glass.svg').read_text()) if not e.startswith('<defs') and 'url(#sgCu)' not in e]
    art = ''.join(tidy(e) for e in keep).replace('url(#sgBr)', 'url(#brass)').replace('url(#sgGl)', '#dff1f5')
    art = re.sub(r' stroke-width="[.\d]+"', '', art.replace('stroke="#fff" stroke-width="2"', 'stroke="#fff"'))
    return f'<g transform="translate({cx} {cy}) scale({k}) translate(-110 -45)" stroke-width="2.4">{art}</g>'


def swap_sight_glass(art):
    """Setup A's trainer came from Recovery with a plain round sight glass (three circles). Bryan's pick for the
    sight glass has a connection on each side, so put the kit's sight glass in its place."""
    ring = re.search(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="8" fill="#c9a85a"[^>]*/>', art)
    if not ring:
        return art      # the kit's trainer has been redrawn: nothing to swap
    cx, cy = ring.groups()
    dots = rf'(?:<circle cx="{re.escape(cx)}" cy="{re.escape(cy)}"[^>]*/>)+'
    return re.sub(dots, lambda m: inline_sight_glass(cx, cy), art, count=1)


def trainer(name, ports, stop_after=None):
    els, keep = children((KIT / name).read_text()), []
    for e in els:
        if e.startswith('<defs'):          # dome, anod, alum, brass, led: the page already has these
            continue
        if is_title(e) or is_port(e, ports):
            continue
        keep.append(tidy(e))
        if stop_after and stop_after in e:   # everything after this was drawn by another game
            break
    return ''.join(keep)


def main():
    manifest = json.loads((KIT / 'manifest.json').read_text())
    src = {f['file']: f['from'] for f in manifest['files']}
    art = {
        # Setup A: Recovery's trainer (liquid line port low on the red liquid line, suction port high)
        'A': swap_sight_glass(trainer('system-trainer.svg', [320, 412], stop_after='>Evaporator<')),
        # Setup B: Evacuation's rack, redrawn for the kit (red liquid line, finned condenser, unit cooler, new drier)
        'B': trainer('system-trainer__discharge-port.svg', [230, 320]),
    }
    head = ('/* ================= shared kit art =================\n'
            ' * Built by tools/import_kit_art.py from the hvac-bench-art kit. Do not edit by hand:\n'
            ' * change the kit, then rerun the script.\n'
            f" *   A: kit/system-trainer.svg (from {src.get('system-trainer.svg')}), with kit/sight-glass.svg in its liquid line\n"
            f" *   B: kit/system-trainer__discharge-port.svg (from {src.get('system-trainer__discharge-port.svg')})\n"
            ' * Setup C needs no file: the kit\'s setup C trainer is the game\'s own drawing. */\n')
    OUT.write_text(head + 'const KIT_TRAINER=' + json.dumps(art, ensure_ascii=False) + ';\n')
    print(f'wrote {OUT} ({OUT.stat().st_size:,} bytes)')


if __name__ == '__main__':
    main()
