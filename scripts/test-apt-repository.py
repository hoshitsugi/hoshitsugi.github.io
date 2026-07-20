#!/usr/bin/env python3

"""Build a temporary two-package repository and verify the generated output."""

from __future__ import annotations

import json
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
import zlib


ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "repo-source" / "config.json"
BUILDER = ROOT / "scripts" / "build-apt-repository.py"
VERIFIER = ROOT / "scripts" / "verify-apt-repository.py"


def write_png(path: Path, width: int, height: int, color: tuple[int, int, int, int]) -> None:
    def chunk(name: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data) & 0xFFFFFFFF)

    pixel = bytes(color)
    raw = b"".join(b"\x00" + pixel * width for _ in range(height))
    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


def build_deb(package: dict, output: Path, stage_root: Path) -> None:
    package_id = package["id"]
    stage = stage_root / package_id
    control_dir = stage / "DEBIAN"
    icon_path = f"/var/jb/usr/share/{package_id}/PackageIcon.png"
    package_icon = stage / icon_path.lstrip("/")
    control_dir.mkdir(parents=True)
    write_png(package_icon, 256, 256, (20, 160, 205, 255))
    (control_dir / "control").write_text(
        "\n".join(
            [
                f"Package: {package_id}",
                f"Name: {package['title']}",
                "Version: 0.1.0",
                "Architecture: iphoneos-arm64",
                f"Description: Test package for {package_id}.",
                "Maintainer: Hoshitsugi contributors",
                "Section: Tweaks",
                f"Icon: file://{icon_path}",
                "",
            ]
        ),
        encoding="utf-8",
        newline="\n",
    )
    output.parent.mkdir(parents=True)
    subprocess.run(["dpkg-deb", "--build", "--root-owner-group", str(stage), str(output)], check=True, capture_output=True)


def main() -> int:
    config = json.loads(CONFIG.read_text(encoding="utf-8"))
    with tempfile.TemporaryDirectory(prefix="hoshitsugi-repo-test-") as temp_name:
        temp = Path(temp_name)
        source = temp / "repo-source"
        assets = source / "assets"
        source.mkdir()
        shutil.copyfile(CONFIG, source / "config.json")
        shutil.copyfile(ROOT / "repo-source" / "index.html", source / "index.html")
        for name, size in {
            "CydiaIcon.png": 64,
            "CydiaIcon@2x.png": 128,
            "CydiaIcon@3x.png": 192,
        }.items():
            write_png(assets / name, size, size, (8, 10, 14, 255))

        inputs = temp / "input"
        stages = temp / "stages"
        for package in config["packages"]:
            filename = f"{package['id']}_0.1.0_iphoneos-arm64.deb"
            build_deb(package, inputs / package["id"] / filename, stages)

        state = {
            "releaseDate": "2026-07-19T09:00:00Z",
            "packages": {
                package["id"]: {
                    "publishedAt": "2026-07-19T09:00:00Z",
                    "htmlUrl": f"https://github.com/{package['releaseRepository']}/releases/tag/v0.1.0",
                    "body": "Initial test release.",
                }
                for package in config["packages"]
            },
        }
        state_path = temp / "state.json"
        state_path.write_text(json.dumps(state), encoding="utf-8")
        output = temp / "repo"
        subprocess.run(
            [
                sys.executable,
                str(BUILDER),
                "--config",
                str(source / "config.json"),
                "--input",
                str(inputs),
                "--output",
                str(output),
                "--state",
                str(state_path),
            ],
            check=True,
        )
        subprocess.run(
            [
                sys.executable,
                str(VERIFIER),
                "--config",
                str(source / "config.json"),
                "--repo",
                str(output),
            ],
            check=True,
        )
        if "Date: Sun, 19 Jul 2026 09:00:00 GMT" not in (output / "Release").read_text(encoding="utf-8"):
            raise RuntimeError("Release date is not deterministic")
        for package in config["packages"]:
            depiction = json.loads((output / "depictions" / f"{package['id']}.json").read_text(encoding="utf-8"))
            if [tab["tabname"] for tab in depiction["tabs"]] != ["Details", "Changelog"]:
                raise RuntimeError(f"Depiction tabs are incorrect for {package['id']}")

    print("Repository builder test passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
