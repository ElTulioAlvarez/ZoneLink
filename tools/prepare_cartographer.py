"""Local-only pilot map preparation for ZoneLink. No game files modified."""
from __future__ import annotations
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import zipfile
from datetime import datetime

PILOT = ('l01_escape', 'l02_garbage', 'k00_marsh')


def sha(path: Path) -> str:
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def sections(path: Path) -> dict:
    result = {}; section = None
    for line in path.read_bytes().decode('utf-8-sig', errors='replace').splitlines():
        line = line.split(';', 1)[0].strip()
        if not line: continue
        m = re.fullmatch(r'\[([^]]+)\]', line)
        if m:
            section = result.setdefault(m[1].strip().lower(), {})
        elif section is not None and '=' in line:
            k, v = line.split('=', 1); section[k.strip().lower()] = v.strip()
    return result


def rect(raw: str) -> list[float]:
    values = [float(x.strip().rstrip('fF')) for x in raw.split(',')]
    if len(values) != 4 or not all(map(math.isfinite, values)) or not (values[0] < values[2] and values[1] < values[3]):
        raise ValueError(f'Invalid bound_rect: {raw}')
    return values


def profile_name(mo2: Path, explicit: str | None) -> str:
    if explicit: return explicit
    ini = mo2 / 'ModOrganizer.ini'
    if ini.is_file():
        m = re.search(r'^selected_profile\s*=\s*(.+)$', ini.read_text(encoding='utf-8-sig', errors='replace'), re.M)
        if m:
            s = m[1].strip().strip('"')
            if s.startswith('@ByteArray(') and s.endswith(')'): s = s[11:-1]
            if (mo2 / 'profiles' / s / 'modlist.txt').is_file(): return s
    raise SystemExit('Cannot determine active profile. Use --profile with the exact MO2 profile name.')


def roots(mo2: Path, game: Path, profile: str):
    p = mo2 / 'profiles' / profile / 'modlist.txt'
    names = [l[1:].strip() for l in p.read_text(encoding='utf-8-sig').splitlines() if l.startswith('+') and not l.endswith('_separator')]
    # MO2 generated modlist.txt is ordered highest priority first.
    return [('MO2 overwrite', mo2 / 'overwrite' / 'gamedata')] + [(n, mo2 / 'mods' / n / 'gamedata') for n in names] + [('base loose', game / 'gamedata')]


def candidates(layers, relative: Path):
    return [(name, root / relative) for name, root in layers if (root / relative).is_file()]


def record(c):
    return {'origin': c[0], 'path': str(c[1]), 'sha256': sha(c[1])}


