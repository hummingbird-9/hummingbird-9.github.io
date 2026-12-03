#!/usr/bin/env python3
"""Create the site's subdued 32:9 Liquid Glass backgrounds from one master at 2x resolution."""
from pathlib import Path
import argparse
import numpy as np
from PIL import Image, ImageFilter

GRADIENTS = {
    "classic": ((5,17,34),(27,68,112),(192,221,252)),
    "forest": ((5,23,16),(28,86,56),(190,225,196)),
    "midnight": ((3,10,27),(23,42,85),(153,183,239)),
    "slate": ((15,22,31),(67,83,101),(205,216,227)),
    "sunrise": ((37,17,25),(133,55,70),(239,174,167)),
    "ocean": ((3,24,35),(18,88,110),(160,220,230)),
    "charcoal": ((8,11,16),(54,63,75),(193,201,212)),
    "lavender": ((24,20,38),(82,67,117),(202,190,225)),
    "sand": ((39,31,21),(132,108,73),(234,215,177)),
    "green-blue": ((4,28,24),(21,91,99),(160,214,228)),
}
FLATS = {
    "solid-black": ((2,3,5),(15,18,22),(77,84,93)),
    "solid-dark-gray": ((7,9,12),(34,40,48),(116,125,135)),
    "solid-gray": ((32,37,44),(89,98,109),(196,202,210)),
    "solid-red": ((38,9,15),(132,35,48),(232,160,167)),
    "solid-orange": ((40,19,7),(150,77,26),(237,177,111)),
    "solid-yellow": ((43,36,13),(136,115,43),(231,218,160)),
    "solid-green": ((7,27,15),(31,91,49),(175,218,172)),
    "solid-blue": ((6,20,42),(25,72,137),(164,194,242)),
    "solid-purple": ((26,15,40),(88,57,123),(203,178,229)),
    "solid-pink": ((42,19,32),(142,61,91),(230,177,198)),
    "paper": ((56,53,46),(151,143,130),(241,236,222)),
    "plain": ((17,22,29),(107,117,128),(238,242,246)),
    "custom": ((8,17,29),(53,80,110),(179,208,237)),
}

def smooth_loop_edges(arr: np.ndarray, edge: int, edge_strip: int):
    height, width = arr.shape[:2]
    common_raw = (arr[:, :edge_strip, :].mean(axis=1) +
                  arr[:, -edge_strip:, :].mean(axis=1)) * 0.5
    common_img = Image.fromarray(
        np.clip(common_raw[:, None, :], 0, 255).astype("uint8"), "RGB"
    )
    common = np.asarray(
        common_img.filter(ImageFilter.GaussianBlur(radius=44))
    ).astype(np.float32)[:, 0, :]
    for i in range(edge):
        t = i / (edge - 1)
        t = t * t * (3 - 2 * t)
        arr[:, i, :] = common * (1 - t) + arr[:, i, :] * t
        arr[:, width - 1 - i, :] = common * (1 - t) + arr[:, width - 1 - i, :] * t
    arr[:, 0, :] = common
    arr[:, -1, :] = common
    return arr

def colorize(t: np.ndarray, stops):
    a, b, c = [np.array(v, dtype=np.float32) for v in stops]
    out = np.empty((*t.shape, 3), dtype=np.float32)
    low = t <= 0.58
    out[low] = a + (b - a) * (t[low] / 0.58)[:, None]
    out[~low] = b + (c - b) * ((t[~low] - 0.58) / 0.42)[:, None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)

    master = Image.open(args.source).convert("RGB")
    width, height = master.size
    target_height = round(width * 9 / 32)
    top = max(0, (height - target_height) // 2)
    master = master.crop((0, top, width, top + target_height))
    master = master.resize((5120, 1440), Image.Resampling.LANCZOS)
    arr = np.asarray(master).astype(np.float32)
    height, width = arr.shape[:2]

    # Add only a tiny amount of organic surface ripple, not extra colored bands.
    x = np.arange(width, dtype=np.float32)[None, :]
    y = np.arange(height, dtype=np.float32)[:, None]
    ripple = (2.20 * np.sin(2*np.pi*x/620 + 0.35*np.sin(2*np.pi*x/1820)) +
              0.96 * np.sin(2*np.pi*x/274 + 2*np.pi*y/1040))
    region = np.exp(-((y - height*0.64) / (height*0.33)) ** 2)
    y_map = np.clip(y + ripple*region, 0, height-1)
    y0 = np.floor(y_map).astype(np.int32)
    y1 = np.minimum(y0 + 1, height - 1)
    frac = y_map - y0
    cols = np.broadcast_to(np.arange(width)[None, :], (height, width))
    arr = (arr[np.broadcast_to(y0, (height,width)), cols] *
           (1 - np.broadcast_to(frac, (height,width)))[:, :, None] +
           arr[np.broadcast_to(y1, (height,width)), cols] *
           np.broadcast_to(frac, (height,width))[:, :, None])
    edge, edge_strip = 420, 144
    arr = smooth_loop_edges(arr, edge, edge_strip)

    luma = 0.2126*arr[:,:,0] + 0.7152*arr[:,:,1] + 0.0722*arr[:,:,2]
    tone = np.clip((luma - 12.0) / (206.0 - 12.0), 0, 1) ** 0.88
    tone = np.clip(tone * 1.025, 0, 1)

    palettes = {**GRADIENTS, **FLATS}
    for name, stops in palettes.items():
        image = colorize(tone, stops)
        image = image.filter(ImageFilter.UnsharpMask(radius=2.4, percent=32, threshold=7))
        pixels = np.asarray(image).copy()
        a = pixels[:, :edge_strip].mean(axis=1).astype(np.float32)
        b = pixels[:, -edge_strip:].mean(axis=1).astype(np.float32)
        seam_img = Image.fromarray(
            np.clip(((a+b)*0.5)[:,None,:],0,255).astype("uint8"), "RGB"
        )
        seam = np.asarray(seam_img.filter(ImageFilter.GaussianBlur(radius=44))).astype(np.float32)[:,0,:]
        for i in range(edge):
            u = i/(edge-1)
            u = u*u*(3-2*u)
            pixels[:,i] = np.clip(seam*(1-u)+pixels[:,i]*u,0,255).astype(np.uint8)
            pixels[:,-1-i] = np.clip(seam*(1-u)+pixels[:,-1-i]*u,0,255).astype(np.uint8)
        pixels[:,0] = np.clip(seam,0,255).astype(np.uint8)
        pixels[:,-1] = pixels[:,0]
        path = output / f"{name}.png"
        Image.fromarray(pixels, "RGB").save(path, "PNG", compress_level=3)
        check = np.asarray(Image.open(path).convert("RGB"))
        if check.shape != (1440,5120,3):
            raise SystemExit(f"Bad image dimensions: {path.name}: {check.shape}")
        if not np.array_equal(check[:,0], check[:,-1]):
            raise SystemExit(f"Loop edges do not match: {path.name}")

    expected = set(palettes)
    actual = {p.stem for p in output.glob("*.png")}
    if actual != expected:
        raise SystemExit(f"PNG set mismatch: missing={expected-actual}, extra={actual-expected}")
    print(f"Generated and verified {len(expected)} 5120x1440 PNGs (32:9).")

if __name__ == "__main__":
    main()
