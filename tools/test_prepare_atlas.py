"""CARTOGRAPHER03: offline archive discovery and exact map lookup."""
import tempfile
import unittest
from pathlib import Path
from prepare_atlas import discover_map_archives, packed_map_members, unique_packed_map, NO_MAP_TEXTURES


class PackedMapsTest(unittest.TestCase):
    def test_discovery_includes_split_map_volumes(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            for name in ('textures/textures_map.db0','textures/textures_map.db1',
                         'textures/textures_maps.db0','textures/textures_ui.db0',
                         'levels/level_map.db0','textures/map_notes.txt'):
                f=root/name
                f.parent.mkdir(parents=True,exist_ok=True)
                f.touch()
            self.assertEqual(discover_map_archives(root),[
                'textures/textures_map.db0','textures/textures_map.db1',
                'textures/textures_maps.db0','textures/textures_ui.db0'])

    def test_members_include_flat_and_canonical_but_not_ui(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            for name in ('textures/map/map_labx8.dds','map_l10u_bunker.DDS',
                         'textures/ui/map_labx8.dds','textures/map/readme.txt'):
                f=root/name
                f.parent.mkdir(parents=True,exist_ok=True)
                f.touch()
            index=packed_map_members(root)
            self.assertEqual(set(index),{'map_labx8.dds','map_l10u_bunker.dds'})
            self.assertEqual(index['map_labx8.dds'],[root/'textures/map/map_labx8.dds'])

    def test_conflicting_duplicates_fail_closed(self):
        with tempfile.TemporaryDirectory() as d:
            a=Path(d)/'a.dds'; b=Path(d)/'b.dds'
            a.write_bytes(b'first'); b.write_bytes(b'other')
            with self.assertRaises(ValueError):
                unique_packed_map([('db0',a),('db1',b)],'map.dds')
            b.write_bytes(b'first')
            self.assertEqual(unique_packed_map([('db0',a),('db1',b)],'map.dds'),('db0',a))
            self.assertIsNone(unique_packed_map([],'missing.dds'))

    def test_generic_split_volumes_and_exclusions(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            folder=root/'textures'; folder.mkdir()
            for name in ('textures.db0','textures.db1','textures.db4',
                         'textures_ui.db0','textures_ui.db2',
                         'textures_actors.db0','textures_weapons.db2',
                         'textures_metal.db1','textures_sky.db0'):
                (folder/name).touch()
            self.assertEqual(discover_map_archives(root),[
                'textures/textures.db0','textures/textures.db1',
                'textures/textures.db4','textures/textures_ui.db0',
                'textures/textures_ui.db2'])

    def test_generic_and_level_archives_reject_flat_candidates(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            for name in ('map_labx8.dds','textures/ui/map_labx8.dds',
                         'textures/map/map_labx8.dds','map/map_l10u_bunker.dds'):
                f=root/name; f.parent.mkdir(parents=True,exist_ok=True); f.touch()
            index=packed_map_members(root,allow_flat=False)
            self.assertEqual(index['map_labx8.dds'],[root/'textures/map/map_labx8.dds'])
            self.assertEqual(index['map_l10u_bunker.dds'],[root/'map/map_l10u_bunker.dds'])

    def test_placeholder_aliases(self):
        self.assertIn('map_nomap',NO_MAP_TEXTURES)
        self.assertIn('ui_nomap2',NO_MAP_TEXTURES)
        self.assertNotIn('map_labx8',NO_MAP_TEXTURES)


if __name__=='__main__':
    unittest.main()
