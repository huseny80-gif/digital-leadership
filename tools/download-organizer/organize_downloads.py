#!/usr/bin/env python3
"""Download file organizer.

Sorts the files in a folder (default: ~/Downloads) into category subfolders
by extension. It only previews by default; pass --apply to move files.
Every applied run writes an undo log, and --undo reverses the latest run.

Usage:
    python organize_downloads.py                 # preview only
    python organize_downloads.py --apply         # move files
    python organize_downloads.py --undo          # reverse the last run
    python organize_downloads.py --path D:/Inbox --apply
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from datetime import datetime
from pathlib import Path

CATEGORIES: dict[str, set[str]] = {
    "Images": {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg", ".heic", ".ico", ".tiff"},
    "Videos": {".mp4", ".mkv", ".mov", ".avi", ".webm", ".wmv", ".flv", ".m4v"},
    "Audio": {".mp3", ".wav", ".flac", ".aac", ".ogg", ".m4a", ".wma", ".opus"},
    "PDFs": {".pdf"},
    "Documents": {".doc", ".docx", ".odt", ".rtf", ".txt", ".md", ".epub"},
    "Spreadsheets": {".xls", ".xlsx", ".ods", ".csv", ".tsv"},
    "Presentations": {".ppt", ".pptx", ".odp", ".key"},
    "Archives": {".zip", ".rar", ".7z", ".tar", ".gz", ".bz2", ".xz", ".tgz"},
    "Installers": {".exe", ".msi", ".dmg", ".pkg", ".deb", ".rpm", ".apk", ".appimage"},
    "Code": {".py", ".js", ".ts", ".html", ".css", ".json", ".xml", ".yml", ".yaml", ".sh", ".ipynb", ".sql"},
    "Fonts": {".ttf", ".otf", ".woff", ".woff2"},
}
OTHER = "Other"
# Downloads still in progress: never touch these.
SKIP_SUFFIXES = {".crdownload", ".part", ".partial", ".download", ".tmp"}
UNDO_LOG = ".organizer_undo.json"

EXT_TO_CATEGORY = {ext: cat for cat, exts in CATEGORIES.items() for ext in exts}
MANAGED_DIRS = set(CATEGORIES) | {OTHER}


def category_for(path: Path) -> str:
    return EXT_TO_CATEGORY.get(path.suffix.lower(), OTHER)


def unique_target(target: Path) -> Path:
    """Return a free path: report.pdf -> report (1).pdf if taken."""
    if not target.exists():
        return target
    n = 1
    while True:
        candidate = target.with_name(f"{target.stem} ({n}){target.suffix}")
        if not candidate.exists():
            return candidate
        n += 1


def plan_moves(root: Path) -> list[tuple[Path, Path]]:
    moves = []
    for item in sorted(root.iterdir()):
        if not item.is_file() or item.name.startswith(".") or item.name == UNDO_LOG:
            continue
        if item.suffix.lower() in SKIP_SUFFIXES:
            continue
        moves.append((item, root / category_for(item) / item.name))
    return moves


def organize(root: Path, apply: bool) -> int:
    moves = plan_moves(root)
    if not moves:
        print("Nothing to organize.")
        return 0

    log = []
    for src, dst in moves:
        if apply:
            dst.parent.mkdir(exist_ok=True)
            dst = unique_target(dst)
            shutil.move(str(src), str(dst))
            log.append({"from": str(src), "to": str(dst)})
        print(f"{'moved' if apply else 'would move'}: {src.name} -> {dst.parent.name}/{dst.name}")

    if apply:
        (root / UNDO_LOG).write_text(
            json.dumps({"time": datetime.now().isoformat(), "moves": log}, indent=2),
            encoding="utf-8",
        )
        print(f"\n{len(log)} file(s) moved. Run with --undo to reverse.")
    else:
        print(f"\n{len(moves)} file(s) would move. Run again with --apply to do it.")
    return 0


def undo(root: Path) -> int:
    log_path = root / UNDO_LOG
    if not log_path.exists():
        print("No undo log found.")
        return 1
    moves = json.loads(log_path.read_text(encoding="utf-8"))["moves"]
    for entry in reversed(moves):
        src, dst = Path(entry["to"]), Path(entry["from"])
        if src.exists():
            shutil.move(str(src), str(unique_target(dst)))
            print(f"restored: {dst.name}")
    # Remove category folders left empty.
    for name in MANAGED_DIRS:
        d = root / name
        if d.is_dir() and not any(d.iterdir()):
            d.rmdir()
    log_path.unlink()
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Sort a downloads folder into category subfolders.")
    parser.add_argument("--path", type=Path, default=Path.home() / "Downloads", help="folder to organize")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--apply", action="store_true", help="actually move files (default: preview)")
    group.add_argument("--undo", action="store_true", help="reverse the last applied run")
    args = parser.parse_args()

    root = args.path.expanduser().resolve()
    if not root.is_dir():
        print(f"Not a folder: {root}", file=sys.stderr)
        return 1
    return undo(root) if args.undo else organize(root, args.apply)


if __name__ == "__main__":
    sys.exit(main())
