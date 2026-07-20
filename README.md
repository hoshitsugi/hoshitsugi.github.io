# hoshitsugi.github.io

Source for the Hoshitsugi website.

- `/` introduces Hoshitsugi and lists public projects.
- `/projects/ios-nfcf/` documents the NFC-F project for iOS.
- `/repo/` is the APT repository used by Sileo.

The site uses plain HTML, CSS, JavaScript and a vendored Three.js module. It has no build step or runtime CDN dependency.

```sh
python -m http.server 4173
node scripts/check-site.mjs
```

Open `http://127.0.0.1:4173/` after starting the server.

## APT repository

Repository settings and depiction copy live in `repo-source/config.json`. The public `repo/` directory is generated from the latest `.deb` assets published in the two package repositories.

`.github/workflows/publish-apt-repository.yml` checks GitHub Releases every six hours and can also be run manually. It updates `Packages`, compressed indexes, `Release`, package icons, Native Depictions and the package pool only when the release assets change.

```sh
python3 scripts/build-apt-repository.py \
  --config repo-source/config.json \
  --input .repo-input \
  --output repo
python3 scripts/verify-apt-repository.py \
  --config repo-source/config.json \
  --repo repo
```

The input directory contains one subdirectory per package id. A repository signing key is optional; when the `APT_REPOSITORY_GPG_PRIVATE_KEY` Actions secret is present, the publish workflow also writes `Release.gpg` and `InRelease`.

Site code is licensed under [Apache License 2.0](LICENSE). The bundled Three.js module retains its [MIT license](assets/vendor/three/LICENSE).
