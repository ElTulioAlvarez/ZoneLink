"""Generate local portrait crops. No original game files are modified or distributed."""
from __future__ import annotations
import argparse, collections, hashlib, json, re, tempfile, os, sys
from pathlib import Path
from datetime import datetime
import xml.etree.ElementTree as ET
from PIL import Image
sys.dont_write_bytecode=True
from prepare_cartographer import roots, profile_name, unpack, sha
ID=re.compile(r'[A-Za-z0-9_.-]{1,128}\Z')

def valid_id(s): return isinstance(s,str) and ID.fullmatch(s) and s not in ('.','..')
def texpath(s):
    s=re.sub(r'(?i)\.dds$','',s.replace('\\','/'))
    if not re.fullmatch(r'[A-Za-z0-9_./-]+',s) or any(x in ('','.','..') for x in s.split('/')): return None
    return (s+'.dds').lower()
def parse_xml(path):
    # X-Ray XML commonly uses a single <w> root and legacy Windows encodings.
    raw=path.read_bytes()
    try: root=ET.fromstring(raw)
    except (ET.ParseError,LookupError,ValueError):
        try: text=raw.decode('utf-8-sig')
        except UnicodeDecodeError: text=raw.decode('cp1251')
        text=re.sub(r'^\s*<\?xml[^?]*\?>','',text)
        root=ET.fromstring('<root>'+text+'</root>')
    for f in root.iter('file'):
        tex=texpath(f.get('name',''))
        if not tex: continue
        for t in f.findall('texture'):
            key=t.get('id','')
            if not valid_id(key): continue
            try: x,y,w,h=(int(t.attrib[k]) for k in ('x','y','width','height'))
            except (ValueError,KeyError): continue
            if min(x,y)<0 or min(w,h)<=0: continue
            yield key,tex,(x,y,x+w,y+h)

def selected_xml(layers,packed):
    found={}
    for name,base in layers:
        d=base/'configs/ui/textures_descr'
        if d.is_dir():
            for f in sorted(d.glob('*.xml')): found.setdefault(f.name.lower(),(name,f))
    for folder in packed:
        for d in folder.rglob('textures_descr'):
            for f in sorted(d.glob('*.xml')): found.setdefault(f.name.lower(),('base configs DB',f))
    return found

