"""Release candidate installer helper tests (synthetic fixture, no real game files)."""
import codecs, json, shutil, sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'packaging/installer'))
import install_assets as z

class InstallTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name); self.app=self.root/'app'; self.game=self.root/'Anomaly'; self.mo2=self.root/'MO2'; self.profile='Profile test'
        self.ml=self.mo2/'profiles'/self.profile/'modlist.txt'; self.dest=self.mo2/'mods'/z.MOD
        for p in [self.app,self.game/'appdata',self.game/'db',self.game/'tools',self.game/'bin',self.mo2/'mods',self.ml.parent]: p.mkdir(parents=True,exist_ok=True)
        for p in [self.mo2/'ModOrganizer.exe',self.game/'tools/converter.exe',self.game/'bin/AnomalyDX12AVX.exe']:p.touch()
        self.raw=codecs.BOM_UTF8+b'# MO2\r\n+Map Mod\r\n-Old Mod\r\n';self.ml.write_bytes(self.raw)
        self.other=self.mo2/'profiles/Other/modlist.txt';self.other.parent.mkdir();self.other.write_bytes(b'+Other Mod\n')
        scripts=self.app/'addon'/z.MOD/'gamedata/scripts';scripts.mkdir(parents=True)
        for n in z.SCRIPTS:(scripts/n).write_text('-- test payload')
        self.log=(self.root/'test.log').open('w',encoding='utf-8');self.addCleanup(self.log.close)
    def fixture(self,app,game,mo2,profile,stage,log):
        maps=stage/'maps'; (maps/'atlas/lod').mkdir(parents=True); (maps/'portraits').mkdir()
        global_={'image':'/maps/atlas/global.webp'}
        items={k:{'image':'/maps/atlas/'+k+'.webp'} for k in ('l01_escape','l02_garbage','k00_marsh')}
        for item in [global_,*items.values()]:(maps/'atlas'/Path(item['image']).name).write_bytes(b'fake')
        (maps/'portraits/p.webp').write_bytes(b'fake')
        for rel,obj in [('atlas/registry.json',{'schema':2,'global':global_,'maps':items,'unavailable':{}}),('atlas/lod/registry.json',{'schema':1,'maps':{i['image']:[] for i in [global_,*items.values()]}}),('portraits/registry.json',{'schema':1,'icons':{'p':{'image':'p.webp'}}})]:(maps/rel).write_text(json.dumps(obj))
        return maps
    def install(self,extractor=None): z.install(self.app,self.game,self.mo2,self.profile,True,self.log,extractor or self.fixture)
    def test_profile_bom_crlf_priority(self):
        self.assertEqual(z.modlist_update(self.raw),codecs.BOM_UTF8+b'# MO2\r\n+ZoneLink - AntimatterMX\r\n+Map Mod\r\n-Old Mod\r\n')
    def test_existing_entry_moves_to_top(self):
        self.assertEqual(z.modlist_update(b'# header\n+A\n-ZoneLink - AntimatterMX\n+B'),b'# header\n+ZoneLink - AntimatterMX\n+A\n+B')
    def test_old_addon_and_traversal_rejected(self):
        for raw in (b'+ZoneLink - Data Link Diagnostics\n',b'+../outside\n',b'+ZoneLink - AntimatterMX\n-ZoneLink - AntimatterMX\n'):
            with self.subTest(raw=raw), self.assertRaises(ValueError):z.modlist_update(raw)
    def test_dx11_avx_only(self):
        (self.game/'bin/AnomalyDX12AVX.exe').unlink()
        dx11=self.game/'bin/AnomalyDX11AVX.exe'
        dx11.write_bytes(b'unchanged')
        self.install()
        self.assertEqual(dx11.read_bytes(), b'unchanged')
        self.assertFalse((self.game/'bin/AnomalyDX12AVX.exe').exists())
        self.assertEqual(self.ml.read_bytes(),z.modlist_update(self.raw))
    def test_both_avx_executables(self):
        (self.game/'bin/AnomalyDX11AVX.exe').touch()
        self.install()
        self.assertTrue(self.dest.is_dir())
    def test_missing_avx_rejected_before_profile_changes(self):
        (self.game/'bin/AnomalyDX12AVX.exe').unlink()
        (self.game/'bin/AnomalyDX11.exe').touch()
        (self.game/'bin/AnomalyDX11AVX.exe').mkdir()
        with self.assertRaisesRegex(ValueError,r'AnomalyDX11AVX\.exe or AnomalyDX12AVX\.exe'):
            self.install()
        self.assertFalse(self.dest.exists())
        self.assertEqual(self.ml.read_bytes(),self.raw)
        self.assertFalse((self.app/'config').exists())
    def test_success_profile_settings_receipt(self):
        self.install();self.assertEqual(self.ml.read_bytes(),z.modlist_update(self.raw));self.assertEqual(self.other.read_bytes(),b'+Other Mod\n')
        self.assertEqual({p.name for p in (self.dest/'gamedata/scripts').iterdir()},z.SCRIPTS)
        c=json.loads((self.app/'config/settings.json').read_text());self.assertEqual(c,{'schema':1,'appData':str(self.game/'appdata'),'lanIP':None,'commands':True})
        rec=json.loads((self.app/'config/install-receipt.json').read_text());self.assertEqual(Path(rec['backup']).read_bytes(),self.raw)
    def test_existing_addon_untouched(self):
        self.dest.mkdir();(self.dest/'keep').write_text('important')
        with self.assertRaises(ValueError):self.install()
        self.assertEqual((self.dest/'keep').read_text(),'important'); self.assertEqual(self.ml.read_bytes(),self.raw)
    def test_extraction_failure_no_mo2_change(self):
        def fail(*a):raise RuntimeError('extractor failed')
        with self.assertRaises(RuntimeError):self.install(fail)
        self.assertFalse(self.dest.exists()); self.assertEqual(self.ml.read_bytes(),self.raw)
    def test_profile_modified_during_extract(self):
        def race(*a):
            out=self.fixture(*a);self.ml.write_bytes(b'+Modified\n');return out
        with self.assertRaises(RuntimeError):self.install(race)
        self.assertFalse(self.dest.exists());self.assertEqual(self.ml.read_bytes(),b'+Modified\n')
    def test_rollback_on_profile_write_failure(self):
        original=z.atomic
        def failing(path,data):
            if path==self.ml:raise OSError('simulated file lock')
            return original(path,data)
        with patch.object(z,'atomic',failing),self.assertRaises(OSError):self.install()
        self.assertFalse(self.dest.exists());self.assertFalse((self.app/'data/maps').exists());self.assertFalse((self.app/'config/settings.json').exists());self.assertEqual(self.ml.read_bytes(),self.raw)
    def test_invalid_asset_path(self):
        def bad(*a):
            maps=self.fixture(*a);path=maps/'portraits/registry.json';path.write_text(json.dumps({'schema':1,'icons':{'p':{'image':'../../../outside'}}}));return maps
        with self.assertRaises(ValueError):self.install(bad)
        self.assertFalse(self.dest.exists());self.assertEqual(self.ml.read_bytes(),self.raw)
    def test_overwrite_conflict(self):
        d=self.mo2/'overwrite/gamedata/scripts';d.mkdir(parents=True);(d/'zonelink_commands.script').touch()
        with self.assertRaises(ValueError):self.install()
        self.assertFalse(self.dest.exists());self.assertEqual(self.ml.read_bytes(),self.raw)
    def test_profile_traversal(self):
        with self.assertRaises(ValueError):z.validate(self.app,self.game,self.mo2,'../Other')
    def test_real_extractors_with_synthetic_dds(self):
        tools=self.app/'tools/extractor';tools.mkdir(parents=True)
        for name in ('prepare_cartographer.py','prepare_atlas.py','prepare_mobile_maps.py','prepare_portraits.py'):shutil.copyfile(ROOT/'tools'/name,tools/name)
        base=self.game/'gamedata'; (base/'configs/ui/textures_descr').mkdir(parents=True);(base/'textures/maps').mkdir(parents=True);(base/'textures/ui').mkdir()
        levels=('l01_escape','l02_garbage','k00_marsh')
        lines=['[global_map]','bound_rect=0,0,1024,1024','texture=maps/global','[level_maps_single]',*[k+'=true' for k in levels]]
        for i,k in enumerate(levels):
            lines += ['['+k+']','global_rect='+f'{i*100},0,{i*100+100},100']
            p=base/'levels'/k;p.mkdir(parents=True);(p/'level.ltx').write_text('[level_map]\nbound_rect=-100,-100,100,100\ntexture=maps/'+k+'\n')
            Image.new('RGBA',(128,128),(100,100,100,255)).save(base/'textures/maps'/f'{k}.dds')
        (base/'configs/game_maps_single.ltx').write_text('\n'.join(lines));Image.new('RGBA',(1100,256),(40,50,60,255)).save(base/'textures/maps/global.dds')
        Image.new('RGBA',(64,64),(20,60,80,255)).save(base/'textures/ui/iconsNpc.dds')
        (base/'configs/ui/textures_descr/test.xml').write_text('<w><file name="ui/iconsNpc"><texture id="ui_npc_test" x="0" y="0" width="32" height="32"/></file></w>')
        # On Windows case-insensitive DDS works; use lowercase on Linux fixture too.
        (base/'textures/ui/iconsNpc.dds').rename(base/'textures/ui/iconsnpc.dds')
        self.install(z.extract)
        stats=json.loads((self.app/'config/install-receipt.json').read_text())['assets'];self.assertEqual(stats,{'maps':3,'unavailable':0,'icons':1})
        self.assertTrue((self.app/'data/maps/atlas/lod/registry.json').is_file())
        self.assertFalse((self.app/'research').exists())
if __name__=='__main__': unittest.main(verbosity=2)
