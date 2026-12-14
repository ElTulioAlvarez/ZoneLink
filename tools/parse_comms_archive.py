#!/usr/bin/env python3
"""ZoneLink COMMS04-B: read-only ALife v6 communications registry reader.

Input: COMMS04 probe ZIP (report.json + registry-0009.bin).
Output: JSON archive, grouped by in-game calendar day. No game writes.
Layout verified against a GAMMA/neXt-Ray v6 capture, not all X-Ray forks.
"""
from __future__ import annotations
import argparse
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta
import hashlib
import json
from pathlib import Path
import re
import struct
import sys
import unittest
import zipfile

DAY_MS = 86_400_000
MAX_REGISTRY = 64 * 1024 * 1024
MAX_COUNT = 1_000_000
MAX_TIME = date.max.toordinal() * DAY_MS - 1
ICON = re.compile(rb'[A-Za-z0-9_.-]{1,128}\Z')

class FormatError(ValueError):
    pass

class Reader:
    def __init__(self, data: bytes):
        if len(data) > MAX_REGISTRY:
            raise FormatError('registry size exceeds limit')
        self.data, self.pos = data, 0

    def take(self, size: int) -> bytes:
        if size < 0 or self.pos + size > len(self.data):
            raise FormatError(f'truncated registry at offset {self.pos}')
        out = self.data[self.pos:self.pos + size]
        self.pos += size
        return out

    def skip(self, size: int) -> None:
        if size < 0 or self.pos + size > len(self.data):
            raise FormatError(f'truncated registry at offset {self.pos}')
        self.pos += size

    def u16(self) -> int:
        return struct.unpack('<H', self.take(2))[0]

    def u32(self) -> int:
        return struct.unpack('<I', self.take(4))[0]

    def u64(self) -> int:
        return struct.unpack('<Q', self.take(8))[0]

    def count(self, minimum_size: int, limit: int = MAX_COUNT) -> int:
        n = self.u32()
        if n > limit or n * minimum_size > len(self.data) - self.pos:
            raise FormatError(f'invalid count {n} at offset {self.pos - 4}')
        return n

    def zstring(self, limit: int = 65536) -> bytes:
        end = self.data.find(b'\0', self.pos, min(len(self.data), self.pos + limit + 1))
        if end < 0:
            raise FormatError(f'missing string terminator at offset {self.pos}')
        value = self.data[self.pos:end]
        self.pos = end + 1
        return value


def calendar(raw: int) -> tuple[str, str]:
    if not isinstance(raw, int) or not 0 <= raw <= MAX_TIME:
        raise FormatError(f'invalid X-Ray game time: {raw}')
    day, ms = divmod(raw, DAY_MS)
    hh, ms = divmod(ms, 3_600_000)
    mm, ms = divmod(ms, 60_000)
    ss, _ = divmod(ms, 1000)
    return date.fromordinal(day + 1).isoformat(), f'{hh:02d}:{mm:02d}:{ss:02d}'


