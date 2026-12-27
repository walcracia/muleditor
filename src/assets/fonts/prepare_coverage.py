"""Build the additional OFL faces and exact coverage used by the editor and HTML export.

Python dependencies are pinned in requirements.txt. This is an offline asset maintenance
tool, not part of the application build. Run with --verify-only to check committed files.
"""
from __future__ import annotations

import argparse
from hashlib import file_digest
from hashlib import sha256
import importlib.metadata
import json
from pathlib import Path
from zipfile import ZipFile

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.woff2 import WOFF2FlavorData
from prepare_webfonts import ROOT, TOOLS, gb2312_hanzi, rename

CJK = "https://raw.githubusercontent.com/notofonts/noto-cjk/f8d157532fbfaeda587e826d4cd5b21a49186f7c"
GOOGLE = "https://raw.githubusercontent.com/google/fonts/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl"
PLAN = "https://github.com/Fitzgerald-Porthmouth-Koenigsegg/Plangothic_Project"
PLAN_REV = "51485203670f18b6f5fa40913ffcde55027ddcb1"
ARCHIVE = "Plangothic-Web-V2.9.5795.zip"
ZIP_SHA = "e6e33c7238768d825cf811d13733384b4a0d50386da0ef2e098018d6ca81a7cb"

# Exact ranges for Unified_Ideograph in Unicode 17.0.0 PropList.txt.
# https://www.unicode.org/Public/17.0.0/ucd/PropList.txt
# SHA256 130dcddcaadaf071008bdfce1e7743e04fdfbc910886f017d9f9ac931d8c64dd
HAN_RANGES = [(0x3400, 0x4DBF), (0x4E00, 0x9FFF), (0xFA0E, 0xFA0F),
              (0xFA11, 0xFA11), (0xFA13, 0xFA14), (0xFA1F, 0xFA1F),
              (0xFA21, 0xFA21), (0xFA23, 0xFA24), (0xFA27, 0xFA29),
              (0x20000, 0x2A6DF), (0x2A700, 0x2B81D), (0x2B820, 0x2CEAD),
              (0x2CEB0, 0x2EBE0), (0x2EBF0, 0x2EE5D), (0x30000, 0x3134A),
              (0x31350, 0x33479)]
HAN = {c for lo, hi in HAN_RANGES for c in range(lo, hi + 1)}
CJK_LICENSE = "noto/CJK-OFL.txt"
SYMBOLS_LICENSE = "noto/NotoSansSymbols-OFL.txt"
# id, location, upstream sha256, destination, local license, upstream license
SOURCES = [
    ("notoSans", f"{CJK}/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf",
     "2c76254f6fc379fddfce0a7e84fb5385bb135d3e399294f6eeb6680d0365b74b",
     "noto/NotoSansCJKsc-Regular.woff2", CJK_LICENSE, f"{CJK}/Sans/LICENSE"),
    ("notoSerif", f"{CJK}/Serif/OTF/SimplifiedChinese/NotoSerifCJKsc-Regular.otf",
     "2a2eae2628df83556c54018c41e20fa532c1b862c5256ae8b3f23feb918d12ca",
     "noto/NotoSerifCJKsc-Regular.woff2", CJK_LICENSE, f"{CJK}/Serif/LICENSE"),
    ("symbols", f"{GOOGLE}/notosanssymbols/NotoSansSymbols%5Bwght%5D.ttf",
     "f7e7e04b4a24b6c78893d50cbfd2b2f6cae49617ab047bfef668d252adb128f7",
     "noto/NotoSansSymbols.woff2", SYMBOLS_LICENSE, f"{GOOGLE}/notosanssymbols/OFL.txt"),
    ("symbols2", f"{GOOGLE}/notosanssymbols2/NotoSansSymbols2-Regular.ttf",
     "7d5fb73b7ca67a6798101741f5d280a3d016a56a197afcd4199dbb57b4b82a21",
     "noto/NotoSansSymbols2-Regular.woff2", SYMBOLS_LICENSE, f"{GOOGLE}/notosanssymbols2/OFL.txt"),
    ("math", f"{GOOGLE}/notosansmath/NotoSansMath-Regular.ttf",
     "3f495fe933c06786e4d5f6d86b8ee70b6753a68ee3b9d87528726de0f6e2c47d",
     "noto/NotoSansMath-Regular.woff2", "noto/NotoSansMath-OFL.txt", f"{GOOGLE}/notosansmath/OFL.txt"),
    ("emoji", f"{GOOGLE}/notoemoji/NotoEmoji%5Bwght%5D.ttf",
     "de6c18832938afc99caf132b39d6a30a19bac7f2e812e28db2535b4608d27551",
     "noto/NotoEmoji.woff2", "noto/NotoEmoji-OFL.txt", f"{GOOGLE}/notoemoji/OFL.txt"),
    *[(f"han{i}", f"{PLAN}/releases/download/V2.9.5795/{ARCHIVE}#PlangothicP{i}-Regular.woff2",
       sha, f"han/MulEditorHan{i}-Regular.woff2", "han/OFL.txt",
       f"{PLAN}/blob/{PLAN_REV}/LICENSE-OFL.txt") for i, sha in [
          (1, "073fb3aeb6e5b5f03252281a41699e8cbf702be4e83e09eb1646979782aaf27b"),
          (2, "168f0055c771f10a8bff636139abc02d3f06fe696b0725fbc17a50c7b4879863")]]
]


def sha(path):
    with path.open("rb") as stream:
        return file_digest(stream, "sha256").hexdigest()