def unpack(game: Path, archive: Path, temp: Path):
    out = temp / archive.stem
    out.mkdir(exist_ok=True)
    exe = game / 'tools' / 'converter.exe'
    if not archive.is_file(): raise FileNotFoundError(archive)
    if not exe.is_file(): raise FileNotFoundError(exe)
    print(f'[ UNPACK ] {archive.name}', flush=True)
    p = subprocess.run([str(exe), '-unpack', '-xdb', str(archive), '-dir', str(out)], cwd=exe.parent, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if p.returncode: raise RuntimeError(f'{archive.name}: converter exit {p.returncode}: {p.stdout[-2000:].decode(errors="replace")}')
    return out


def level_file(folder: Path, level: str):
    matches = [p for p in folder.rglob('level.ltx') if p.parent.name.lower() == level.lower()]
    if len(matches) == 1: return matches[0]
    if len(matches) > 1: raise ValueError(f'Multiple level.ltx for {level}: {matches}')
    return None


def texture_path(raw: str) -> Path:
    s = raw.strip('"').replace('\\', '/')
    if s.lower().endswith('.dds'): s = s[:-4]
    if not re.fullmatch(r'[A-Za-z0-9_/-]+', s) or any(x in ('', '.', '..') for x in s.split('/')):
        raise ValueError(f'Unsupported texture path: {raw}')
    return Path('textures') / (s + '.dds')


def convert(path: Path, output: Path):
    from PIL import Image
    with Image.open(path) as im:
        im.load(); size = im.size
        im.convert('RGBA').save(output, format='WEBP', lossless=True, method=4)
    return size


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--root', type=Path, default=Path(r'E:\ZoneLink'))
    ap.add_argument('--game', type=Path, default=Path(r'E:\GAMMA\Anomaly'))
    ap.add_argument('--mo2', type=Path, default=Path(r'E:\GAMMA\GAMMA RC3'))
    ap.add_argument('--profile')
    ap.add_argument('--no-unpack', action='store_true', help='Only inspect loose files (no converter).')
    args = ap.parse_args()
    root, game, mo2 = [p.resolve() for p in (args.root, args.game, args.mo2)]
    if not (root / 'apps' / 'pda-web').is_dir(): raise SystemExit('ZoneLink workspace not found.')
    profile = profile_name(mo2, args.profile)
    layers = roots(mo2, game, profile)
    print(f'[ PROFILE ] {profile} ({len(layers)-2} enabled mods)')
    output = root / 'apps' / 'pda-web' / 'public' / 'maps'
    output.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    evidence = root / 'research' / 'cartography' / stamp
    evidence.mkdir(parents=True)
    report = {'schema': 1, 'profile': profile, 'method': 'MO2 loose priority + base archive fallback; runtime validation pending', 'maps': {}, 'errors': {}}
    registry = {'schema': 1, 'maps': {}}
    with tempfile.TemporaryDirectory(prefix='zl-cartography-') as d:
        temp = Path(d); common = None; common_attempted = False
        for level in PILOT:
            print(f'[ LEVEL ] {level}', flush=True)
            try:
                config_candidates = candidates(layers, Path('levels') / level / 'level.ltx')
                if config_candidates:
                    config = config_candidates[0]
                elif args.no_unpack:
                    raise FileNotFoundError('No loose level.ltx; archive extraction disabled')
                else:
                    if not common_attempted:
                        common_attempted = True
                        try: common = unpack(game, game / 'db' / 'levels' / 'levels.db0', temp)
                        except Exception as e: report['errors']['levels.db0'] = str(e)
                    f = level_file(common, level) if common else None
                    archive = game / 'db' / 'levels' / 'levels.db0'
                    if f is None:
                        archive = game / 'db' / 'levels' / f'level_{level}.db0'
                        folder = unpack(game, archive, temp)
                        f = level_file(folder, level)
                        if f is None:
                            matches = list(folder.rglob('level.ltx'))
                            if len(matches) == 1: f = matches[0]
                    if f is None: raise FileNotFoundError(f'level.ltx not found in {archive.name}')
                    config = (str(archive), f)
                shutil.copyfile(config[1], evidence / f'{level}.ltx')
                data = sections(config[1]).get('level_map', {})
                bound = rect(data['bound_rect'])
                texture = texture_path(data['texture'])
                options = candidates(layers, texture)
                if not options: raise FileNotFoundError(f'No loose DDS for {texture}; packed texture fallback not implemented')
                selected = options[0]
                target = output / f'{level}.webp'
                w, h = convert(selected[1], target)
                info = {'id': level, 'image': f'/maps/{level}.webp', 'width': w, 'height': h, 'bounds': bound, 'calibration': 'candidate'}
                registry['maps'][level] = info
                report['maps'][level] = {**info, 'config': record(config), 'config_candidates': [record(c) for c in config_candidates], 'texture': record(selected), 'texture_candidates': [record(c) for c in options], 'webp_sha256': sha(target)}
                print(f'[ OK ] {level}: {w}x{h} | {bound} | {selected[0]}', flush=True)
            except Exception as e:
                report['errors'][level] = str(e)
                print(f'[ ERROR ] {level}: {e}', flush=True)
        try:
            options = candidates(layers, Path('textures/ui/ui_global_map.dds'))
            if not options: raise FileNotFoundError('No loose global map DDS')
            w, h = convert(options[0][1], output / 'global.webp')
            report['global_texture'] = {'width': w, 'height': h, 'texture': record(options[0]), 'texture_candidates': [record(c) for c in options], 'note': 'Texture only; global layout not calibrated.'}
        except Exception as e: report['errors']['global_texture'] = str(e)
    (output / 'registry.json').write_text(json.dumps(registry, indent=2, allow_nan=False), encoding='utf-8')
    (evidence / 'report.json').write_text(json.dumps(report, indent=2, allow_nan=False), encoding='utf-8')
    archive = evidence.parent / f'ZoneLink-Cartography-{stamp}.zip'
    with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in evidence.iterdir(): z.write(p, p.name)
    print(f'[ RESULT ] {len(registry["maps"])}/{len(PILOT)} pilot maps | evidence: {archive}')
    return 0 if len(registry['maps']) == len(PILOT) else 2

if __name__ == '__main__':
    raise SystemExit(main())
