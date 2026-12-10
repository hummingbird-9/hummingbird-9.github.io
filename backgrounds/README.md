# Backgrounds

Background-specific assets and code are organized by type.

- `moving/` contains the shared moving-background controller and a separate folder for every moving preset.
- `moving/flurry/` contains Flurry's WebGL renderer, stylesheet, and license.
- `moving/snowing-lake/` contains the Snowing Lake image, animation code, and stylesheet.
- `image/` contains all still-image presets directly, without separate space or landscape folders.
- `image/image-backgrounds.css` contains shared still-image presentation rules.
- `gradient/` contains gradient preset styles and animation.
- `flat/` contains flat, paper, and plain background styles.

The site-wide appearance settings, saved-preference migrations, and settings controls remain in `../global-utils.js` because they are shared with the rest of the site. Image files are moved without resizing or recompression.
