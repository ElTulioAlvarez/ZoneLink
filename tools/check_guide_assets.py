"""Audit the local registry and the bridge's live guide; no changes to files or game."""
import argparse, json, re, urllib.request, urllib.error
from pathlib import Path
HASH=re.compile(r'[a-f0-9]{32}\.webp\Z')
BURNER='encyclopedia_anomalies_burner_image'
def read_registry(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))['icons']
def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--root',type=Path,default=Path.cwd());ap.add_argument('--live',action='store_true');a=ap.parse_args()
    base=a.root/'apps/pda-web'; pub=base/'public/maps/portraits';dist=base/'dist/maps/portraits'
    local={}
    for label,folder in [('PUBLIC',pub),('DIST',dist)]:
        try:
            icons=read_registry(folder/'registry.json'); guide={k:v for k,v in icons.items() if k.startswith('encyclopedia_')};missing=[k for k,v in guide.items() if not HASH.fullmatch(v['image']) or not (folder/v['image']).is_file()]; print(f'[{label}] total={len(icons)} guide={len(guide)} missing_files={len(missing)} burner={guide.get(BURNER)}')
            if label=='PUBLIC':local=icons
        except (OSError,ValueError,KeyError,TypeError) as e:print(f'[{label}] {e}')
    if not a.live:return
    url='http://127.0.0.1:7410'
    def get(path):
        with urllib.request.urlopen(url+path,timeout=5) as r:return r.read()
    try:
        served=json.loads(get('/maps/portraits/registry.json'))['icons'];print(f'[HTTP] total={len(served)} guide={sum(k.startswith("encyclopedia_") for k in served)} matches_public={served==local}')
        data=json.loads(get('/api/modules/guide'))['data']['entries'];print(f'[GUIDE] unlocked={len(data)}')
        absent=[e['icon'] for e in data if e.get('icon') and e['icon'] not in served];print(f'[GUIDE] registered={sum(e.get("icon") in served for e in data)} unregistered={len(absent)} (some entries may have no native image)')
        if absent:print('[UNREGISTERED]',', '.join(absent[:25]))
        b=next((e for e in data if e.get('id')=='encyclopedia_anomalies_burner'),None);print('[BURNER] emitted_icon=',b.get('icon') if b else None)
        entry=served.get(BURNER)
        if entry and HASH.fullmatch(entry['image']):
            image=get('/maps/portraits/'+entry['image']);print(f'[BURNER HTTP] bytes={len(image)} webp={image[:4]==b"RIFF" and image[8:12]==b"WEBP"}')
    except (OSError,ValueError,KeyError,TypeError) as e:print('[HTTP ERROR]',e)
if __name__=='__main__':main()
