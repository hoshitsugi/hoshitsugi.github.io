#!/usr/bin/env python3

"""Build the flat Hoshitsugi APT repository from released Debian packages."""

from __future__ import annotations

import argparse
import bz2
import email.utils
import gzip
import hashlib
import json
import lzma
import os
from collections import OrderedDict
from datetime import datetime, timezone
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
from urllib.parse import urlparse


REQUIRED_CONTROL_FIELDS = ("Package", "Name", "Version", "Architecture", "Description")
REPOSITORY_ICON_SIZES = {
    "CydiaIcon.png": (64, 64),
    "CydiaIcon@2x.png": (128, 128),
    "CydiaIcon@3x.png": (192, 192),
}


class RepositoryError(RuntimeError):
    pass


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, required=True)
    parser.add_argument("--input", type=Path, required=True, help="Directory containing one package-id directory per package")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--state", type=Path, help="Release state written by download-latest-releases.py")
    parser.add_argument("--date", help="Override the Release date with an ISO-8601 timestamp")
    return parser.parse_args()


def load_json(path: Path) -> dict:
    try:
        with path.open("r", encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, json.JSONDecodeError) as error:
        raise RepositoryError(f"Could not read JSON from {path}: {error}") from error


def require_string(value: object, label: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryError(f"{label} must be a non-empty string")
    return value.strip()


def validate_config(config: dict) -> tuple[dict, list[dict]]:
    repository = config.get("repository")
    packages = config.get("packages")
    if not isinstance(repository, dict):
        raise RepositoryError("config.repository must be an object")
    if not isinstance(packages, list) or not packages:
        raise RepositoryError("config.packages must be a non-empty array")

    for key in ("origin", "label", "suite", "codename", "version", "description", "baseUrl", "homepage"):
        require_string(repository.get(key), f"config.repository.{key}")
    base_url = repository["baseUrl"]
    parsed_base_url = urlparse(base_url)
    if parsed_base_url.scheme != "https" or not parsed_base_url.netloc:
        raise RepositoryError("config.repository.baseUrl must be an HTTPS URL")
    if base_url.endswith("/"):
        raise RepositoryError("config.repository.baseUrl must not end with a slash")
    architectures = repository.get("architectures")
    if not isinstance(architectures, list) or not architectures or not all(isinstance(item, str) and item for item in architectures):
        raise RepositoryError("config.repository.architectures must be a non-empty string array")
    icons = repository.get("icons")
    if not isinstance(icons, dict) or set(icons) != set(REPOSITORY_ICON_SIZES):
        raise RepositoryError("config.repository.icons must define the three CydiaIcon files")

    seen_ids: set[str] = set()
    for index, package in enumerate(packages):
        if not isinstance(package, dict):
            raise RepositoryError(f"config.packages[{index}] must be an object")
        package_id = require_string(package.get("id"), f"config.packages[{index}].id")
        if package_id in seen_ids:
            raise RepositoryError(f"Duplicate package id: {package_id}")
        seen_ids.add(package_id)
        for key in ("releaseRepository", "title", "summary", "accentColor", "projectUrl", "sourceUrl", "license", "compatibilityNote"):
            require_string(package.get(key), f"package {package_id}.{key}")
        if package["releaseRepository"].count("/") != 1:
            raise RepositoryError(f"package {package_id}.releaseRepository must use owner/name form")
        for key in ("projectUrl", "sourceUrl"):
            parsed_url = urlparse(package[key])
            if parsed_url.scheme != "https" or not parsed_url.netloc:
                raise RepositoryError(f"package {package_id}.{key} must be an HTTPS URL")
        compatibility = package.get("compatibility")
        if not isinstance(compatibility, list) or not compatibility:
            raise RepositoryError(f"package {package_id}.compatibility must be a non-empty array")
        for row in compatibility:
            if not isinstance(row, dict):
                raise RepositoryError(f"package {package_id}.compatibility rows must be objects")
            require_string(row.get("title"), f"package {package_id}.compatibility.title")
            require_string(row.get("text"), f"package {package_id}.compatibility.text")

    return repository, packages


def run(command: list[str], *, capture: bool = False) -> subprocess.CompletedProcess[str]:
    try:
        return subprocess.run(
            command,
            check=True,
            text=True,
            stdout=subprocess.PIPE if capture else None,
            stderr=subprocess.PIPE if capture else None,
        )
    except FileNotFoundError as error:
        raise RepositoryError(f"Required command not found: {command[0]}") from error
    except subprocess.CalledProcessError as error:
        details = (error.stderr or error.stdout or "").strip()
        suffix = f": {details}" if details else ""
        raise RepositoryError(f"Command failed ({' '.join(command)}){suffix}") from error


def parse_control(text: str) -> OrderedDict[str, str]:
    fields: OrderedDict[str, str] = OrderedDict()
    current_key: str | None = None
    for line in text.splitlines():
        if line.startswith((" ", "\t")):
            if current_key is None:
                raise RepositoryError("Malformed continuation line in package control data")
            fields[current_key] += "\n" + line
            continue
        if not line:
            continue
        if ":" not in line:
            raise RepositoryError(f"Malformed package control line: {line}")
        key, value = line.split(":", 1)
        current_key = key
        fields[key] = value.lstrip()
    return fields


def serialize_control(fields: OrderedDict[str, str]) -> str:
    lines: list[str] = []
    for key, value in fields.items():
        value_lines = value.splitlines() or [""]
        lines.append(f"{key}: {value_lines[0]}")
        for continuation in value_lines[1:]:
            lines.append(continuation if continuation.startswith((" ", "\t")) else f" {continuation}")
    return "\n".join(lines)


def hash_file(path: Path) -> dict[str, str]:
    digests = {
        "MD5sum": hashlib.md5(),
        "SHA1": hashlib.sha1(),
        "SHA256": hashlib.sha256(),
        "SHA512": hashlib.sha512(),
    }
    with path.open("rb") as handle:
        while chunk := handle.read(1024 * 1024):
            for digest in digests.values():
                digest.update(chunk)
    return {name: digest.hexdigest() for name, digest in digests.items()}


def png_dimensions(path: Path) -> tuple[int, int]:
    try:
        with path.open("rb") as handle:
            header = handle.read(24)
    except OSError as error:
        raise RepositoryError(f"Could not read PNG {path}: {error}") from error
    if len(header) != 24 or header[:8] != b"\x89PNG\r\n\x1a\n" or header[12:16] != b"IHDR":
        raise RepositoryError(f"Not a valid PNG file: {path}")
    return struct.unpack(">II", header[16:24])


def safe_replace_directory(output: Path) -> None:
    resolved = output.resolve()
    if resolved.name != "repo" or resolved == Path(resolved.anchor) or resolved == Path.cwd().resolve():
        raise RepositoryError(f"Refusing to replace unsafe output directory: {resolved}")
    if output.exists():
        shutil.rmtree(output)
    output.mkdir(parents=True)


def is_newer(candidate: str, current: str) -> bool:
    result = subprocess.run(["dpkg", "--compare-versions", candidate, "gt", current], check=False)
    return result.returncode == 0


def parse_date(value: str) -> datetime:
    normalized = value.strip().replace("Z", "+00:00")
    try:
        parsed = datetime.fromisoformat(normalized)
    except ValueError as error:
        raise RepositoryError(f"Invalid ISO-8601 date: {value}") from error
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def build_depiction(package: dict, metadata: dict, icon_url: str, release_state: dict | None) -> dict:
    views: list[dict] = [
        {
            "class": "DepictionImageView",
            "URL": icon_url,
            "width": 96,
            "height": 96,
            "cornerRadius": 22,
            "alignment": 1,
            "xPadding": 8,
        },
        {
            "class": "DepictionHeaderView",
            "title": package["title"],
            "alignment": 1,
            "useBoldText": True,
        },
        {
            "class": "DepictionMarkdownView",
            "markdown": package["summary"],
        },
        {
            "class": "DepictionSubheaderView",
            "title": "Package",
            "useBoldText": True,
        },
        {
            "class": "DepictionTableTextView",
            "title": "Version",
            "text": metadata["Version"],
        },
        {
            "class": "DepictionTableTextView",
            "title": "Architecture",
            "text": metadata["Architecture"],
        },
        {
            "class": "DepictionTableTextView",
            "title": "License",
            "text": package["license"],
        },
    ]
    if release_state and release_state.get("publishedAt"):
        published = parse_date(release_state["publishedAt"])
        views.append(
            {
                "class": "DepictionTableTextView",
                "title": "Released",
                "text": published.date().isoformat(),
            }
        )
    views.append(
        {
            "class": "DepictionSubheaderView",
            "title": "Compatibility",
            "useBoldText": True,
        }
    )
    for row in package["compatibility"]:
        views.append(
            {
                "class": "DepictionTableTextView",
                "title": row["title"],
                "text": row["text"],
            }
        )
    views.extend(
        [
            {
                "class": "DepictionMarkdownView",
                "markdown": package["compatibilityNote"],
            },
            {
                "class": "DepictionSubheaderView",
                "title": "Links",
                "useBoldText": True,
            },
            {
                "class": "DepictionTableButtonView",
                "title": "Project details",
                "action": package["projectUrl"],
                "openExternal": 1,
            },
            {
                "class": "DepictionTableButtonView",
                "title": "Source code",
                "action": package["sourceUrl"],
                "openExternal": 1,
            },
        ]
    )
    if release_state and release_state.get("htmlUrl"):
        views.append(
            {
                "class": "DepictionTableButtonView",
                "title": "Release notes",
                "action": release_state["htmlUrl"],
                "openExternal": 1,
            }
        )

    tabs = [
        {
            "class": "DepictionStackView",
            "tabname": "Details",
            "views": views,
        }
    ]
    release_body = release_state.get("body", "").strip() if release_state else ""
    if release_body:
        tabs.append(
            {
                "class": "DepictionStackView",
                "tabname": "Changelog",
                "views": [
                    {
                        "class": "DepictionHeaderView",
                        "title": f"Version {metadata['Version']}",
                        "useBoldText": True,
                    },
                    {
                        "class": "DepictionMarkdownView",
                        "markdown": release_body,
                    },
                ],
            }
        )

    return {
        "minVersion": "0.4",
        "class": "DepictionTabView",
        "tintColor": package["accentColor"],
        "tabs": tabs,
    }


def extract_package_icon(deb: Path, icon_value: str, destination: Path, temp_root: Path) -> None:
    parsed = urlparse(icon_value)
    if parsed.scheme != "file" or not parsed.path.startswith("/"):
        raise RepositoryError(f"Package {deb.name} must provide an absolute file:// Icon field")
    extract_root = temp_root / deb.stem
    run(["dpkg-deb", "--extract", str(deb), str(extract_root)])
    source = extract_root / parsed.path.lstrip("/")
    if not source.is_file():
        raise RepositoryError(f"Package icon declared by {deb.name} was not found: {parsed.path}")
    width, height = png_dimensions(source)
    if width != height or width < 128:
        raise RepositoryError(f"Package icon in {deb.name} must be a square PNG of at least 128 px")
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, destination)


