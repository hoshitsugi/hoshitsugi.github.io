# hoshitsugi.github.io

Source for the Hoshitsugi website.

The site is plain HTML, CSS and JavaScript. Three.js is vendored so the deployed page has no runtime CDN dependency.

```sh
python -m http.server 4173
node scripts/check-site.mjs
```

Site code is licensed under [Apache License 2.0](LICENSE). The bundled Three.js module retains its [MIT license](assets/vendor/three/LICENSE).
