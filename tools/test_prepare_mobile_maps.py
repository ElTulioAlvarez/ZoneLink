import json, tempfile, unittest
from pathlib import Path
from PIL import Image
from prepare_mobile_maps import prepare

class MobileMapsTest(unittest.TestCase):
    def test_preserves_original_and_generates_proportional_tiers(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); atlas=root/'apps/pda-web/public/maps/atlas'; atlas.mkdir(parents=True)
            original=atlas/'global.webp'; Image.new('RGB',(2304,1152),'green').save(original,'WEBP',lossless=True)
            before=original.read_bytes()
            (atlas/'registry.json').write_text(json.dumps({'schema':2,'global':{'image':'/maps/atlas/global.webp'},'maps':{}}))
            r=prepare(root); self.assertEqual(before,original.read_bytes())
            for item in r['maps']['/maps/atlas/global.webp']:
                with Image.open(atlas/'lod'/Path(item['url']).name) as im: self.assertEqual(im.size,(item['edge'],item['edge']//2))
            self.assertEqual(prepare(root),r)
            self.assertEqual(len(list((atlas/'lod').glob('*.webp'))),2)

if __name__=='__main__': unittest.main()
