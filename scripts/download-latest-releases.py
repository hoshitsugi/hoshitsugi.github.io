#!/usr/bin/env python3

"""Download the latest .deb release assets configured for the Hoshitsugi repository."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import urllib.error
import urllib.request


MISSING_RELEASE_EXIT = 4


class DownloadError(RuntimeError):
    pass


class MissingRelease(DownloadError):
    pass


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    return parser.parse_args()


def request(url: str, *, accept: str = "application/vnd.github+json") -> urllib.response.addinfourl:
    headers = {
        "Accept": accept,
        "User-Agent": "hoshitsugi-apt-repository-builder",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    token = os.environ.get("GH_TOKEN", "").strip()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=60)


def get_latest_release(repository: str) -> dict:
    url = f"https://api.github.com/repos/{repository}/releases/latest"
    try:
        with request(url) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        if error.code == 404:
            raise MissingRelease(f"{repository} does not have a published GitHub Release") from error
        raise DownloadError(f"GitHub returned HTTP {error.code} for {repository}") from error
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
        raise DownloadError(f"Could not read the latest release for {repository}: {error}") from error


def download_asset(asset: dict, destination: Path) -> dict:
    name = asset.get("name")
    url = asset.get("browser_download_url")
    if not isinstance(name, str) or Path(name).name != name or not name.endswith(".deb"):
        raise DownloadError("Release asset has an invalid .deb filename")
    if not isinstance(url, str) or not url.startswith("https://"):
        raise DownloadError(f"Release asset {name} has no HTTPS download URL")

    digest = hashlib.sha256()
    try:
        with request(url, accept="application/octet-stream") as response, destination.open("wb") as output:
            while chunk := response.read(1024 * 1024):
                output.write(chunk)
                digest.update(chunk)
    except (OSError, urllib.error.URLError, TimeoutError) as error:
        raise DownloadError(f"Could not download {name}: {error}") from error

    actual_digest = f"sha256:{digest.hexdigest()}"
    expected_digest = asset.get("digest")
    if isinstance(expected_digest, str) and expected_digest.startswith("sha256:") and expected_digest != actual_digest:
        raise DownloadError(f"SHA-256 mismatch for {name}")
    return {
        "name": name,
        "size": destination.stat().st_size,
        "sha256": actual_digest.removeprefix("sha256:"),
    }


def main() -> int:
    args = parse_args()
    try:
        config = json.loads(args.config.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise DownloadError(f"Could not read {args.config}: {error}") from error
    packages = config.get("packages")
    if not isinstance(packages, list) or not packages:
        raise DownloadError("config.packages must be a non-empty array")

    output = args.output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    release_dates: list[datetime] = []
    release_state: dict[str, dict] = {}
    with tempfile.TemporaryDirectory(prefix="hoshitsugi-releases-", dir=output.parent) as temp_name:
        temp = Path(temp_name)
        for package in packages:
            package_id = package.get("id")
            repository = package.get("releaseRepository")
            if not isinstance(package_id, str) or not package_id or not isinstance(repository, str) or repository.count("/") != 1:
                raise DownloadError("Each package needs id and releaseRepository fields")
            release = get_latest_release(repository)
            assets = [asset for asset in release.get("assets", []) if isinstance(asset.get("name"), str) and asset["name"].endswith(".deb")]
            if not assets:
                raise MissingRelease(f"The latest {repository} release has no .deb asset")

            package_dir = temp / package_id
            package_dir.mkdir()
            downloaded = [download_asset(asset, package_dir / asset["name"]) for asset in assets]
            published_at = release.get("published_at")
            if not isinstance(published_at, str):
                raise DownloadError(f"The latest {repository} release has no publication date")
            parsed_date = datetime.fromisoformat(published_at.replace("Z", "+00:00")).astimezone(timezone.utc)
            release_dates.append(parsed_date)
            release_state[package_id] = {
                "repository": repository,
                "tag": release.get("tag_name", ""),
                "publishedAt": published_at,
                "htmlUrl": release.get("html_url", ""),
                "body": release.get("body", "") or "",
                "assets": downloaded,
            }

        state = {
            "releaseDate": max(release_dates).isoformat().replace("+00:00", "Z"),
            "packages": release_state,
        }
        (temp / "state.json").write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if output.exists():
            shutil.rmtree(output)
        shutil.move(str(temp), str(output))

    print(f"Downloaded releases for {len(packages)} packages to {output}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except MissingRelease as error:
        print(f"not ready: {error}", file=sys.stderr)
        raise SystemExit(MISSING_RELEASE_EXIT)
    except DownloadError as error:
        print(f"error: {error}", file=sys.stderr)
        raise SystemExit(1)