def parse_registry(data: bytes) -> tuple[dict, dict[int, list[dict]]]:
    r = Reader(data)
    info_count = r.count(6, 65536)
    ids = set()
    for _ in range(info_count):
        owner = r.u16()
        if owner in ids:
            raise FormatError('duplicate info owner')
        ids.add(owner)
        for _ in range(r.count(1)):
            r.zstring()
    relation_offset = r.pos
    relation_count = r.count(10, 65536)
    ids.clear()
    for _ in range(relation_count):
        owner = r.u16()
        if owner in ids:
            raise FormatError('duplicate relation owner')
        ids.add(owner)
        r.skip(r.count(6, 65536) * 6)  # u16 ID, i32 goodwill
        r.skip(r.count(8, 65536) * 8)  # i32 community, i32 goodwill
    news_offset = r.pos
    owners = {}
    total = 0
    for _ in range(r.count(6, 65536)):
        owner = r.u16()
        if owner in owners:
            raise FormatError('duplicate news owner')
        count = r.count(15, 200_000)
        total += count
        if total > 200_000:
            raise FormatError('news total exceeds limit')
        records = []
        for ordinal in range(count):
            kind = r.u32()
            if kind not in (0, 1):
                raise FormatError(f'unknown news type {kind} at offset {r.pos - 4}')
            caption, body = r.zstring(), r.zstring()
            raw = r.u64()
            day, time = calendar(raw)
            texture = r.zstring(4096)
            icon = texture.decode('ascii') if ICON.fullmatch(texture) and texture not in (b'.', b'..') else None
            records.append(dict(id=f'{owner}:{ordinal}', ordinal=ordinal,
                                type='news' if kind == 0 else 'talk', receiveTimeRaw=str(raw),
                                day=day, time=time, captionHex=caption.hex(), bodyHex=body.hex(),
                                textureHex=texture.hex(), icon=icon))
        owners[owner] = records
    news_end = r.pos
    # Verify the following registry is structurally readable. We do not claim
    # to decode map locations, tasks or statistics in the remaining bytes.
    specific_count = r.count(5)
    for _ in range(specific_count):
        r.zstring()
        r.skip(4)
    if len(data) - r.pos < 4:
        raise FormatError('missing following registry')
    return dict(infoOwners=info_count, relationOffset=relation_offset,
                relationOwners=relation_count, newsOffset=news_offset,
                newsEnd=news_end, newsBytes=news_end-news_offset,
                specificCharacters=specific_count, followingOffset=r.pos,
                remainingBytes=len(data)-r.pos), owners


def load_capture(path: Path) -> tuple[dict, bytes]:
    with zipfile.ZipFile(path) as z:
        for name, cap in [('report.json', 65536), ('registry-0009.bin', MAX_REGISTRY)]:
            matches = [m for m in z.infolist() if m.filename == name]
            if len(matches) != 1 or matches[0].file_size > cap:
                raise FormatError(f'missing, duplicate or oversized ZIP member: {name}')
        report = json.loads(z.read('report.json'))
        data = z.read('registry-0009.bin')
    if report.get('version') != 6:
        raise FormatError('only ALife v6 layout has been verified')
    if report.get('registry_bytes') != len(data) or report.get('registry_sha256') != hashlib.sha256(data).hexdigest():
        raise FormatError('registry hash or size differs from probe report')
    return report, data


def build_archive(report: dict, data: bytes, owner: int | None = None) -> dict:
    layout, owners = parse_registry(data)
    if owner is None:
        if len(owners) != 1:
            raise FormatError(f'choose --owner explicitly; available owners: {list(owners)}')
        owner = next(iter(owners))
    if owner not in owners:
        raise FormatError(f'unknown owner {owner}')
    records = owners[owner]
    saved_raw = int(report['game_time_raw'])
    saved_day, saved_time = calendar(saved_raw)
    if any(int(x['receiveTimeRaw']) > saved_raw for x in records):
        raise FormatError('news timestamp later than saved game time')
    by_day = defaultdict(list)
    for record in sorted(records, key=lambda x: (int(x['receiveTimeRaw']), x['ordinal']), reverse=True):
        by_day[record['day']].append(record)
    earliest = min(by_day, default=saved_day)
    first, last = date.fromisoformat(earliest), date.fromisoformat(saved_day)
    if (last-first).days > 100_000:
        raise FormatError('calendar span exceeds limit')
    days = []
    for i in range((last-first).days+1):
        day = (first+timedelta(days=i)).isoformat()
        items = by_day.get(day, [])
        counts = Counter(x['type'] for x in items)
        days.append(dict(day=day, count=len(items), news=counts['news'], talk=counts['talk']))
    counts = Counter(x['type'] for x in records)
    keys = [(x['type'], x['receiveTimeRaw'], x['captionHex'], x['bodyHex'], x['textureHex']) for x in records]
    return dict(schema=1, source=dict(saveName=report.get('save_name'), saveSha256=report.get('save_sha256'),
              registrySha256=report['registry_sha256'], owner=owner, version=6,
              savedTimeRaw=str(saved_raw), savedDay=saved_day, savedTime=saved_time),
              layout=layout, owners=[dict(owner=k, count=len(v)) for k,v in owners.items()],
              summary=dict(total=len(records), news=counts['news'], talk=counts['talk'], days=len(days),
                           populatedDays=len(by_day), firstDay=earliest, lastDay=saved_day,
                           uniqueTextures=len({x['textureHex'] for x in records if x['textureHex']}),
                           duplicateOccurrences=len(keys)-len(set(keys)),
                           colored=sum(b'%c[' in bytes.fromhex(x['captionHex']) or b'%c[' in bytes.fromhex(x['bodyHex']) for x in records)),
              days=days, entriesByDay=dict(by_day))


