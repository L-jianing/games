#!/usr/bin/env python3
"""Bundle Chengyuan Farm into a single self-contained offline HTML file."""
import base64
import os
import subprocess
import tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(ROOT, 'dist')
OUT_FILE = os.path.join(OUT_DIR, '澄园种地-离线单文件版.html')

JS_ORDER = [
    'js/icons.js',
    'js/data.js',
    'js/avatar.js',
    'js/market.js',
    'js/newspaper.js',
    'js/events.js',
    'js/scene.js',
    'js/game.js',
    'js/ui.js',
]

ASSETS = [
    ('assets/bg-spring.jpg', 1280, 76),
    ('assets/bg-summer.jpg', 1280, 76),
    ('assets/bg-autumn.jpg', 1280, 76),
    ('assets/bg-winter.jpg', 1280, 76),
    ('assets/char-f-straw.jpg', 360, 80),
    ('assets/char-f-tea.jpg', 360, 80),
    ('assets/char-f-brewer.jpg', 360, 80),
    ('assets/char-m-straw.jpg', 360, 80),
    ('assets/char-m-tea.jpg', 360, 80),
    ('assets/char-m-brewer.jpg', 360, 80),
]


def encode_image(rel_path, max_dim, quality, tmpdir):
    src = os.path.join(ROOT, rel_path)
    dst = os.path.join(tmpdir, os.path.basename(rel_path))
    try:
        subprocess.run(
            ['sips', '-Z', str(max_dim), '-s', 'format', 'jpeg', '-s', 'formatOptions', str(quality), src, '--out', dst],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        data = open(dst, 'rb').read()
    except Exception:
        data = open(src, 'rb').read()
    return 'data:image/jpeg;base64,' + base64.b64encode(data).decode('ascii')


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    asset_uris = {}
    with tempfile.TemporaryDirectory() as tmpdir:
        for rel, max_dim, q in ASSETS:
            asset_uris[rel] = encode_image(rel, max_dim, q, tmpdir)

    css_text = open(os.path.join(ROOT, 'css/style.css'), encoding='utf-8').read()
    js_chunks = []
    for rel in JS_ORDER:
        code = open(os.path.join(ROOT, rel), encoding='utf-8').read()
        for asset_rel, uri in asset_uris.items():
            code = code.replace(asset_rel, uri)
        code = code.replace('</script>', '<\\/script>')
        js_chunks.append(f'/* === {rel} === */\n{code}')

    combined_js = '\n\n'.join(js_chunks)
    icon_uri = asset_uris['assets/char-f-straw.jpg']

    html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="澄园种地" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="theme-color" content="#365c42" />
  <meta name="format-detection" content="telephone=no" />
  <link rel="apple-touch-icon" href="{icon_uri}" />
  <title>我在澄园种地实现财务自由</title>
  <style>
{css_text}
  </style>
</head>
<body data-season="spring">
  <div id="app"></div>
  <div id="toast-container" aria-live="polite"></div>
  <script>
{combined_js}
  </script>
</body>
</html>
"""
    with open(OUT_FILE, 'w', encoding='utf-8') as f:
        f.write(html)
    size_kb = os.path.getsize(OUT_FILE) / 1024
    print(f'BUILT_OFFLINE_HTML: {OUT_FILE} ({size_kb:.1f} KB)')


if __name__ == '__main__':
    main()