def write_release(repository: dict, output: Path, release_date: datetime) -> None:
    index_names = ("Packages", "Packages.bz2", "Packages.gz", "Packages.xz")
    rows = [
        f"Origin: {repository['origin']}",
        f"Label: {repository['label']}",
        f"Suite: {repository['suite']}",
        f"Codename: {repository['codename']}",
        f"Version: {repository['version']}",
        f"Architectures: {' '.join(repository['architectures'])}",
        f"Description: {repository['description']}",
        f"Date: {email.utils.format_datetime(release_date, usegmt=True)}",
    ]
    for label, algorithm in (("MD5Sum", "md5"), ("SHA1", "sha1"), ("SHA256", "sha256"), ("SHA512", "sha512")):
        rows.append(f"{label}:")
        for name in index_names:
            data = (output / name).read_bytes()
            digest = hashlib.new(algorithm, data).hexdigest()
            rows.append(f" {digest} {len(data):16d} {name}")
    (output / "Release").write_text("\n".join(rows) + "\n", encoding="utf-8", newline="\n")


def main() -> int:
    args = parse_args()
    config_path = args.config.resolve()
    input_dir = args.input.resolve()
    output_dir = args.output.resolve()
    config = load_json(config_path)
    repository, package_configs = validate_config(config)
    package_by_id = {package["id"]: package for package in package_configs}

    state = load_json(args.state.resolve()) if args.state else {}
    state_packages = state.get("packages", {}) if isinstance(state, dict) else {}
    if not isinstance(state_packages, dict):
        raise RepositoryError("release state packages must be an object")

    records: list[dict] = []
    newest: dict[str, dict] = {}
    input_mtimes: list[float] = []
    for package_id in package_by_id:
        package_input = input_dir / package_id
        debs = sorted(package_input.glob("*.deb")) if package_input.is_dir() else []
        if not debs:
            raise RepositoryError(f"No .deb asset found for {package_id} in {package_input}")
        for deb in debs:
            input_mtimes.append(deb.stat().st_mtime)
            fields = parse_control(run(["dpkg-deb", "--field", str(deb)], capture=True).stdout)
            missing = [field for field in REQUIRED_CONTROL_FIELDS if not fields.get(field)]
            if missing:
                raise RepositoryError(f"{deb.name} is missing control fields: {', '.join(missing)}")
            if fields["Package"] != package_id:
                raise RepositoryError(f"{deb.name} contains {fields['Package']}, expected {package_id}")
            if fields["Architecture"] not in repository["architectures"]:
                raise RepositoryError(f"Unsupported architecture in {deb.name}: {fields['Architecture']}")
            icon_value = fields.get("Icon", "")
            if not icon_value:
                raise RepositoryError(f"{deb.name} has no Icon field")
            record = {"deb": deb, "fields": fields, "icon": icon_value}
            records.append(record)
            current = newest.get(package_id)
            if current is None or is_newer(fields["Version"], current["fields"]["Version"]):
                newest[package_id] = record

    if set(newest) != set(package_by_id):
        raise RepositoryError("Input packages do not match the configured package set")

    safe_replace_directory(output_dir)
    (output_dir / "pool").mkdir()
    (output_dir / "depictions").mkdir()
    (output_dir / "assets" / "packages").mkdir(parents=True)

    config_dir = config_path.parent
    for output_name, source_name in repository["icons"].items():
        source = (config_dir / source_name).resolve()
        expected_size = REPOSITORY_ICON_SIZES[output_name]
        if png_dimensions(source) != expected_size:
            raise RepositoryError(f"{source} must be {expected_size[0]}x{expected_size[1]} px")
        shutil.copyfile(source, output_dir / output_name)

    base_url = repository["baseUrl"]
    package_entries: list[str] = []
    with tempfile.TemporaryDirectory(prefix="hoshitsugi-repo-") as temp_name:
        temp_root = Path(temp_name)
        for record in sorted(records, key=lambda item: (item["fields"]["Package"], item["fields"]["Version"], item["deb"].name)):
            package_id = record["fields"]["Package"]
            pool_dir = output_dir / "pool" / package_id
            pool_dir.mkdir(parents=True, exist_ok=True)
            destination = pool_dir / record["deb"].name
            if destination.exists():
                raise RepositoryError(f"Duplicate package asset name: {destination.name}")
            shutil.copyfile(record["deb"], destination)

            fields = OrderedDict(record["fields"])
            relative_filename = destination.relative_to(output_dir).as_posix()
            fields["Filename"] = relative_filename
            fields["Size"] = str(destination.stat().st_size)
            for field, digest in hash_file(destination).items():
                fields[field] = digest
            fields["Icon"] = f"{base_url}/assets/packages/{package_id}.png"
            fields["SileoDepiction"] = f"{base_url}/depictions/{package_id}.json"
            package_entries.append(serialize_control(fields))

        for package_id, record in newest.items():
            icon_destination = output_dir / "assets" / "packages" / f"{package_id}.png"
            extract_package_icon(record["deb"], record["icon"], icon_destination, temp_root)
            depiction = build_depiction(
                package_by_id[package_id],
                record["fields"],
                f"{base_url}/assets/packages/{package_id}.png",
                state_packages.get(package_id),
            )
            depiction_path = output_dir / "depictions" / f"{package_id}.json"
            depiction_path.write_text(
                json.dumps(depiction, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
                newline="\n",
            )

    packages_data = ("\n\n".join(package_entries) + "\n").encode("utf-8")
    (output_dir / "Packages").write_bytes(packages_data)
    (output_dir / "Packages.gz").write_bytes(gzip.compress(packages_data, compresslevel=9, mtime=0))
    (output_dir / "Packages.bz2").write_bytes(bz2.compress(packages_data, compresslevel=9))
    (output_dir / "Packages.xz").write_bytes(lzma.compress(packages_data, format=lzma.FORMAT_XZ, preset=9))

    if args.date:
        release_date = parse_date(args.date)
    elif state.get("releaseDate"):
        release_date = parse_date(state["releaseDate"])
    else:
        release_date = datetime.fromtimestamp(max(input_mtimes), tz=timezone.utc)
    write_release(repository, output_dir, release_date)

    index_template = (config_dir / "index.html").read_text(encoding="utf-8")
    source_url = f"{base_url}/"
    (output_dir / "index.html").write_text(
        index_template.replace("{{SOURCE_URL}}", source_url),
        encoding="utf-8",
        newline="\n",
    )

    print(f"Built {len(records)} package entries in {output_dir}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except RepositoryError as error:
        print(f"error: {error}", file=sys.stderr)
        raise SystemExit(1)