def fixture() -> bytes:
    p = lambda fmt,*v: struct.pack('<'+fmt,*v)
    item = lambda kind,body,raw: p('I',kind)+b'Wolf\0'+body+b'\0'+p('Q',raw)+b'ui_inGame2_wolf\0'
    return (p('IHI',1,0,1)+b'known_info\0'+p('IHI',1,0,1)+p('Hi',5,-100)+p('Iii',1,2,100)
            +p('IHI',1,65535,3)+item(1,b'hello',1000)+item(0,b'%c[default]news',2*DAY_MS)+item(0,b'%c[default]news',2*DAY_MS)
            +p('I',1)+b'sim_example\0'+p('iI',1,0))

class Tests(unittest.TestCase):
    def test_calendar(self):
        self.assertEqual(calendar(0), ('0001-01-01','00:00:00'))
        self.assertEqual(calendar(63677898753490), ('2018-11-15','17:12:33'))
    def test_registry(self):
        layout, owners = parse_registry(fixture())
        self.assertEqual(len(owners[65535]),3)
        self.assertEqual(owners[65535][0]['type'],'talk')
        self.assertEqual(layout['specificCharacters'],1)
    def test_day_gap_and_duplicates(self):
        a=build_archive({'game_time_raw':str(3*DAY_MS),'registry_sha256':'test'},fixture())
        self.assertEqual([d['count'] for d in a['days']],[1,0,2,0])
        self.assertEqual(a['summary']['duplicateOccurrences'],1)
        self.assertEqual(a['summary']['colored'],2)
        self.assertEqual(a['entriesByDay']['0001-01-03'][0]['ordinal'],2)
    def test_truncation(self):
        with self.assertRaises(FormatError): parse_registry(fixture()[:-4])
    def test_invalid_count(self):
        with self.assertRaises(FormatError): parse_registry(b'\xff'*20)
    def test_invalid_type(self):
        data=bytearray(fixture()); layout,_=parse_registry(data)
        struct.pack_into('<I',data,layout['newsOffset']+10,3)
        with self.assertRaises(FormatError): parse_registry(data)
    def test_wrong_owner(self):
        with self.assertRaises(FormatError): build_archive({'game_time_raw':'0','registry_sha256':'x'},fixture(),2)
    def test_future_record(self):
        with self.assertRaises(FormatError): build_archive({'game_time_raw':'0','registry_sha256':'x'},fixture())


def main() -> int:
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--self-test',action='store_true')
    ap.add_argument('--capture',type=Path)
    ap.add_argument('--out',type=Path)
    ap.add_argument('--owner',type=int)
    args=ap.parse_args()
    if args.self_test:
        return 0 if unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(Tests)).wasSuccessful() else 1
    if not args.capture or not args.out:
        ap.error('--capture and --out are required')
    try:
        report,data=load_capture(args.capture)
        archive=build_archive(report,data,args.owner)
        # Exclusive create: never replace an existing file or input capture.
        args.out.parent.mkdir(parents=True,exist_ok=True)
        payload=json.dumps(archive,ensure_ascii=True,separators=(',',':'))
        with args.out.open('x',encoding='utf-8') as f: f.write(payload+'\n')
        print(json.dumps({'source':archive['source'],'layout':archive['layout'],'summary':archive['summary'],'owners':archive['owners']},indent=2))
        print(f'Archive written: {args.out}')
        return 0
    except (OSError,ValueError,KeyError,TypeError,zipfile.BadZipFile) as e:
        print(f'COMMS04: {e}',file=sys.stderr);return 1

if __name__=='__main__':
    raise SystemExit(main())