def build(layers,config_folders,texture_folders,stage):
    definitions=collections.defaultdict(set); warnings=[]; missing={}; sources={}
    # Preserve all icon definitions for collision detection; crop only portrait/news atlases.
    xml_files=selected_xml(layers,config_folders)
    for name,(origin,f) in xml_files.items():
        try:
            for key,tex,rect in parse_xml(f): definitions[key].add((tex,rect))
        except Exception as e: warnings.append(f'{name}: {e}')
    def relevant(key,tex):
        return key in ('ui_hud_icon_sleep','ui_pda2_exit_point','ui_campfire_icon_lit','ui_campfire_icon_unlit','ui_pda2_squad_leader','ui_pda2_common_actor','ui_mmap_common_actor','ui_mapspot_skull_large','ui_AlphaLion_XCorpseMarker-large') or bool(re.search(r'portrait|portret|npc|icon_news|newsmanager|iconstotal',tex,re.I) or re.match(r'ui_(npc_|iconsNpc|inGame2_|icon_news|inGame3_)',key,re.I) or key.startswith('encyclopedia_'))
    selected={k:next(iter(v)) for k,v in definitions.items() if len(v)==1 and relevant(k,next(iter(v))[0])}
    bytex=collections.defaultdict(list)
    for k,(t,r) in selected.items():bytex[t].append((k,r))
    # Resolve loose textures with MO2 priority, then the UI archive.
    lookup={}
    for origin,base in layers:
        d=base/'textures/ui'
        if d.is_dir():
            for f in d.rglob('*.dds'):lookup.setdefault(f.relative_to(base/'textures').as_posix().lower(),(origin,f))
    for folder in texture_folders:
        for f in folder.rglob('*.dds'):
            parts=f.relative_to(folder).parts
            for i,p in enumerate(parts):
                if p.lower()=='ui':lookup.setdefault('/'.join(parts[i:]).lower(),('base textures UI DB',f));break
    icons={}
    for tex,items in sorted(bytex.items()):
        source=lookup.get(tex)
        if source is None:missing[tex]='DDS not found';continue
        try:
            with Image.open(source[1]) as image:
                image.load(); image=image.convert('RGBA'); W,H=image.size
                sources[tex]={'origin':source[0],'sha256':sha(source[1]),'width':W,'height':H}
                for key,rect in items:
                    x,y,x2,y2=rect
                    if x2>W or y2>H: warnings.append(f'{key}: rectangle exceeds {tex}');continue
                    name=hashlib.sha256((tex+str(rect)).encode()).hexdigest()[:32]+'.webp'
                    if not (stage/name).exists(): image.crop(rect).save(stage/name,'WEBP',lossless=True,method=4)
                    icons[key]={'image':name,'texture':tex,'rect':list(rect)}
        except Exception as e:missing[tex]=str(e)
    # Texture+rect matches are exact within this registry. Rect-only matches are intentionally not used.
    ambiguous=[k for k,v in definitions.items() if len(v)>1 and any(relevant(k,t) for t,r in v)]
    reg={'schema':1,'icons':icons}
    report={'icons':len(icons),'atlas_count':len(sources),'definitions':len(definitions),'missing':missing,'ambiguous':sorted(ambiguous),'warnings':warnings,'sources':sources,'xml_files':{name:origin for name,(origin,f) in xml_files.items()}}
    return reg,report

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--root',type=Path,default=Path(r'E:\ZoneLink'));ap.add_argument('--game',type=Path,default=Path(r'E:\GAMMA\Anomaly'));ap.add_argument('--mo2',type=Path,default=Path(r'E:\GAMMA\GAMMA RC3'));ap.add_argument('--profile');ap.add_argument('--no-unpack',action='store_true')
    ap.add_argument(
        '--standalone',
        action='store_true',
        help='Extract portraits directly from Anomaly without MO2.'
    )
    args=ap.parse_args()
    root,game,mo2=(x.resolve() for x in (args.root,args.game,args.mo2))

    if not (root/'apps/pda-web').is_dir():
        raise SystemExit('ZoneLink workspace not found')

    if args.standalone:
        if args.profile:
            ap.error('--profile cannot be used with --standalone')

        if not (game/'db').is_dir():
            ap.error('Standalone game database directory not found')

        profile='Standalone Anomaly'
        layers=[('base loose',game/'gamedata')]
    else:
        profile=profile_name(mo2,args.profile)
        layers=roots(mo2,game,profile)

    print(f'[ PROFILE ] {profile}',flush=True)

    out=root/'apps/pda-web/public/maps/portraits'
    out.mkdir(parents=True,exist_ok=True)
    evidence=root/'research/portraits';evidence.mkdir(parents=True,exist_ok=True);stamp=datetime.now().strftime('%Y%m%d-%H%M%S-%f'); errors=[]
    with tempfile.TemporaryDirectory(prefix='zl-portraits-') as temp, tempfile.TemporaryDirectory(prefix='.portrait-',dir=out) as staging:
        configs=[];textures=[]
        if not args.no_unpack:
            for rel,where in [('configs/configs.db0',configs),('textures/textures_ui.db0',textures)]:
                try:where.append(unpack(game,game/'db'/rel,Path(temp)))
                except Exception as e:errors.append(f'{rel}: {e}')
        stage=Path(staging);reg,report=build(layers,configs,textures,stage);report.update(
            profile=profile,
            mode='standalone' if args.standalone else 'mo2',
            archive_errors=errors
        )
        if reg['icons']:
            for f in stage.iterdir():os.replace(f,out/f.name)
            tmp=out/'registry.json.tmp';tmp.write_text(json.dumps(reg,ensure_ascii=False,separators=(',',':')),encoding='utf-8');os.replace(tmp,out/'registry.json')
        p=evidence/f'ZoneLink-Portraits-{stamp}.json';p.write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
        print(f'[ RESULT ] {report["icons"]} icons / {report["atlas_count"]} atlases / {len(report["missing"])} missing / {len(report["ambiguous"])} ambiguous IDs');print(p)
        if not reg['icons']:print('[ ERROR ] No crops generated; previous registry preserved.');return 2
    return 0
if __name__=='__main__':raise SystemExit(main())
