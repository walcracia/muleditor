#!/usr/bin/env python3
"""Reproduce complete, renamed OFL webfonts from the pinned upstream TTFs.

Install requirements.txt into an isolated environment, download the source
files from the URLs below, then run with --source-dir pointing outside Git.
This script never subsets glyphs or edits outlines. No network access occurs.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib.metadata
import json
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.ttLib.woff2 import WOFF2FlavorData


ROOT = Path(__file__).resolve().parent
TOOLS = {"fonttools": "4.69.1", "Brotli": "1.2.1"}
ADDITIONAL_LICENSES = [{
    "file": "sotyr/Cormorant-OFL.txt",
    "source_url": "https://github.com/CatharsisFonts/Cormorant/blob/de7fc8d316e2cbd1ab5e0fd8629e0bf560c565a5/OFL.txt",
    "source_commit": "de7fc8d316e2cbd1ab5e0fd8629e0bf560c565a5",
    "sha256": "60700d351cac4650c51f3f9db318d2a420f8b45052dba2715eb5fec41f0f6956",
    "reason": "Sotyr upstream credits Cormorant for Latin, digits and half-width punctuation",
}]
FONTS = [
    {
        "source_file": "LXGWWenKai-Regular.ttf",
        "source_url": "https://github.com/lxgw/LxgwWenKai/releases/download/v1.530/LXGWWenKai-Regular.ttf",
        "source_sha256": "2d73eea94ad808999d90c0000c239a84a33b09d4bc6ab6c5b8bbf1eda8a7fc8b",
        "source_commit": "4becfb4d5cf0c92cfdb60a6e9b504bda43315325",
        "source_version": "v1.530",
        "output_file": "wenkai/MulEditorWenKai-Regular.woff2",
        "family": "MulEditor WenKai",
        "subfamily": "Regular",
        "postscript": "MulEditorWenKai-Regular",
        "license_file": "wenkai/OFL.txt",
        "license_url": "https://github.com/lxgw/LxgwWenKai/blob/4becfb4d5cf0c92cfdb60a6e9b504bda43315325/OFL.txt",
    },
    {
        "source_file": "LXGWWenKai-Medium.ttf",
        "source_url": "https://github.com/lxgw/LxgwWenKai/releases/download/v1.530/LXGWWenKai-Medium.ttf",
        "source_sha256": "f4b8a34d1f838fe411540cb7c97b1c384ac9738a876c4104500bc42508b2312a",
        "source_commit": "4becfb4d5cf0c92cfdb60a6e9b504bda43315325",
        "source_version": "v1.530",
        "output_file": "wenkai/MulEditorWenKai-Medium.woff2",
        "family": "MulEditor WenKai",
        "subfamily": "Medium",
        "postscript": "MulEditorWenKai-Medium",
        "license_file": "wenkai/OFL.txt",
        "license_url": "https://github.com/lxgw/LxgwWenKai/blob/4becfb4d5cf0c92cfdb60a6e9b504bda43315325/OFL.txt",
    },
    {
        "source_file": "SotyrFangsong-Regular.ttf",
        "source_url": "https://github.com/Hulenkius/sotyr/releases/download/v0.23-beta/SotyrFangsong-Regular.ttf",
        "source_sha256": "598bbcbe0e800049a89ecc5c787e4a7608d23be76f4cce3608e1f57fbdb61c49",
        "source_commit": "c2ca2cb8b4ac4d9b4e02e57f65bf119b2d3b4b63",
        "source_version": "v0.23-beta",
        "output_file": "sotyr/MulEditorFangsong-Regular.woff2",
        "family": "MulEditor Fangsong",
        "subfamily": "Regular",
        "postscript": "MulEditorFangsong-Regular",
        "license_file": "sotyr/OFL.txt",
        "license_url": "https://github.com/Hulenkius/sotyr/blob/c2ca2cb8b4ac4d9b4e02e57f65bf119b2d3b4b63/OFL.txt",
    },
]


def sha256(path: Path) -> str:
    return hashlib.file_digest(path.open("rb"), "sha256").hexdigest()


def names(font: TTFont) -> dict[str, list[str]]:
    result: dict[str, list[str]] = {}
    for record in font["name"].names:
        key = str(record.nameID)
        value = record.toUnicode()
        if value not in result.setdefault(key, []):
            result[key].append(value)
    return result


def gb2312_hanzi() -> set[int]:
    result = set()
    for lead in range(0xA1, 0xF8):
        for trail in range(0xA1, 0xFF):
            try:
                char = bytes((lead, trail)).decode("gb2312")
            except UnicodeDecodeError:
                continue
            if "\u4e00" <= char <= "\u9fff":
                result.add(ord(char))
    assert len(result) == 6763
    return result


def metadata(font: TTFont) -> dict:
    cmap = font.getBestCmap()
    simplified_sample = "汉马龙书门风云爱国体学语广万东乐车后发台里网为这说对实动从无时来见听线点数问题编辑"  # Coverage probe, not a linguistic completeness claim.
    required = gb2312_hanzi()
    return {
        "names": names(font),
        "weight_class": font["OS/2"].usWeightClass,
        "os2_fs_selection": font["OS/2"].fsSelection,
        "head_mac_style": font["head"].macStyle,
        "glyph_count": len(font.getGlyphOrder()),
        "unicode_cmap_count": len(cmap),
        "gb2312_hanzi_present": len(required.intersection(cmap)),
        "gb2312_hanzi_total": len(required),
        "simplified_sample_present": "".join(c for c in simplified_sample if ord(c) in cmap),
        "simplified_sample_missing": "".join(c for c in simplified_sample if ord(c) not in cmap),
    }


def rename(font: TTFont, spec: dict) -> None:
    full_name = f"{spec['family']} {spec['subfamily']}"
    replacements = {
        1: spec["family"],
        2: spec["subfamily"],
        3: f"{full_name};{spec['source_version']};MulEditor webfont",
        4: full_name,
        6: spec["postscript"],
        16: spec["family"],
        17: spec["subfamily"],
        18: full_name,
        21: spec["family"],
        22: spec["subfamily"],
        25: spec["postscript"].replace("-", ""),
    }
    table = font["name"]
    for record in list(table.names):
        if record.nameID in replacements:
            table.setName(replacements[record.nameID], record.nameID, record.platformID, record.platEncID, record.langID)
    for name_id in (1, 2, 3, 4, 6, 16, 17):
        table.setName(replacements[name_id], name_id, 3, 1, 0x409)
    # Renaming invalidates an existing digital signature, if an upstream adds one.
    if "DSIG" in font:
        del font["DSIG"]


def verify_preservation(original: TTFont, webfont: TTFont) -> None:
    assert original.getGlyphOrder() == webfont.getGlyphOrder(), "Glyph order changed"
    assert original.getBestCmap() == webfont.getBestCmap(), "Character mappings changed"
    assert names(original).get("0") == names(webfont).get("0"), "Copyright changed"
    assert names(original).get("13") == names(webfont).get("13"), "License changed"
    assert original["head"].created == webfont["head"].created, "Creation timestamp changed"
    assert original["head"].modified == webfont["head"].modified, "Modification timestamp changed"
    for record in webfont["name"].names:
        if record.nameID in {1, 2, 3, 4, 6, 16, 17, 18, 21, 22, 25}:
            assert not any(old in record.toUnicode() for old in ("LXGW", "霞鹜", "霞鶩", "落霞孤鹜", "落霞孤鶩", "Sotyr", "仲春")), "Original name remains in font identity"
    # WOFF2 null transforms preserve the exact glyf/loca bytes, including all
    # contours, composite transforms and hinting programs, without slow Python
    # triplet reconstruction. Compare every non-name/non-container table.
    allowed_changes = {"GlyphOrder", "name", "head", "DSIG"}
    for tag in set(original.keys()).difference(allowed_changes):
        assert original.getTableData(tag) == webfont.getTableData(tag), f"Table changed: {tag}"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, help="Directory containing the three original TTFs")
    parser.add_argument("--verify-only", action="store_true", help="Check committed assets against manifest.json")
    parser.add_argument("--font", choices=[f["postscript"] for f in FONTS], help="Convert/validate only one font, for parallel work")
    parser.add_argument("--reuse-existing", action="store_true", help="Validate an already converted file rather than converting it again")
    parser.add_argument("--collect-manifest", action="store_true", help="Collect three verified per-font records from --source-dir")
    args = parser.parse_args()
    for package, version in TOOLS.items():
        assert importlib.metadata.version(package) == version, f"Install {package}=={version}"
    if args.verify_only:
        manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
        for license_item in manifest["additional_licenses"]:
            assert sha256(ROOT / license_item["file"]) == license_item["sha256"]
        for item in manifest["fonts"]:
            assert sha256(ROOT / item["output_file"]) == item["output_sha256"]
            assert sha256(ROOT / item["license_file"]) == item["license_sha256"]
            with TTFont(ROOT / item["output_file"], recalcTimestamp=False) as font:
                assert metadata(font) == item["output_metadata"]
            print(f"Verified {item['output_file']}", flush=True)
        return
    if args.source_dir is None:
        parser.error("--source-dir is required when converting")
    results = []
    selected = [f for f in FONTS if args.font is None or f["postscript"] == args.font]
    if args.collect_manifest:
        for spec in FONTS:
            item = json.loads((args.source_dir / (spec["postscript"] + ".metadata.json")).read_text(encoding="utf-8"))
            assert item["source_sha256"] == spec["source_sha256"]
            assert sha256(ROOT / item["output_file"]) == item["output_sha256"]
            results.append(item)
        selected = []
    for spec in selected:
        source_path = args.source_dir / spec["source_file"]
        assert sha256(source_path) == spec["source_sha256"], f"Unexpected source: {source_path}"
        output_path = ROOT / spec["output_file"]
        print(f"Converting {spec['source_file']}", flush=True)
        with TTFont(source_path, recalcTimestamp=False, recalcBBoxes=False) as font:
            original_metadata = metadata(font)
            if not args.reuse_existing:
                rename(font, spec)
                font.flavor = "woff2"
                font.flavorData = WOFF2FlavorData(transformedTables=set())
                # WOFF2 handles its table order; skip another compression pass.
                font.save(output_path, reorderTables=None)
        with TTFont(source_path, recalcTimestamp=False, recalcBBoxes=False) as original, TTFont(output_path, recalcTimestamp=False, recalcBBoxes=False) as result:
            assert result["name"].getDebugName(1) == spec["family"]
            assert result["name"].getDebugName(2) == spec["subfamily"]
            assert result["name"].getDebugName(6) == spec["postscript"]
            verify_preservation(original, result)
            output_metadata = metadata(result)
        item = {
            **spec,
            "source_size": source_path.stat().st_size,
            "source_metadata": original_metadata,
            "output_sha256": sha256(output_path),
            "output_size": output_path.stat().st_size,
            "output_metadata": output_metadata,
            "license_sha256": sha256(ROOT / spec["license_file"]),
            "validation": "Full glyph order, Unicode cmap, copyright and license preserved; every non-name/non-container table (including glyf/loca outlines, components and hinting) byte-identical",
        }
        results.append(item)
        (args.source_dir / (spec["postscript"] + ".metadata.json")).write_text(json.dumps(item, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        print(f"Saved {spec['output_file']}: {output_path.stat().st_size:,} bytes", flush=True)
    if args.font is not None:
        return
    for license_item in ADDITIONAL_LICENSES:
        assert sha256(ROOT / license_item["file"]) == license_item["sha256"]
    manifest = {"tools": TOOLS, "font_license": "SIL Open Font License 1.1", "subsetting": False, "woff2_transformed_tables": [], "additional_licenses": ADDITIONAL_LICENSES, "fonts": results}
    (ROOT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