def intervals(points):
    # CSS unicode-range and the export lookup use the exact same mapping.
    parts = []
    for c in sorted(points):
        if c - 1 in points:
            continue
        end = c
        while end + 1 in points:
            end += 1
        parts.append(f"U+{c:X}" + (f"-{end:X}" if end > c else ""))
    return ",".join(parts)


def convert(key, source, dest):
    with TTFont(source, recalcTimestamp=False, recalcBBoxes=False) as font:
        if key.startswith("han"):
            # Upstream includes unrelated custom mappings and malformed groups above
            # U+10FFFF. Rebuild cmap with only standard B–J and compatibility characters.
            points = {cp for cp in font.getBestCmap() if cp >= 0x20000 and
                      (cp in HAN or 0x2F800 <= cp <= 0x2FA1D)}
            opts = subset.Options()
            opts.name_IDs = ["*"]
            opts.name_languages = ["*"]
            opts.name_legacy = True
            opts.recalc_timestamp = False
            opts.drop_tables += ["FFTM"]
            worker = subset.Subsetter(options=opts)
            worker.populate(unicodes=points)
            worker.subset(font)
            number = key[-1]
            rename(font, {"family": f"MulEditor Han {number}", "subfamily": "Regular",
                          "source_version": "V2.9.5795", "postscript": dest.stem})
        # Noto sources have no Reserved Font Names. Preserve original CFF, names,
        # OpenType tables and copyright, changing only the WOFF2 container.
        font.flavor = "woff2"
        font.flavorData = WOFF2FlavorData(transformedTables=set())
        font.save(dest, reorderTables=None)
    with TTFont(source, lazy=True) as before, TTFont(dest, lazy=True) as after:
        for name_id in (0, 13, 14):
            assert before["name"].getDebugName(name_id) == after["name"].getDebugName(name_id)
        if key.startswith("han"):
            assert set(after.getBestCmap()) == points
            assert all("Plangothic" not in n.toUnicode() and "遍黑" not in n.toUnicode()
                       for n in after["name"].names if n.nameID in (1, 2, 3, 4, 6, 16, 17, 18, 21, 22, 25))
        else:
            for tag in before.reader.keys():
                if tag not in {"head", "DSIG"}:
                    assert before.reader[tag] == after.reader[tag], f"Changed table {tag}"
            assert before.getBestCmap() == after.getBestCmap()


def main():
    from urllib.parse import unquote
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--source-dir", type=Path)
    group.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    assert all(importlib.metadata.version(k) == v for k, v in TOOLS.items())
    results = []
    paths = {"wenkai": "wenkai/MulEditorWenKai-Regular.woff2", "sotyr": "sotyr/MulEditorFangsong-Regular.woff2"}
    for key, url, original_sha, path, license_path, license_url in SOURCES:
        dest = ROOT / path
        if args.source_dir:
            filename = unquote(url.rsplit("/", 1)[-1])
            if "#" in filename:
                archive, filename = filename.split("#")
                assert sha(args.source_dir / archive) == ZIP_SHA
                with ZipFile(args.source_dir / archive) as z:
                    (args.source_dir / filename).write_bytes(z.read(f"{Path(archive).stem}/{filename}"))
            source = args.source_dir / filename
            assert sha(source) == original_sha, f"Wrong font: {filename}"
            print("Preparing", key, flush=True)
            convert(key, source, dest)
        paths[key] = path
        with TTFont(dest, lazy=True) as f:
            results.append(dict(id=key, source_url=url, source_sha256=original_sha,
                                output_file=path, output_sha256=sha(dest), output_size=dest.stat().st_size,
                                license_file=license_path, license_url=license_url, license_sha256=sha(ROOT / license_path),
                                name=f["name"].getDebugName(1), version=f["name"].getDebugName(5),
                                copyright=f["name"].getDebugName(0), mappings=len(f.getBestCmap()),
                                han_count=len(HAN.intersection(f.getBestCmap())),
                                gb2312_hanzi=len(gb2312_hanzi().intersection(f.getBestCmap()))))
    maps = {}
    for key, path in paths.items():
        with TTFont(ROOT / path, lazy=True) as f:
            maps[key] = set(f.getBestCmap())
    with TTFont(ROOT / "wenkai/MulEditorWenKai-Medium.woff2", lazy=True) as f:
        assert maps["wenkai"] == set(f.getBestCmap())
    all_points = set().union(*maps.values())
    # Exclude private-use areas, control codes and noncharacters from the public count.
    usable = {c for c in all_points if c >= 0x20 and not (0x7F <= c <= 0x9F or 0xD800 <= c <= 0xF8FF
              or 0xFDD0 <= c <= 0xFDEF or c >= 0xF0000 or c % 65536 >= 65534)}
    summary = dict(unicode="17.0.0", mapped_unicode=len(usable), unified_ideographs=len(usable & HAN),
                   unified_total=len(HAN), missing_unified=[f"U+{cp:X}" for cp in sorted(HAN - usable)])
    print(summary, flush=True)
    ranges = {key: intervals(cps) for key, cps in maps.items()}
    ranges_hash = sha256((json.dumps(ranges, indent=2) + "\n").encode("utf-8")).hexdigest()
    data = {"coverage-manifest.json": {"tools": TOOLS, "summary": summary, "ranges_sha256": ranges_hash, "fonts": results},
            "ranges.json": ranges}
    for name, value in data.items():
        path = ROOT / name
        if args.verify_only:
            assert json.loads(path.read_text(encoding="utf-8")) == value, f"Stale or changed: {name}"
        else:
            path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
