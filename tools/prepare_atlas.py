"""Build local atlas assets from the selected MO2 profile. Never modifies GAMMA."""
from __future__ import annotations
import argparse, json, re, shutil, tempfile, zipfile, os
from pathlib import Path
from datetime import datetime
import sys
sys.dont_write_bytecode = True
from prepare_cartographer import sha, sections, rect, roots, candidates, record, unpack, level_file, texture_path, profile_name
from PIL import Image


def logical_rect(raw):
    try: return rect(raw)
    except (ValueError, TypeError, AttributeError): return None


def save_map(source, dest, preview=None):
    with Image.open(source) as im:
        im.load(); size=im.size; im=im.convert('RGBA')
        im.save(dest, 'WEBP', lossless=True, method=4)
        if preview:
            im.thumbnail((768,768), Image.Resampling.LANCZOS)
            im.save(preview, 'WEBP', lossless=True, method=4)
    return size


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--root',type=Path,default=Path(r'E:\ZoneLink'))
    p.add_argument('--game',type=Path,default=Path(r'E:\GAMMA\Anomaly'))
    p.add_argument('--mo2',type=Path,default=Path(r'E:\GAMMA\GAMMA RC3'))
    p.add_argument('--profile'); p.add_argument('--no-unpack',action='store_true')
    p.add_argument('--no-packed-textures',action='store_true')
    args=p.parse_args(); root,game,mo2=(x.resolve() for x in (args.root,args.game,args.mo2))
    if not (root/'apps/pda-web').is_dir(): raise SystemExit('ZoneLink workspace not found')
    profile=profile_name(mo2,args.profile); layers=roots(mo2,game,profile)
    print(f'[ PROFILE ] {profile}',flush=True)
    stamp=datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    evidence=root/'research/cartography'/f'atlas-{stamp}'; evidence.mkdir(parents=True)
    output=root/'apps/pda-web/public/maps/atlas'; output.mkdir(parents=True,exist_ok=True)
    report={'schema':2,'profile':profile,'layout':None,'maps':{},'errors':{},'warnings':[]}
    registry={'schema':2,'global':None,'maps':{},'unavailable':{}}
    with tempfile.TemporaryDirectory(prefix='zl-atlas-') as tmp, tempfile.TemporaryDirectory(prefix='.atlas-',dir=output) as st:
        temp=Path(tmp); stage=Path(st); extracted={}
        def archive(rel):
            if args.no_unpack: return None
            if rel not in extracted:
                try: extracted[rel]=unpack(game,game/'db'/rel,temp)
                except Exception as e:
                    extracted[rel]=None; report['warnings'].append(f'{rel}: {e}')
            return extracted[rel]
        def texture(rel):
            found=candidates(layers,rel)
            if found: return found[0]
            if not args.no_packed_textures:
                for db in ('textures/textures_ui.db0','textures/textures.db0'):
                    folder=archive(db)
                    if folder and (folder/rel).is_file(): return (db,folder/rel)
            raise FileNotFoundError(str(rel))
        def config(level):
            rel=Path('levels')/level/'level.ltx'; found=candidates(layers,rel)
            if found: return found[0],None
            common=archive('levels/levels.db0')
            f=level_file(common,level) if common else None
            if f: return ('levels/levels.db0',f),None
            db=f'levels/level_{level}.db0'; folder=archive(db)
            if folder:
                f=level_file(folder,level)
                if not f:
                    all_files=list(folder.rglob('level.ltx'))
                    if len(all_files)==1: f=all_files[0]
                if f: return (db,f),folder
                shutil.rmtree(folder,ignore_errors=True)
            raise FileNotFoundError(f'level.ltx: {level}')
        try:
            options=candidates(layers,Path('configs/game_maps_single.ltx'))
            if options: layout=options[0]
            else:
                folder=archive('configs/configs.db0')
                if not folder: raise FileNotFoundError('game_maps_single.ltx')
                matches=list(folder.rglob('game_maps_single.ltx'))
                if len(matches)!=1: raise ValueError(f'Expected one layout, got {len(matches)}')
                layout=('configs/configs.db0',matches[0])
            shutil.copyfile(layout[1],evidence/'game_maps_single.ltx'); report['layout']=record(layout)
            data=sections(layout[1]); level_ids=list(data['level_maps_single'])
            if not level_ids: raise ValueError('Empty level_maps_single')
            if re.search(r'^\s*#include\b',layout[1].read_text(encoding='utf-8-sig',errors='replace'),re.M): report['warnings'].append('Layout has includes; loose parser does not resolve them')
            # DLTX candidates are evidence only, not applied by this offline resolver.
            for name,base in layers:
                folder=base/'configs'
                if folder.is_dir():
                    for f in folder.glob('mod*game_maps*.ltx'):
                        report['warnings'].append(f'Possible DLTX layout override: {name}/{f.name}')
            global_data=data['global_map']; gb=rect(global_data['bound_rect']); source=texture(texture_path(global_data['texture']))
            w,h=save_map(source[1],stage/'global.webp')
            registry['global']={'image':'/maps/atlas/global.webp','width':w,'height':h,'bounds':gb}
            report['global']={**registry['global'],'texture':record(source),'webp_sha256':sha(stage/'global.webp')}
            print(f'[ GLOBAL ] {w}x{h} | {gb} | {len(level_ids)} configured levels',flush=True)
            for level in level_ids:
                if not re.fullmatch(r'[a-z0-9_]+',level):
                    report['errors'][level]='Unsupported level ID'; continue
                cleanup=None
                try:
                    print(f'[ LEVEL ] {level}',flush=True)
                    cfg,cleanup=config(level)
                    shutil.copyfile(cfg[1],evidence/f'{level}.ltx')
                    local=sections(cfg[1]).get('level_map',{})
                    bounds=rect(local['bound_rect']); rel=texture_path(local['texture'])
                    if rel.stem.lower() in ('ui_nomap','ui_nomap2','nomap'): raise ValueError('Engine no-map placeholder')
                    selected=texture(rel); gr=logical_rect(data.get(level,{}).get('global_rect'))
                    # Tiny/degenerate rectangles are underground/auxiliary in base layout; don't use as exact atlas positions.
                    inset=gr is None or min(gr[2]-gr[0],gr[3]-gr[1])<=2
                    w,h=save_map(selected[1],stage/f'{level}.webp',None if inset else stage/f'{level}-preview.webp')
                    item={'id':level,'image':f'/maps/atlas/{level}.webp','width':w,'height':h,'bounds':bounds,'globalRect':gr,'preview':None if inset else f'/maps/atlas/{level}-preview.webp','calibration':'candidate'}
                    registry['maps'][level]=item
                    report['maps'][level]={**item,'config':record(cfg),'texture':record(selected),'webp_sha256':sha(stage/f'{level}.webp')}
                    print(f'[ OK ] {level} {w}x{h} {selected[0]}',flush=True)
                except Exception as e:
                    registry['unavailable'][level]=str(e); report['errors'][level]=str(e); print(f'[ SKIP ] {level}: {e}',flush=True)
                finally:
                    if cleanup: shutil.rmtree(cleanup,ignore_errors=True)
            if not registry['maps']: raise ValueError('No usable regional maps; keeping previous registry')
            (stage/'registry.json').write_text(json.dumps(registry,indent=2,allow_nan=False),encoding='utf-8')
            for f in stage.iterdir():
                if f.name!='registry.json': os.replace(f,output/f.name)
            os.replace(stage/'registry.json',output/'registry.json')
        except Exception as e:
            report['errors']['atlas']=str(e); print(f'[ ERROR ] {e}',flush=True)
        finally:
            (evidence/'report.json').write_text(json.dumps(report,indent=2,allow_nan=False),encoding='utf-8')
            zpath=evidence.parent/f'ZoneLink-Atlas-{stamp}.zip'
            with zipfile.ZipFile(zpath,'w',zipfile.ZIP_DEFLATED) as z:
                for f in evidence.iterdir(): z.write(f,f.name)
            print(f'[ RESULT ] {len(registry["maps"])} maps / {len(registry["unavailable"])} unavailable | {zpath}',flush=True)
    return 2 if 'atlas' in report['errors'] else 0

if __name__=='__main__': raise SystemExit(main())
