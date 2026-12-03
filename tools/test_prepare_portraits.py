"""Offline tests: source game assets are not required."""
import tempfile, unittest
from pathlib import Path
from PIL import Image
from prepare_portraits import build
class PortraitTests(unittest.TestCase):
    def test_priority_crop_and_ambiguity(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);layers=[]
            for name,color in [('high',(255,0,0,255)),('low',(0,255,0,255))]:
                b=p/name; (b/'configs/ui/textures_descr').mkdir(parents=True);(b/'textures/ui').mkdir(parents=True)
                (b/'configs/ui/textures_descr/ui_actor_portrets.xml').write_text('<w><file name="ui\\ui_actor_portrets"><texture id="ui_inGame2_test" x="2" y="1" width="3" height="4"/></file></w>')
                Image.new('RGBA',(8,8),color).save(b/'textures/ui/ui_actor_portrets.dds');layers.append((name,b))
            out=p/'out';out.mkdir();reg,report=build(layers,[],[],out)
            self.assertEqual(report['icons'],1);self.assertEqual(report['sources']['ui/ui_actor_portrets.dds']['origin'],'high')
            with Image.open(out/reg['icons']['ui_inGame2_test']['image']) as im:
                self.assertEqual(im.size,(3,4));self.assertEqual(im.convert('RGBA').getpixel((0,0)),(255,0,0,255))
            (p/'high/configs/ui/textures_descr/other.xml').write_text('<w><file name="ui\\ui_other"><texture id="ui_inGame2_test" x="0" y="0" width="3" height="4"/></file></w>')
            reg,report=build(layers,[],[],out);self.assertNotIn('ui_inGame2_test',reg['icons']);self.assertIn('ui_inGame2_test',report['ambiguous'])
if __name__=='__main__':unittest.main()
