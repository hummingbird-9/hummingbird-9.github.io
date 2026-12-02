#!/usr/bin/env python3
"""Generate the site's 32:9 macOS-inspired liquid-glass PNG colorways."""
from pathlib import Path
import argparse
import numpy as np
from PIL import Image

GRADIENTS = {
    'classic':    [0.32,0.32,0.29,0.30,0.32,0.34,0.36,0.38,0.40,0.42,0.33],
    'forest':     [0.25,0.25,0.26,0.28,0.32,0.36,0.40,0.44,0.47,0.50,0.27],
    'midnight':   [0.60,0.60,0.61,0.63,0.66,0.69,0.73,0.77,0.80,0.84,0.62],
    'slate':      [0.55,0.55,0.56,0.58,0.60,0.62,0.65,0.67,0.70,0.73,0.56],
    'sunrise':    [0.94,0.95,0.97,1.00,1.03,1.06,1.08,0.94,0.90,0.97,0.94],
    'ocean':      [0.46,0.46,0.47,0.49,0.52,0.55,0.58,0.60,0.63,0.66,0.48],
    'charcoal':   [0.57,0.57,0.58,0.60,0.62,0.64,0.67,0.69,0.72,0.75,0.58],
    'lavender':   [0.70,0.70,0.72,0.74,0.77,0.80,0.84,0.87,0.90,0.94,0.72],
    'sand':       [0.07,0.08,0.09,0.10,0.12,0.14,0.12,0.04,-0.02,0.02,0.07],
    'green-blue': [0.29,0.29,0.33,0.38,0.43,0.49,0.54,0.58,0.62,0.65,0.30],
}
HUE_KNOTS = np.array([0.0,0.25,0.40,0.45,0.50,0.55,0.60,0.65,0.72,0.85,1.0], dtype=np.float32)
FLATS = {
    'solid-black': None, 'solid-dark-gray': None, 'solid-gray': None,
    'solid-red':0.995, 'solid-orange':0.075, 'solid-yellow':0.145,
    'solid-green':0.345, 'solid-blue':0.60, 'solid-purple':0.765,
    'solid-pink':0.91, 'paper':0.105, 'plain':None, 'custom':0.59,
}

def match_outer_edges(arr: np.ndarray, width: int = 112) -> np.ndarray:
    out = arr.astype(np.float32, copy=True)
    common = (out[:, 0, :] + out[:, -1, :]) * 0.5
    for i in range(width):
        t = i / max(1, width - 1)
        t = t * t * (3 - 2 * t)
        out[:, i, :] = common * (1 - t) + out[:, i, :] * t
        out[:, -1 - i, :] = common * (1 - t) + out[:, -1 - i, :] * t
    out[:, 0, :] = common
    out[:, -1, :] = common
    return np.clip(out, 0, 255).astype(np.uint8)

def hsv_to_rgb(hsv: np.ndarray) -> np.ndarray:
    return np.asarray(Image.fromarray(np.uint8(np.clip(hsv, 0, 255)), mode='HSV').convert('RGB'))

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', required=True)
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    master = Image.open(args.source).convert('RGB').resize((2560, 720), Image.Resampling.LANCZOS)
    source_rgb = np.asarray(master, dtype=np.float32)
    shifted = np.roll(source_rgb, source_rgb.shape[1] // 2, axis=1)
    width = source_rgb.shape[1]
    blend_width = 220
    x = np.arange(width, dtype=np.float32)
    u = np.clip((x - (width / 2 - blend_width / 2)) / blend_width, 0, 1)
    u = u * u * (3 - 2 * u)
    seam_base = shifted * (1 - u[None, :, None]) + source_rgb * u[None, :, None]
    base_rgb = match_outer_edges(seam_base)
    hsv = np.asarray(Image.fromarray(base_rgb, mode='RGB').convert('HSV'), dtype=np.float32)
    hue, saturation, value = hsv[:, :, 0] / 255.0, hsv[:, :, 1] / 255.0, hsv[:, :, 2] / 255.0

    def save_gradient(name: str, target_hues: list[float]) -> None:
        pixels = hsv.copy()
        pixels[:, :, 0] = (np.interp(hue, HUE_KNOTS, np.asarray(target_hues, dtype=np.float32)) % 1.0) * 255
        scale = 0.35 if name == 'charcoal' else 0.90 if name in ('slate', 'sand') else 1.07
        cap = 0.42 if name == 'charcoal' else 1.0
        pixels[:, :, 1] = np.clip(saturation * scale * 255, 0, cap * 255)
        pixels[:, :, 2] = np.clip(value * (1.04 if name == 'charcoal' else 1.0) * 255, 0, 255)
        rgb = match_outer_edges(hsv_to_rgb(pixels))
        Image.fromarray(rgb, mode='RGB').save(output / f'{name}.png', 'PNG', compress_level=4)

    for name, palette in GRADIENTS.items():
        save_gradient(name, palette)
    for name, target_hue in FLATS.items():
        pixels = hsv.copy()
        if target_hue is None:
            scale = {'solid-black':0.0,'solid-dark-gray':0.07,'solid-gray':0.10,'plain':0.05}.get(name,0.1)
            pixels[:, :, 0] = 0.58 * 255
            pixels[:, :, 1] = np.clip(saturation * scale * 255, 0, 255)
            if name == 'solid-black':
                pixels[:, :, 2] = np.clip(value * 0.62 * 255, 0, 255)
            elif name == 'solid-dark-gray':
                pixels[:, :, 2] = np.clip((0.08 + value * 0.82) * 255, 0, 255)
            elif name == 'solid-gray':
                pixels[:, :, 2] = np.clip((0.13 + value * 0.84) * 255, 0, 255)
            elif name == 'plain':
                pixels[:, :, 2] = np.clip((0.42 + value * 0.58) * 255, 0, 255)
        else:
            pixels[:, :, 0] = target_hue * 255
            scale = 0.92 if name in ('paper', 'custom') else 1.0
            pixels[:, :, 1] = np.clip((0.22 + saturation * 0.56) * scale * 255, 0, 255)
            if name == 'paper':
                pixels[:, :, 2] = np.clip(value * 1.10 * 255, 0, 255)
        rgb = match_outer_edges(hsv_to_rgb(pixels))
        Image.fromarray(rgb, mode='RGB').save(output / f'{name}.png', 'PNG', compress_level=4)

    expected = set(GRADIENTS) | set(FLATS)
    written = {p.stem for p in output.glob('*.png')}
    if written != expected:
        raise SystemExit(f'PNG set mismatch: missing={sorted(expected-written)} extra={sorted(written-expected)}')
    for path in output.glob('*.png'):
        img = Image.open(path).convert('RGB')
        if img.size != (2560, 720):
            raise SystemExit(f'Wrong dimensions: {path.name} is {img.size}')
        px = np.asarray(img)
        if not np.array_equal(px[:, 0, :], px[:, -1, :]):
            raise SystemExit(f'Horizontal loop seam mismatch: {path.name}')
    print(f'Generated and verified {len(expected)} seamless 2560x720 PNGs (32:9).')

if __name__ == '__main__':
    main()
