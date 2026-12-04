"""Generate optional responsive WebP tiers from existing ZoneLink maps (not game archives)."""
import argparse, hashlib, json, re
from pathlib import Path
from PIL import Image


def prepare(root: Path):
    atlas = root / 'apps/pda-web/public/maps/atlas'
    registry = json.loads((atlas / 'registry.json').read_text(encoding='utf-8-sig'))
    if registry.get('schema') != 2:
        raise ValueError('Expected atlas schema 2')
    output = atlas / 'lod'
    output.mkdir(exist_ok=True)
    result = {'schema': 1, 'maps': {}}
    total = 0
    for entry in [registry['global'], *registry['maps'].values()]:
        url = entry['image']
        if not re.fullmatch(r'/maps/atlas/[a-z0-9_]+\.webp', url):
            raise ValueError(f'Invalid map path: {url}')
        src = atlas / Path(url).name
        digest = hashlib.sha256(src.read_bytes()).hexdigest()[:16]
        variants = []
        with Image.open(src) as im:
            for edge in (1024, 2048, 4096):
                if max(im.size) <= edge:
                    continue
                dest = output / f'{src.stem}-{digest}-{edge}.webp'
                if not dest.is_file():
                    img = im.convert('RGBA')
                    img.thumbnail((edge, edge), Image.Resampling.LANCZOS)
                    temp = dest.with_suffix('.tmp')
                    img.save(temp, 'WEBP', quality=85, method=4)
                    temp.replace(dest)
                variants.append({'url': '/maps/atlas/lod/' + dest.name, 'edge': edge})
                total += dest.stat().st_size
        result['maps'][url] = variants
        print(f'[OK] {src.name}: {len(variants)} tiers')
    temp = output / 'registry.tmp'
    temp.write_text(json.dumps(result, indent=2), encoding='utf-8')
    temp.replace(output / 'registry.json')
    print(f'[OK] {len(result["maps"])} maps; {total / 1048576:.2f} MiB of optional tiers')
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    prepare(parser.parse_args().root)
