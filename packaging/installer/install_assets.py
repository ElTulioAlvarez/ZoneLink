"""ZoneLink RC installer helper. Only touches its app directory and selected portable MO2 profile."""
from __future__ import annotations
import argparse, codecs, uuid, contextlib, hashlib, json, os, re, shutil, subprocess, sys, tempfile, traceback
from pathlib import Path

MOD = 'ZoneLink - AntimatterMX'
SCRIPTS = {'zonelink_'+x+'.script' for x in ('data_link','comms','modules','commands','tactical','spatial','travel')}

def atomic(path: Path, data: bytes):
    fd, name = tempfile.mkstemp(prefix='.zonelink-', dir=path.parent)
    try:
        with os.fdopen(fd,'wb') as f:
            f.write(data); f.flush(); os.fsync(f.fileno())
        os.replace(name,path)
    finally:
        if os.path.exists(name): os.unlink(name)

def encode_json(obj): return (json.dumps(obj,ensure_ascii=False,indent=2)+'\n').encode('utf-8')
def within(path, root): return path == root or root in path.parents

def modlist_update(raw):
    bom = raw.startswith(codecs.BOM_UTF8)
    text=raw.decode('utf-8-sig'); lines=text.splitlines(keepends=True)
    nl='\r\n' if '\r\n' in text else '\n'
    result=[]; found=[]
    for line in lines:
        name=line.rstrip('\r\n')
        if name[:1] in ('+','-'):
            mod=name[1:]
            if not mod or mod in ('.','..') or '/' in mod or '\\' in mod or ':' in mod:
                raise ValueError('Unexpected modlist entry: '+mod)
            if mod.casefold()==MOD.casefold():
                found.append(mod); continue
            if name.startswith('+') and mod.casefold().startswith('zonelink'):
                raise ValueError('Disable old ZoneLink addon in this profile: '+mod)
        result.append(line)
    if len(found)>1: raise ValueError('Duplicate ZoneLink entries')
    # MO2 list is highest priority first. Preserve other entries and existing line endings.
    pos=0
    while pos<len(result) and result[pos].startswith('#'):
        if not result[pos].endswith(('\n','\r')): result[pos]+=nl
        pos+=1
    result.insert(pos,'+'+MOD+nl)
    return (codecs.BOM_UTF8 if bom else b'')+''.join(result).encode('utf-8')

def file_hashes(root):
    return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file()}

def validate(app, game, mo2, profile):
    if not all(p.is_absolute() for p in (app,game,mo2)): raise ValueError('Absolute paths required')
    if any(within(app,p) or within(p,app) for p in (game,mo2)): raise ValueError('Install ZoneLink outside GAMMA and MO2')
    if not profile or profile in ('.','..') or re.search(r'[\\/:*?"<>|]',profile): raise ValueError('Invalid profile name')
    if not (mo2/'ModOrganizer.exe').is_file() or not (mo2/'mods').is_dir(): raise ValueError('Portable MO2 directory required')
    if not (game/'appdata').is_dir() or not (game/'db').is_dir() or not (game/'tools/converter.exe').is_file(): raise ValueError('Anomaly appdata, db and tools/converter.exe required')
    if not any((game/'bin'/name).is_file() for name in ('AnomalyDX11AVX.exe', 'AnomalyDX12AVX.exe')):
        raise ValueError(f"Expected AnomalyDX11AVX.exe or AnomalyDX12AVX.exe in {game/'bin'}")
    ml=mo2/'profiles'/profile/'modlist.txt'; dest=mo2/'mods'/MOD
    if not ml.is_file() or not within(ml.resolve(),(mo2/'profiles').resolve()): raise ValueError('Selected MO2 profile does not exist')
    if dest.exists(): raise ValueError('Production addon already exists. Back it up outside mods before a fresh install.')
    for folder in (mo2/'overwrite/gamedata/scripts',game/'gamedata/scripts'):
        if folder.is_dir() and any(p.name.lower() in SCRIPTS for p in folder.iterdir()):
            raise ValueError('Conflicting ZoneLink scripts in: '+str(folder))
    addon=app/'addon'/MOD
    if not (addon/'gamedata/scripts').is_dir() or {p.name for p in (addon/'gamedata/scripts').iterdir()}!=SCRIPTS: raise ValueError('Invalid addon payload')
    if (app/'config/settings.json').exists() or (app/'config/install-receipt.json').exists() or (app/'data/maps').exists(): raise ValueError('Fresh install requires empty config and resource directories')
    raw=ml.read_bytes(); new=modlist_update(raw)
    return ml,dest,addon,raw,new

