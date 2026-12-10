"""Resize one licensed photograph; no compositing or image generation."""
from pathlib import Path
from PIL import Image, ImageOps
root = Path(__file__).resolve().parents[1]
source = root / 'artwork/pexels/lam-dong-coffee-30658837.jpg'
image = ImageOps.exif_transpose(Image.open(source)).convert('RGB')
image = ImageOps.fit(image, (1536, 1024), method=Image.Resampling.LANCZOS)
image.save(root / 'assets/arofine-hero-lam-dong.webp', 'WEBP', quality=90, method=6)
