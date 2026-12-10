"""Deterministic photo collage. No generative models, inpainting or synthetic objects."""
from pathlib import Path
from PIL import Image, ImageOps, ImageEnhance
import json
import hashlib

root = Path(__file__).resolve().parents[1]
manifest_path = root / 'data/pexels-hero-sources.json'
manifest = json.loads(manifest_path.read_text())
width, height, gutter = 1536, 1024, 8
panel = (width - 2 * gutter) // 3
canvas = Image.new('RGB', (width, height), '#F1F0EA')
for index, entry in enumerate(manifest['entries']):
    path = root / entry['localFile']
    assert hashlib.sha256(path.read_bytes()).hexdigest() == entry['sha256']
    photo = Image.open(path).convert('RGB')
    photo = ImageOps.fit(photo, (panel, height), method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
    photo = ImageEnhance.Color(photo).enhance(0.97)
    canvas.paste(photo, (index * (panel + gutter), 0))
canvas.save(root / 'artwork/arofine-hero-pexels-collage.jpg', quality=95, subsampling=0)
output = root / 'assets/arofine-hero-pexels.webp'
canvas.save(output, quality=89, method=6)
manifest.update({'width': width, 'height': height, 'output': 'assets/arofine-hero-pexels.webp',
    'outputSha256': hashlib.sha256(output.read_bytes()).hexdigest(),
    'processing': {'layout': 'three adjacent photo panels', 'gutterPx': gutter, 'resampling': 'Lanczos',
                   'saturationMultiplier': 0.97, 'webpQuality': 89, 'generativeFill': False}})
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
print(f'{output.name}: {width}x{height}, {output.stat().st_size} bytes')
