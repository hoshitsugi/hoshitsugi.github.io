#!/usr/bin/env python3

"""Verify generated APT indexes, package files, icons, and Sileo depictions."""

from __future__ import annotations

import argparse
import bz2
import gzip
import hashlib
import importlib.util
import json
import lzma
from pathlib import Path
import subprocess
import sys


class VerificationError(RuntimeError):
    pass


def load_builder():
    path = Path(__file__).with_name("build-apt-repository.py")
    spec = importlib.util.spec_from_file_location("hoshitsugi_repository_builder", path)
    if spec is None or spec.loader is None:
        raise VerificationError(f"Could not load {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, required=True)
    parser.add_argument("--repo", type=Path, required=True)
    return parser.parse_args()


def parse_release_hashes(text: str) -> dict[str, dict[str, tuple[str, int]]]:
    sections: dict[str, dict[str, tuple[str, int]]] = {}
    current: str | None = None
    for line in text.splitlines():
        if line in {"MD5Sum:", "SHA1:", "SHA256:", "SHA512:"}:
            current = line[:-1]
            sections[current] = {}
            continue
        if current and line.startswith(" "):
            parts = line.split()
            if len(parts) != 3:
                raise VerificationError(f"Malformed {current} row in Release: {line}")
            digest, size, name = parts
            sections[current][name] = (digest, int(size))
        elif line and not line.startswith(" "):
            current = None
    return sections


def verify_depiction(path: Path, package_id: str) -> None:
    try:
        depiction = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise VerificationError(f"Could not read depiction for {package_id}: {error}") from error
    if depiction.get("minVersion") != "0.4" or depiction.get("class") != "DepictionTabView":
        raise VerificationError(f"Depiction root is invalid for {package_id}")
    tabs = depiction.get("tabs")
    if not isinstance(tabs, list) or not tabs:
        raise VerificationError(f"Depiction has no tabs for {package_id}")
    for tab in tabs:
        if not isinstance(tab, dict) or tab.get("class") != "DepictionStackView" or not tab.get("tabname") or not isinstance(tab.get("views"), list):
            raise VerificationError(f"Depiction tab is invalid for {package_id}")
        if any(not isinstance(view, dict) or not view.get("class") for view in tab["views"]):
            raise VerificationError(f"Depiction view is invalid for {package_id}")


def main() -> int:
    args = parse_args()
    builder = load_builder()
    config = builder.load_json(args.config.resolve())
    repository, packages = builder.validate_config(config)
    repo = args.repo.resolve()
    if not repo.is_dir():
        raise VerificationError(f"Repository directory does not exist: {repo}")

    packages_path = repo / "Packages"
    try:
        packages_data = packages_path.read_bytes()
    except OSError as error:
        raise VerificationError(f"Could not read {packages_path}: {error}") from error
    compressed = {
        "Packages.gz": gzip.decompress,
        "Packages.bz2": bz2.decompress,
        "Packages.xz": lzma.decompress,
    }
    for name, decompress in compressed.items():
        try:
            restored = decompress((repo / name).read_bytes())
        except (OSError, EOFError, gzip.BadGzipFile, lzma.LZMAError) as error:
            raise VerificationError(f"Could not decompress {name}: {error}") from error
        if restored != packages_data:
            raise VerificationError(f"{name} does not contain the current Packages index")

    release_path = repo / "Release"
    try:
        release_text = release_path.read_text(encoding="utf-8")
    except OSError as error:
        raise VerificationError(f"Could not read {release_path}: {error}") from error
    expected_headers = {
        "Origin": repository["origin"],
        "Label": repository["label"],
        "Suite": repository["suite"],
        "Codename": repository["codename"],
        "Version": repository["version"],
        "Architectures": " ".join(repository["architectures"]),
        "Description": repository["description"],
    }
    for key, value in expected_headers.items():
        if f"{key}: {value}\n" not in release_text:
            raise VerificationError(f"Release is missing {key}: {value}")
    release_hashes = parse_release_hashes(release_text)
    algorithms = {"MD5Sum": "md5", "SHA1": "sha1", "SHA256": "sha256", "SHA512": "sha512"}
    for section, algorithm in algorithms.items():
        if section not in release_hashes:
            raise VerificationError(f"Release is missing the {section} section")
        for name in ("Packages", "Packages.bz2", "Packages.gz", "Packages.xz"):
            data = (repo / name).read_bytes()
            expected = (hashlib.new(algorithm, data).hexdigest(), len(data))
            if release_hashes[section].get(name) != expected:
                raise VerificationError(f"Release {section} is incorrect for {name}")

    paragraphs = [paragraph for paragraph in packages_data.decode("utf-8").strip().split("\n\n") if paragraph]
    records = [builder.parse_control(paragraph) for paragraph in paragraphs]
    configured_ids = {package["id"] for package in packages}
    indexed_ids = {record.get("Package") for record in records}
    if indexed_ids != configured_ids:
        raise VerificationError(f"Packages index contains {sorted(indexed_ids)}, expected {sorted(configured_ids)}")

    base_url = repository["baseUrl"]
    for record in records:
        package_id = record["Package"]
        filename = record.get("Filename", "")
        relative_path = Path(filename)
        if not filename or relative_path.is_absolute() or ".." in relative_path.parts or relative_path.parts[0] != "pool":
            raise VerificationError(f"Unsafe Filename for {package_id}: {filename}")
        deb = (repo / relative_path).resolve()
        if repo not in deb.parents or not deb.is_file():
            raise VerificationError(f"Missing package asset for {package_id}: {filename}")
        digests = builder.hash_file(deb)
        if record.get("Size") != str(deb.stat().st_size):
            raise VerificationError(f"Incorrect Size for {filename}")
        for field, digest in digests.items():
            if record.get(field) != digest:
                raise VerificationError(f"Incorrect {field} for {filename}")
        try:
            installed_id = subprocess.run(
                ["dpkg-deb", "--field", str(deb), "Package"],
                check=True,
                text=True,
                capture_output=True,
            ).stdout.strip()
        except (FileNotFoundError, subprocess.CalledProcessError) as error:
            raise VerificationError(f"Could not inspect {filename}: {error}") from error
        if installed_id != package_id:
            raise VerificationError(f"{filename} installs {installed_id}, expected {package_id}")
        expected_icon = f"{base_url}/assets/packages/{package_id}.png"
        expected_depiction = f"{base_url}/depictions/{package_id}.json"
        if record.get("Icon") != expected_icon or record.get("SileoDepiction") != expected_depiction:
            raise VerificationError(f"Hosted metadata URLs are incorrect for {package_id}")

        package_icon = repo / "assets" / "packages" / f"{package_id}.png"
        width, height = builder.png_dimensions(package_icon)
        if width != height or width < 128:
            raise VerificationError(f"Package icon is too small for {package_id}")
        verify_depiction(repo / "depictions" / f"{package_id}.json", package_id)

    for name, size in builder.REPOSITORY_ICON_SIZES.items():
        if builder.png_dimensions(repo / name) != size:
            raise VerificationError(f"{name} has the wrong dimensions")
    index = (repo / "index.html").read_text(encoding="utf-8")
    source_url = f"{base_url}/"
    if source_url not in index or f"sileo://source/{source_url}" not in index:
        raise VerificationError("Repository index does not contain the source URL and Sileo link")

    pool_debs = set((repo / "pool").rglob("*.deb"))
    indexed_debs = {(repo / Path(record["Filename"])).resolve() for record in records}
    if {path.resolve() for path in pool_debs} != indexed_debs:
        raise VerificationError("The pool contains unindexed .deb files")

    print(f"Repository verification passed: {len(records)} package entries, {len(configured_ids)} package ids.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except RuntimeError as error:
        print(f"error: {error}", file=sys.stderr)
        raise SystemExit(1)
