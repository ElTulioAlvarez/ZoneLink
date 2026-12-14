#!/usr/bin/env python3
"""COMMS04 development worker. Read one explicitly selected SCOP; stdout JSON only."""
import argparse
import json
from pathlib import Path
import sys
from comms_save_probe import decode_save
from parse_comms_archive import build_archive


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--save', type=Path, required=True)
    p.add_argument('--owner', type=int)
    args = p.parse_args()
    try:
        report, registry = decode_save(args.save)
        archive = build_archive(report, registry, args.owner)
        json.dump(archive, sys.stdout, ensure_ascii=True, separators=(',', ':'))
        return 0
    except Exception as exc:
        print(f'COMMS04: {exc}', file=sys.stderr)
        return 1

if __name__ == '__main__':
    raise SystemExit(main())