def verify_maps(maps):
    atlas=json.loads((maps/'atlas/registry.json').read_text(encoding='utf-8'))
    lod=json.loads((maps/'atlas/lod/registry.json').read_text(encoding='utf-8'))
    icons=json.loads((maps/'portraits/registry.json').read_text(encoding='utf-8'))
    if atlas.get('schema')!=2 or lod.get('schema')!=1 or icons.get('schema')!=1: raise ValueError('Invalid registry schema')
    if not {'l01_escape','l02_garbage','k00_marsh'}.issubset(atlas['maps']) or not icons['icons']: raise ValueError('Required maps or portraits missing')
    def check(url):
        if not isinstance(url,str) or not url.startswith('/maps/'): raise ValueError('Invalid asset URL')
        f=(maps/url[len('/maps/'):]).resolve()
        if not within(f,maps.resolve()) or not f.is_file() or not f.stat().st_size: raise ValueError('Missing asset: '+url)
    for item in [atlas['global'],*atlas['maps'].values()]:
        check(item['image']);
        if item.get('preview'): check(item['preview'])
        for variant in lod['maps'][item['image']]: check(variant['url'])
    for item in icons['icons'].values(): check('/maps/portraits/'+item['image'])
    return {'maps':len(atlas['maps']),'unavailable':len(atlas['unavailable']),'icons':len(icons['icons'])}

def extract(app, game, mo2, profile, stage, log):
    (stage/'apps/pda-web').mkdir(parents=True)
    for script in ('prepare_atlas.py','prepare_mobile_maps.py','prepare_portraits.py'):
        cmd=[sys.executable,"-X","utf8",str(app/'tools/extractor'/script),'--root',str(stage)]
        if script!='prepare_mobile_maps.py': cmd+=['--game',str(game),'--mo2',str(mo2),'--profile',profile]
        print('[EXTRACT]',script,flush=True); log.flush()
        subprocess.run(cmd,check=True,cwd=app,stdout=log,stderr=subprocess.STDOUT,env={**os.environ,'PYTHONUTF8':'1'})
    return stage/'apps/pda-web/public/maps'

def require_closed():
    if os.name != 'nt': return
    tasklist=Path(os.environ['SystemRoot'])/'System32/tasklist.exe'
    result=subprocess.run([str(tasklist),'/FO','CSV','/NH'],capture_output=True,check=True)
    names=re.findall(rb'^"([^"\r\n]+)"',result.stdout,re.M)
    if any(n.lower() in (b'modorganizer.exe',b'zonelink.exe') or re.fullmatch(rb'anomaly.*\.exe',n.lower()) for n in names):
        raise RuntimeError('Close GAMMA, MO2 and ZoneLink before installing.')

def install(app,game,mo2,profile,commands,log,extractor=extract):
    require_closed()
    ml,dest,addon,raw,new=validate(app,game,mo2,profile)
    (app/'config').mkdir(exist_ok=True); (app/'data').mkdir(exist_ok=True)
    maps=app/'data/maps'; settings=app/'config/settings.json'; receipt=app/'config/install-receipt.json'
    # A persistent backup outside the app survives uninstall. No savegames or other profiles modified.
    backup=ml.with_name('modlist.zonelink-'+uuid.uuid4().hex[:12]+'.bak')
    with tempfile.TemporaryDirectory(prefix='zl-install-',dir=app) as tmp:
        stage=Path(tmp); output=extractor(app,game,mo2,profile,stage,log); summary=verify_maps(output)
        require_closed()
        if ml.read_bytes()!=raw or dest.exists(): raise RuntimeError('MO2 changed during extraction; close MO2 and retry')
        moved=False; installed=False; changed=False; wrote_settings=False; wrote_receipt=False
        with tempfile.TemporaryDirectory(prefix='.zonelink-',dir=mo2/'mods') as mt:
            modstage=Path(mt)/MOD; shutil.copytree(addon,modstage)
            try:
                with backup.open('xb') as f: f.write(raw)
                os.rename(output,maps); moved=True
                os.rename(modstage,dest); installed=True
                atomic(settings,encode_json({'schema':1,'appData':str(game/'appdata'),'lanIP':None,'commands':commands})); wrote_settings=True
                atomic(receipt,encode_json({'schema':1,'mo2':str(mo2),'profile':profile,'backup':str(backup),'addonHashes':file_hashes(dest),'assets':summary})); wrote_receipt=True
                if ml.read_bytes()!=raw: raise RuntimeError('MO2 profile changed; refusing activation')
                atomic(ml,new); changed=True
            except BaseException:
                if changed and ml.read_bytes()==new: atomic(ml,raw)
                if wrote_receipt: receipt.unlink(missing_ok=True)
                if wrote_settings: settings.unlink(missing_ok=True)
                if installed: shutil.rmtree(dest)
                if moved: shutil.rmtree(maps)
                raise
    print('[OK]',summary,'Profile:',profile,'Backup:',backup,flush=True)

def main():
    p=argparse.ArgumentParser(); p.add_argument('--app',type=Path,required=True); p.add_argument('--game',type=Path,required=True); p.add_argument('--mo2',type=Path,required=True); p.add_argument('--profile',required=True); p.add_argument('--commands',action='store_true'); a=p.parse_args()
    app=a.app.resolve(); (app/'logs').mkdir(exist_ok=True)
    with (app/'logs/install.log').open('w',encoding='utf-8') as log, contextlib.redirect_stdout(log), contextlib.redirect_stderr(log):
        try: install(app,a.game.resolve(),a.mo2.resolve(),a.profile,a.commands,log); return 0
        except Exception: traceback.print_exc(file=log); return 1
if __name__=='__main__': raise SystemExit(main())
