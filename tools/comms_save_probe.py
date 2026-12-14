#!/usr/bin/env python3
"""COMMS04 reconnaissance: read a v6 X-Ray SCOP save, extract registry chunk 9.
Never writes to a save or game directory. Requires lzokay for SCOP decoding.
Reference: X-Ray Monolith alife_storage_manager.cpp, rt_compressor.cpp,
alife_registry_container.cpp and xrServerEntities/alife_space.h.
"""
import argparse
import hashlib
import json
import struct
from pathlib import Path

MAX_FILE = 256 * 1024 * 1024
MAX_RAW = 512 * 1024 * 1024

def parse_chunks(raw):
    chunks = {}
    pos = 0
    while pos < len(raw):
        if len(raw) - pos < 8:
            raise ValueError(f'Truncated chunk header at {pos:#x}')
        kind, size = struct.unpack_from('<II', raw, pos)
        start = pos + 8
        end = start + size
        if end > len(raw):
            raise ValueError(f'Chunk {kind:#x} exceeds payload at {pos:#x}')
        if kind in chunks:
            raise ValueError(f'Duplicate top-level chunk {kind:#x}')
        chunks[kind] = (start, end)
        pos = end
    return chunks

def inspect(raw, version):
    chunks = parse_chunks(raw)
    if not {0, 1, 2, 5, 9}.issubset(chunks):
        raise ValueError('Expected X-Ray ALife chunks missing')
    start, end = chunks[0]
    if end-start != 4 or struct.unpack_from('<I', raw, start)[0] != version:
        raise ValueError('Internal ALife header version mismatch')
    start, end = chunks[5]
    if end-start < 8:
        raise ValueError('Truncated game time chunk')
    game_time = struct.unpack_from('<Q', raw, start)[0]
    start, end = chunks[9]
    if end == start:
        raise ValueError('Empty registry chunk')
    return chunks, game_time, raw[start:end]

def decode_save(path):
    import lzokay
    before = path.stat()
    if not 12 < before.st_size <= MAX_FILE:
        raise ValueError('Compressed save size outside diagnostic limits')
    with path.open('rb') as f:
        data = f.read(MAX_FILE+1)
    after = path.stat()
    if len(data) != before.st_size or before.st_size != after.st_size or before.st_mtime_ns != after.st_mtime_ns:
        raise ValueError('Save changed during read; retry with completed manual save')
    magic, version, size = struct.unpack_from('<III', data)
    if magic != 0xffffffff or version != 6:
        raise ValueError(f'Unsupported save header: magic={magic:#x} version={version}')
    if not 0 < size <= MAX_RAW:
        raise ValueError('Declared decompressed size outside diagnostic limits')
    raw = lzokay.decompress(data[12:], size)
    if len(raw) != size:
        raise ValueError('Decompressed size mismatch')
    chunks, game_time, registry = inspect(raw, version)
    return {'save_name':path.name, 'save_sha256':hashlib.sha256(data).hexdigest(),
            'version':version, 'compressed_bytes':len(data), 'uncompressed_bytes':size,
            'game_time_raw':str(game_time),
            'chunks':[{'id':f'0x{k:08x}', 'offset':a, 'size':b-a} for k,(a,b) in chunks.items()],
            'registry_bytes':len(registry), 'registry_sha256':hashlib.sha256(registry).hexdigest()}, registry

def self_test():
    def chunk(k,v): return struct.pack('<II',k,len(v))+v
    registry = b'example-registry\0'
    raw = b''.join([chunk(0,struct.pack('<I',6)),chunk(5,struct.pack('<Qff',123456,10.,10.)),chunk(1,b'abc'),chunk(2,b'def'),chunk(9,registry)])
    chunks,t,r = inspect(raw,6)
    assert len(chunks)==5 and t==123456 and r==registry
    for invalid in (raw[:-1],raw+chunk(9,b'duplicate'),raw+ b'\x00'):
        try: inspect(invalid,6)
        except ValueError: pass
        else: raise AssertionError('Malformed chunk accepted')
    print('PASS: valid chunk stream, truncation, duplicate, trailing bytes')
    try:
        import lzokay
    except ImportError:
        print('LZO roundtrip skipped: install lzokay')
    else:
        import tempfile
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'synthetic.scop'
            path.write_bytes(struct.pack('<III',0xffffffff,6,len(raw))+lzokay.compress(raw))
            meta, actual=decode_save(path)
            assert actual==registry and meta['game_time_raw']=='123456'
            print('PASS: synthetic compressed SCOP roundtrip')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--save',type=Path)
    p.add_argument('--out',type=Path)
    p.add_argument('--self-test',action='store_true')
    args=p.parse_args()
    if args.self_test:
        self_test(); return
    if args.save is None or args.out is None:
        p.error('--save and --out are required')
    meta, registry=decode_save(args.save)
    # Unique destination; never overwrite even diagnostic evidence.
    args.out.mkdir(parents=True,exist_ok=False)
    (args.out/'registry-0009.bin').write_bytes(registry)
    (args.out/'report.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(meta,indent=2))
    print(f'\n[OK] Registry extracted to {args.out}')

if __name__=='__main__':
    main()
