(() => {
  'use strict';

  // Keep the preference key used by the latest published site version so existing settings migrate cleanly.
  const SITE_SCRIPT_URL = document.currentScript?.src || new URL('global-utils.js', location.href).href;
  const SITE_ROOT_URL = new URL('.', SITE_SCRIPT_URL);
  const SETTINGS_KEY = 'hummingbird_site_preferences_v1';
  const LEGACY_SETTINGS_KEY = 'hummingbird-site-settings-v2';
  const LOGO_URL = 'img/humminglogo.png';
  const DEFAULT_FAVICON = 'img/humming.png?v=20261222-favicon-pixel-bird-v3';
  const SITE_APPEARANCE_RUNTIME_KEY = 'hummingbird_site_appearance_runtime_v1';
  const SITE_APPEARANCE_CHANNEL_NAME = 'hummingbird-site-appearance-v1';
  const SLOW_DEVICE_PROMPT_KEY = 'hummingbird_slow_device_prompt_v1';
  const RUNTIME_VERSION = '20261231-perf-v2';
  const BACKGROUND_IMAGE_DB_NAME = 'hummingbird-site-background-image-v1';
  const BACKGROUND_IMAGE_STORE_NAME = 'images';
  let siteAppearanceChannel = null;
  const DEFAULTS = {
    brightness: 'normal',
    background: 'charcoal',
    backgroundStyle: 'moving',
    movingBackground: 'snowing-lake',
    eventStates: {},
    spaceBackground: 'andromeda',
    landscapeBackground: 'half-dome',
    surfaceStyle: 'glass',
    customBackground: '#ffffff',
    cornerRadius: 9,
    glassOpacity: 0,
    glassBlur: 10,
    liquidGlass: true,
    liquidGlassPreset: 'custom',
    liquidGlassTintColor: '#77a9d8',
    liquidGlassTintIntensity: 0,
    autoAccent: true,
    accent: 'green',
    customAccent: '#A1FCA7',
    fontScale: 100,
    lightweight: false,
    customContextMenu: false,
    reducedMotion: false,
    compactCards: false,
    showRecentlyPlayed: false,
    hideGameThumbnails: false,
    showExplicitWords: false,
    chatNotifications: false,
    logoClickGame: 'tetris',
    pastAccentColors: [],
    disguiseTitle: '',
    disguiseFaviconUrl: '',
    disguiseFaviconData: '',
    tabDisguiseActive: false,
    emergencyKey: 'F9',
    emergencyTemplate: 'classroom',
    disguiseOnLeave: false,
    stayDisguisedOnReturn: false
  };

  const SOLID_BACKGROUND_COLORS = {
    'solid-black': '#000000',
    'solid-dark-gray': '#303030',
    'solid-gray': '#808080',
    'solid-red': '#c62828',
    'solid-orange': '#d96b19',
    'solid-yellow': '#f2c94c',
    'solid-green': '#1f7a3c',
    'solid-blue': '#2463a6',
    'solid-purple': '#6b43a0',
    'solid-pink': '#b83280'
  };
  const GRADIENT_BACKGROUND_PRESETS = [
    'classic', 'forest', 'midnight', 'slate', 'sunrise',
    'ocean', 'charcoal', 'lavender', 'sand', 'green-blue'
  ];
  const FLAT_BACKGROUND_PRESETS = [
    'paper', 'plain', 'custom', ...Object.keys(SOLID_BACKGROUND_COLORS)
  ];
  const BUILT_IN_MOVING_BACKGROUNDS = {
    flurry: {
      id: 'flurry',
      label: 'Flurry',
      script: 'backgrounds/moving/flurry/flurry-background.js',
      stylesheet: 'backgrounds/moving/flurry/flurry.css',
      eventId: ''
    },
    'snowing-lake': {
      id: 'snowing-lake',
      label: 'Snowing Lake',
      script: 'backgrounds/moving/snowing-lake/snowing-lake.js',
      stylesheet: 'backgrounds/moving/snowing-lake/snowing-lake.css',
      eventId: ''
    }
  };

  let settings = readSettings();
  let customBackgroundImage = '';
  let customBackgroundImageIsLight = false;
  let contextMenuElement = null;
  let contextImage = null;
  let erudaLoadPromise = null;
  let erudaInitialized = false;
  let originalDocumentTitle = document.title;
  let originalFaviconHref = '';
  let isCapturingEmergencyKey = false;
  let emergencyOverlayActive = false;
  let emergencyPreviewActive = false;
  let eventsCatalog = [];
  let eventsCatalogLoaded = false;
  let eventsCatalogPromise = null;

  function readSettings() {
    let stored = {};
    let legacy = {};
    try { stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {}; } catch (_) {}
    try { legacy = JSON.parse(localStorage.getItem(LEGACY_SETTINGS_KEY) || '{}') || {}; } catch (_) {}

    // Settings from the prior v1 UI used different property names and hex accents.
    const source = { ...legacy, ...stored };
    // Existing users whose saved "original" value came from the old default move
    // to Charcoal once. The former green look remains available as Classic.
    try {
      const backgroundMigrationKey = 'hummingbird_default_charcoal_background_v1';
      if (!localStorage.getItem(backgroundMigrationKey)) {
        if (source.background === 'original' || source.background === 'gradient') {
          source.background = 'charcoal';
          localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...stored, background: 'charcoal' }));
        }
        localStorage.setItem(backgroundMigrationKey, '1');
      }
    } catch (_) {}
    // Move users who received the previous automatic Pong default to Tetris once.
    // An explicit non-default game selection is left unchanged.
    try {
      const migrationKey = 'hummingbird_logo_game_default_tetris_v2';
      if (!localStorage.getItem(migrationKey)) {
        const previousDefaultKey = 'hummingbird_logo_game_default_pong_v1';
        const hadPreviousAutomaticDefault = Boolean(localStorage.getItem(previousDefaultKey));
        if (hadPreviousAutomaticDefault && source.logoClickGame === 'pong') {
          source.logoClickGame = 'tetris';
          localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...stored, logoClickGame: 'tetris' }));
        } else if (!source.logoClickGame || source.logoClickGame === 'flappy') {
          source.logoClickGame = 'tetris';
          localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...stored, logoClickGame: 'tetris' }));
        }
        localStorage.setItem(migrationKey, '1');
      }
    } catch (_) {}
    // Disable the previous on-by-default custom context menu once; later choices are preserved.
    try {
      const contextMenuMigrationKey = 'hummingbird_custom_context_menu_default_off_v1';
      if (!localStorage.getItem(contextMenuMigrationKey)) {
        source.customContextMenu = false;
        stored.customContextMenu = false;
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...stored, customContextMenu: false }));
        localStorage.setItem(contextMenuMigrationKey, '1');
      }
    } catch (_) {}
    // Make the former untouched Charcoal + Gradient default become Flurry once.
    // Explicitly chosen non-default background presets and styles remain unchanged.
    try {
      const flurryDefaultMigrationKey = 'hummingbird_flurry_default_background_v1';
      if (!localStorage.getItem(flurryDefaultMigrationKey)) {
        if (source.backgroundStyle === 'gradient' && source.background === 'charcoal') {
          source.backgroundStyle = 'moving';
          stored.backgroundStyle = 'moving';
          localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...stored, backgroundStyle: 'moving' }));
        }
        localStorage.setItem(flurryDefaultMigrationKey, '1');
      }
    } catch (_) {}
    // Undo the accidental Bliss-default migration from the prior update.
    // Preserve other user-selected backgrounds; only revert the exact automatic Bliss selection.
    try {
      const restoreFlurryKey = 'hummingbird_flurry_default_restore_v1';
      if (!localStorage.getItem(restoreFlurryKey)) {
        const wasChangedByBlissMigration = Boolean(localStorage.getItem('hummingbird_bliss_image_background_default_v1'))
          && source.backgroundStyle === 'space'
          && source.spaceBackground === 'bliss'
          && (!source.movingBackground || source.movingBackground === 'flurry')
          && (!source.background || source.background === 'charcoal');
        if (wasChangedByBlissMigration) {
          source.backgroundStyle = 'moving';
          source.movingBackground = 'flurry';
          stored.backgroundStyle = 'moving';
          stored.movingBackground = 'flurry';
          localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...stored, backgroundStyle: 'moving', movingBackground: 'flurry' }));
        }
        localStorage.setItem(restoreFlurryKey, '1');
      }
    } catch (_) {}
    // Move the former automatic Flurry default to Snowing Lake once. Flurry remains
    // available in Settings, and other explicitly selected background styles stay as they are.
    try {
      const snowingLakeDefaultKey = 'hummingbird_snowing_lake_default_background_v1';
      if (!localStorage.getItem(snowingLakeDefaultKey)) {
        const usingMovingBackground = !source.backgroundStyle || source.backgroundStyle === 'moving';
        if (usingMovingBackground && (!source.movingBackground || source.movingBackground === 'flurry')) {
          source.movingBackground = 'snowing-lake';
          stored.movingBackground = 'snowing-lake';
          localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...stored, movingBackground: 'snowing-lake' }));
        }
        localStorage.setItem(snowingLakeDefaultKey, '1');
      }
      const snowingLakeDefaultV2Key = 'hummingbird_snowing_lake_default_background_v2';
      if (!localStorage.getItem(snowingLakeDefaultV2Key)) {
        const usingMovingBackground = !source.backgroundStyle || source.backgroundStyle === 'moving';
        if (usingMovingBackground && source.movingBackground === 'flurry') {
          source.movingBackground = 'snowing-lake';
          stored.movingBackground = 'snowing-lake';
          localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...stored, movingBackground: 'snowing-lake' }));
        }
        localStorage.setItem(snowingLakeDefaultV2Key, '1');
      }
    } catch (_) {}
    // Appearance is controlled by the selected background now; old theme values are ignored.
    const brightness = 'normal';
    let background = source.background || DEFAULTS.background;
    if (background === 'original' || background === 'gradient') background = 'classic';
    const backgroundOptions = ['classic', 'forest', 'midnight', 'slate', 'sunrise', 'ocean', 'charcoal', 'lavender', 'sand', 'green-blue', 'paper', 'custom', 'plain', ...Object.keys(SOLID_BACKGROUND_COLORS)];
    if (!backgroundOptions.includes(background)) background = DEFAULTS.background;
    const legacyAndromedaMoving = source.movingBackground === 'andromeda-rotating';
    const savedBackgroundStyle = legacyAndromedaMoving
      ? 'space'
      : (['gradient', 'flat', 'liquid', 'image', 'moving', 'space', 'landscapes'].includes(source.backgroundStyle)
        ? source.backgroundStyle
        : DEFAULTS.backgroundStyle);
    const backgroundStyle = savedBackgroundStyle === 'landscapes' ? 'space' : savedBackgroundStyle;
    const savedMovingBackground = source.movingBackground === 'snowy-lake' ? 'snowing-lake' : source.movingBackground;
    const movingBackground = typeof savedMovingBackground === 'string' && /^[a-z0-9-]+$/.test(savedMovingBackground)
      ? savedMovingBackground
      : DEFAULTS.movingBackground;
    const eventStates = source.eventStates && typeof source.eventStates === 'object' && !Array.isArray(source.eventStates)
      ? Object.fromEntries(Object.entries(source.eventStates).filter(([key, value]) => /^[a-z0-9-]+$/.test(key) && typeof value === 'boolean'))
      : {};
    const normalizedLandscapeBackground = source.landscapeBackground === 'half-dome'
      ? 'macos-half-dome' : source.landscapeBackground;
    const legacyImageBackground = source.backgroundStyle === 'landscapes'
      ? normalizedLandscapeBackground : source.spaceBackground;
    const normalizedSpaceBackground = ({
      'andromeda-edge': 'galaxy',
      'blue-rays': 'blue-aurora',
      nebula: 'pink-aurora'
    })[legacyImageBackground] || legacyImageBackground;
    const spaceBackground = legacyAndromedaMoving || normalizedSpaceBackground === 'andromeda-faceon'
      ? 'andromeda'
      : (['bliss', 'andromeda', 'galaxy', 'blue-aurora', 'pink-aurora', 'macos-half-dome', 'yosemite-lake'].includes(normalizedSpaceBackground)
        ? normalizedSpaceBackground : DEFAULTS.spaceBackground);
    const landscapeBackground = ['macos-half-dome', 'yosemite-lake'].includes(normalizedLandscapeBackground)
      ? normalizedLandscapeBackground : DEFAULTS.landscapeBackground;

    // The legacy-compatible "auto" accent value is authoritative when old and new
    // preference fields disagree. New installs default to automatic accent as well.
    const autoAccent = source.accent === 'auto'
      ? true
      : source.autoAccent === undefined
        ? DEFAULTS.autoAccent
        : source.autoAccent === true;
    let accent = source.accent ?? DEFAULTS.accent;
    let customAccent = source.customAccent || DEFAULTS.customAccent;
    if (typeof accent === 'string' && /^#[0-9a-f]{6}$/i.test(accent)) {
      customAccent = accent;
      accent = 'custom';
    }
    if (accent === 'auto' || !['green', 'blue', 'violet', 'amber', 'slate', 'custom'].includes(accent)) accent = DEFAULTS.accent;

    return {
      ...DEFAULTS,
      brightness: 'normal',
      background,
      backgroundStyle,
      movingBackground,
      eventStates,
      spaceBackground,
      landscapeBackground,
      autoAccent,
      surfaceStyle: ['glass', 'solid', 'minimal', 'flat'].includes(source.surfaceStyle)
        ? source.surfaceStyle
        : (source.liquidGlass === false || source.glass === false ? 'solid' : DEFAULTS.surfaceStyle),
      customBackground: /^#[0-9a-f]{6}$/i.test(source.customBackground || '') ? source.customBackground : DEFAULTS.customBackground,
      // Treat the old built-in 16px value as the previous default during migration.
      cornerRadius: source.cornerRadius == null || Number(source.cornerRadius) === 12 || Number(source.cornerRadius) === 16 ? DEFAULTS.cornerRadius : source.cornerRadius,
      // Migrate the previous built-in 14% default to 0%; preserve other custom values.
      glassOpacity: source.glassOpacity == null || Number(source.glassOpacity) === 14 ? DEFAULTS.glassOpacity : source.glassOpacity,
      glassBlur: source.glassBlur ?? DEFAULTS.glassBlur,
      liquidGlassPreset: ['custom', 'blue', 'teal', 'mint', 'sage', 'lemon', 'sand', 'rose', 'magenta', 'lavender', 'indigo', 'orange'].includes(source.liquidGlassPreset)
        ? source.liquidGlassPreset : DEFAULTS.liquidGlassPreset,
      liquidGlassTintColor: /^#[0-9a-f]{6}$/i.test(source.liquidGlassTintColor || '')
        ? source.liquidGlassTintColor : DEFAULTS.liquidGlassTintColor,
      liquidGlassTintIntensity: Number.isFinite(Number(source.liquidGlassTintIntensity))
        ? Math.max(0, Math.min(100, Number(source.liquidGlassTintIntensity))) : DEFAULTS.liquidGlassTintIntensity,
      liquidGlass: source.liquidGlass ?? source.glass ?? DEFAULTS.liquidGlass,
      accent,
      customAccent,
      fontScale: source.fontScale ?? DEFAULTS.fontScale,
      lightweight: source.lightweight ?? (localStorage.getItem('extreme_lightweight') === 'true'),
      customContextMenu: source.customContextMenu ?? DEFAULTS.customContextMenu,
      reducedMotion: source.reducedMotion ?? source.motion ?? DEFAULTS.reducedMotion,
      compactCards: source.compactCards ?? source.compact ?? DEFAULTS.compactCards,
      showRecentlyPlayed: source.showRecentlyPlayed === true,
      hideGameThumbnails: source.hideGameThumbnails === true,
      showExplicitWords: source.showExplicitWords === true,
      chatNotifications: source.chatNotifications === true,
      logoClickGame: ['off', 'flappy', 'dino', 'snake', 'pong', 'tetris', 'chess'].includes(source.logoClickGame) ? source.logoClickGame : DEFAULTS.logoClickGame,
      pastAccentColors: Array.isArray(source.pastAccentColors)
        ? source.pastAccentColors.filter(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)).slice(0, 10)
        : [],
      disguiseTitle: typeof source.disguiseTitle === 'string'
        ? (source.disguiseTitle === 'Google Classroom' ? 'Home - Classroom' : source.disguiseTitle.slice(0, 100)) : '',
      disguiseFaviconUrl: typeof source.disguiseFaviconUrl === 'string' ? source.disguiseFaviconUrl.slice(0, 2000) : '',
      disguiseFaviconData: typeof source.disguiseFaviconData === 'string' && source.disguiseFaviconData.startsWith('data:image/') ? source.disguiseFaviconData : '',
      tabDisguiseActive: source.tabDisguiseActive === true,
      emergencyKey: typeof source.emergencyKey === 'string' && source.emergencyKey.length <= 12 ? source.emergencyKey : DEFAULTS.emergencyKey,
      emergencyTemplate: ['classroom', 'khan', 'youtube', 'wikipedia', 'desmos', 'gmail'].includes(source.emergencyTemplate) ? source.emergencyTemplate : DEFAULTS.emergencyTemplate,
      disguiseOnLeave: source.disguiseOnLeave === true,
      stayDisguisedOnReturn: source.stayDisguisedOnReturn === true,
    };
  }

  function saveSettings() {
    try {
      const compatible = {
        ...settings,
        theme: settings.brightness,
        background: settings.background === 'classic' ? 'original' : settings.background,
        // Keep the legacy accent field compatible with older cached site scripts.
        accent: settings.autoAccent ? 'auto' : (settings.accent === 'custom' ? settings.customAccent : settings.accent),
        fontScale: String(settings.fontScale),
        compact: Boolean(settings.compactCards),
        motion: Boolean(settings.reducedMotion),
        glass: Boolean(settings.liquidGlass)
      };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(compatible));
      localStorage.setItem('system_theme_mode', settings.brightness);
      localStorage.setItem('extreme_lightweight', String(Boolean(settings.lightweight)));
      window.dispatchEvent(new CustomEvent('hummingbird-settings-updated', {
        detail: { ...settings }
      }));
    } catch (error) {
      console.warn('Could not save Hummingbird settings:', error);
    }
  }

  function openBackgroundImageDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('This browser does not support local image storage.'));
        return;
      }
      const request = indexedDB.open(BACKGROUND_IMAGE_DB_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(BACKGROUND_IMAGE_STORE_NAME)) {
          database.createObjectStore(BACKGROUND_IMAGE_STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open local image storage.'));
      request.onblocked = () => reject(new Error('Local image storage is blocked by another open tab. Close other site tabs and try again.'));
    });
  }

  async function readStoredBackgroundImage() {
    const database = await openBackgroundImageDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(BACKGROUND_IMAGE_STORE_NAME, 'readonly');
      const request = transaction.objectStore(BACKGROUND_IMAGE_STORE_NAME).get('custom');
      request.onsuccess = () => {
        const value = request.result;
        database.close();
        resolve(value instanceof Blob && value.type === 'image/png' ? value : null);
      };
      request.onerror = () => {
        database.close();
        reject(request.error || new Error('Could not read the saved PNG background.'));
      };
    });
  }

  async function storeBackgroundImage(file) {
    const database = await openBackgroundImageDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(BACKGROUND_IMAGE_STORE_NAME, 'readwrite');
      transaction.objectStore(BACKGROUND_IMAGE_STORE_NAME).put(file, 'custom');
      transaction.oncomplete = () => { database.close(); resolve(); };
      transaction.onerror = () => {
        database.close();
        reject(transaction.error || new Error('Could not save the PNG background.'));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error || new Error('Saving the PNG background was cancelled.'));
      };
    });
  }

  async function deleteStoredBackgroundImage() {
    const database = await openBackgroundImageDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(BACKGROUND_IMAGE_STORE_NAME, 'readwrite');
      transaction.objectStore(BACKGROUND_IMAGE_STORE_NAME).delete('custom');
      transaction.oncomplete = () => { database.close(); resolve(); };
      transaction.onerror = () => {
        database.close();
        reject(transaction.error || new Error('Could not remove the PNG background.'));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error || new Error('Removing the PNG background was cancelled.'));
      };
    });
  }

  async function isPngFile(file) {
    if (!file || file.size < 8) return false;
    const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    return bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 &&
      bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10;
  }


  function isMostlyBrightBackgroundImage(imageUrl) {
    return new Promise(resolve => {
      if (!imageUrl) { resolve(false); return; }
      const image = new Image();
      image.onload = () => {
        try {
          const size = 24;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const context = canvas.getContext('2d', { willReadFrequently: true });
          if (!context) { resolve(false); return; }
          context.drawImage(image, 0, 0, size, size);
          const pixels = context.getImageData(0, 0, size, size).data;
          let luminanceTotal = 0;
          let brightPixelCount = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            const alpha = pixels[i + 3] / 255;
            const linear = channel => {
              const value = channel / 255;
              return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
            };
            const luminance = 0.2126 * linear(pixels[i])
              + 0.7152 * linear(pixels[i + 1])
              + 0.0722 * linear(pixels[i + 2]);
            // Transparent pixels show the site's dark base, so they contribute no light.
            luminanceTotal += luminance * alpha;
            if (alpha > 0.5 && luminance > 0.62) brightPixelCount++;
          }
          const totalPixels = size * size;
          const averageLuminance = luminanceTotal / totalPixels;
          const brightCoverage = brightPixelCount / totalPixels;
          resolve(averageLuminance >= 0.34 || brightCoverage >= 0.42);
        } catch (_) {
          resolve(false);
        }
      };
      image.onerror = () => resolve(false);
      image.src = imageUrl;
    });
  }

  function updateBackgroundImageControl() {
    const clearButton = document.getElementById('clearBackgroundPng');
    const hasImage = Boolean(customBackgroundImage);
    if (clearButton) {
      clearButton.hidden = !hasImage;
      clearButton.disabled = !hasImage;
      const actionRow = clearButton.closest('.settings-action-row');
      if (actionRow) actionRow.hidden = !hasImage;
    }
  }

  function initializeBackgroundImagePicker(panel) {
    const input = panel.querySelector('#settingBackgroundPng');
    const clearButton = panel.querySelector('#clearBackgroundPng');
    // The PNG style tile is the only visible entry point for picking an image.
    input?.setAttribute('hidden', '');
    input?.addEventListener('change', async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (file.size > 20 * 1024 * 1024) {
        window.alert('Please choose a PNG image smaller than 20 MB.');
        input.value = '';
        return;
      }
      try {
        if (!(file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')) || !(await isPngFile(file))) {
          throw new Error('Please choose a valid PNG image.');
        }
        await storeBackgroundImage(file);
        if (customBackgroundImage) URL.revokeObjectURL(customBackgroundImage);
        customBackgroundImage = URL.createObjectURL(file);
        customBackgroundImageIsLight = await isMostlyBrightBackgroundImage(customBackgroundImage);
        settings.backgroundStyle = 'image';
        saveSettings();
        applySettings();
        syncSettingsControls();
        updateBackgroundImageControl();
      } catch (error) {
        window.alert(error.message || 'The PNG background could not be saved.');
      } finally {
        input.value = '';
      }
    });
    clearButton?.addEventListener('click', async () => {
      try {
        await deleteStoredBackgroundImage();
        if (customBackgroundImage) URL.revokeObjectURL(customBackgroundImage);
        customBackgroundImage = '';
        customBackgroundImageIsLight = false;
        if (settings.backgroundStyle === 'image') settings.backgroundStyle = 'gradient';
        saveSettings();
        applySettings();
        syncSettingsControls();
        updateBackgroundImageControl();
      } catch (error) {
        window.alert(error.message || 'The PNG background could not be removed.');
      }
    });
    updateBackgroundImageControl();
  }

  let backgroundRuntimeLoadingKey = '';
  let backgroundRuntimeStyleLink = null;
  let eventOverlay = null;
  let eventOverlayLoadingKey = '';
  let eventOverlayStyleLink = null;
  const loadedEventOverlayScripts = new Set();

  function eventEnabled(id) {
    if (!id) return true;
    const states = settings.eventStates || {};
    if (Object.prototype.hasOwnProperty.call(states, id)) return states[id] === true;
    const entry = eventsCatalog.find(event => event.id === id);
    return entry ? entry.defaultEnabled !== false : true;
  }

  function movingBackgroundFor(id) {
    const builtIn = BUILT_IN_MOVING_BACKGROUNDS[id];
    if (builtIn) return builtIn;
    if (!eventsCatalogLoaded) return null;
    for (const event of eventsCatalog) {
      const background = event.movingBackground;
      if (!background || typeof background !== 'object' || background.id !== id) continue;
      if (typeof background.script !== 'string' || !background.script) continue;
      return {
        id,
        label: background.name || id,
        script: background.script,
        stylesheet: typeof background.stylesheet === 'string' ? background.stylesheet : '',
        eventId: event.id
      };
    }
    return null;
  }

  function effectiveMovingBackground() {
    const moving = movingBackgroundFor(settings.movingBackground);
    if (moving) return moving.id;
    return DEFAULTS.movingBackground;
  }

  function runtimeSettings() {
    const movingBackground = effectiveMovingBackground();
    return movingBackground === settings.movingBackground ? settings : { ...settings, movingBackground };
  }

  function syncMovingBackgroundOptions() {
    const select = document.getElementById('settingMovingBackground');
    if (!select) return;
    const options = Object.values(BUILT_IN_MOVING_BACKGROUNDS).map(background => ({
      id: background.id,
      label: background.label || background.id
    }));
    for (const event of eventsCatalog) {
      const background = event.movingBackground;
      if (!background || typeof background !== 'object' || typeof background.id !== 'string' || !background.script) continue;
      if (!eventEnabled(event.id)) continue;
      if (options.some(option => option.id === background.id)) continue;
      options.push({ id: background.id, label: background.name || background.id });
    }
    const signature = options.map(option => option.id + ':' + option.label).join('|');
    if (select.dataset.optionsSignature !== signature) {
      select.innerHTML = '';
      for (const option of options) {
        const element = document.createElement('option');
        element.value = option.id;
        element.textContent = option.label;
        select.appendChild(element);
      }
      select.dataset.optionsSignature = signature;
    }
    const selected = effectiveMovingBackground();
    const fallback = options.some(option => option.id === DEFAULTS.movingBackground) ? DEFAULTS.movingBackground : options[0]?.id;
    select.value = options.some(option => option.id === selected) ? selected : fallback;
  }

  function renderEventsSettings() {
    const container = document.getElementById('settingsEventsList');
    if (!container) return;
    if (!eventsCatalogLoaded) {
      container.innerHTML = '<p class="settings-description">Loading events…</p>';
      return;
    }
    if (!eventsCatalog.length) {
      container.innerHTML = '<p class="settings-description">No events were found in <code>events/</code>.</p>';
      return;
    }
    container.innerHTML = '';
    for (const event of eventsCatalog) {
      const label = document.createElement('label');
      label.className = 'settings-check';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.eventToggle = event.id;
      input.checked = eventEnabled(event.id);
      input.addEventListener('change', () => setEventEnabled(event.id, input.checked));
      const name = document.createElement('span');
      name.textContent = event.name;
      label.append(input, name);
      container.appendChild(label);
      if (typeof event.description === 'string' && event.description.trim()) {
        const description = document.createElement('p');
        description.className = 'settings-description';
        description.textContent = event.description;
        container.appendChild(description);
      }
    }
  }

  function setEventEnabled(id, enabled) {
    settings.eventStates = { ...(settings.eventStates || {}), [id]: Boolean(enabled) };
    saveSettings();
    applySettings();
    syncSettingsControls();
  }

  function loadEventsCatalog() {
    if (eventsCatalogLoaded) return Promise.resolve(eventsCatalog);
    if (eventsCatalogPromise) return eventsCatalogPromise;
    const readJson = url => fetch(url, { cache: 'no-cache' }).then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    });
    eventsCatalogPromise = readJson(new URL('events/events.json', SITE_ROOT_URL).href)
      .then(data => {
        const listed = Array.isArray(data?.events) ? data.events : [];
        const entries = listed.map(entry => {
          if (typeof entry === 'string') return { folder: entry };
          if (entry && typeof entry === 'object') return entry;
          return null;
        }).filter(entry => entry && typeof entry.folder === 'string' && /^[a-z0-9-]+$/.test(entry.folder));
        return Promise.all(entries.map(entry => readJson(new URL('events/' + entry.folder + '/event.json', SITE_ROOT_URL).href)
          .catch(error => {
            console.warn('Could not read event config for ' + entry.folder + ':', error);
            return null;
          })
          .then(config => ({ ...entry, ...(config && typeof config === 'object' ? config : {}) }))));
      })
      .then(list => {
        eventsCatalog = list.map(event => ({
          ...event,
          id: typeof event.id === 'string' ? event.id : event.folder
        })).filter(event => event && typeof event.id === 'string' && /^[a-z0-9-]+$/.test(event.id)
          && typeof event.folder === 'string' && /^[a-z0-9-]+$/.test(event.folder)
          && typeof event.name === 'string' && event.name.trim());
      })
      .catch(error => {
        eventsCatalog = [];
        console.warn('Could not load events from events/:', error);
      })
      .then(() => {
        eventsCatalogLoaded = true;
        renderEventsSettings();
        syncMovingBackgroundOptions();
        applySettings();
      });
    return eventsCatalogPromise;
  }

  function activeEventOverlaySpec() {
    if (settings.backgroundStyle !== 'moving') return null;
    if (settings.reducedMotion || settings.lightweight) return null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    const activeBackground = effectiveMovingBackground();
    for (const event of eventsCatalog) {
      if (!eventEnabled(event.id)) continue;
      const overlay = event.overlay;
      if (!overlay || typeof overlay !== 'object' || typeof overlay.script !== 'string' || !overlay.script) continue;
      if (typeof overlay.background === 'string' && overlay.background && overlay.background !== activeBackground) continue;
      return {
        key: 'event-overlay:' + event.id,
        script: overlay.script,
        stylesheet: typeof overlay.stylesheet === 'string' ? overlay.stylesheet : '',
        factory: typeof overlay.factory === 'string' ? overlay.factory : ''
      };
    }
    return null;
  }

  function stopEventOverlay() {
    if (eventOverlay && typeof eventOverlay.dispose === 'function') {
      try { eventOverlay.dispose(); } catch (error) { console.info('Could not stop event overlay:', error); }
    }
    eventOverlay = null;
    eventOverlayLoadingKey = '';
  }

  function startEventOverlay(spec) {
    const factory = spec.factory ? window[spec.factory] : null;
    if (typeof factory !== 'function') return false;
    try {
      const dispose = factory();
      eventOverlay = { key: spec.key, script: spec.script, dispose: typeof dispose === 'function' ? dispose : null };
    } catch (error) {
      console.warn('Event overlay could not start:', error);
      return false;
    }
    return true;
  }

  function syncEventOverlay() {
    const spec = activeEventOverlaySpec();
    if (!spec) { stopEventOverlay(); return; }
    if (eventOverlay && eventOverlay.key === spec.key && eventOverlay.script === spec.script) return;
    if (eventOverlayLoadingKey === spec.key) return;
    if (loadedEventOverlayScripts.has(spec.script) && startEventOverlay(spec)) return;
    stopEventOverlay();
    eventOverlayLoadingKey = spec.key;
    const loadScript = () => {
      if (eventOverlayLoadingKey !== spec.key) return;
      const script = document.createElement('script');
      script.src = new URL(spec.script + '?v=' + RUNTIME_VERSION, SITE_ROOT_URL).href;
      script.async = true;
      script.dataset.hbEventOverlay = spec.key;
      script.onload = () => {
        loadedEventOverlayScripts.add(spec.script);
        if (eventOverlayLoadingKey !== spec.key) return;
        eventOverlayLoadingKey = '';
        startEventOverlay(spec);
      };
      script.onerror = () => {
        if (eventOverlayLoadingKey === spec.key) eventOverlayLoadingKey = '';
        console.warn('Event overlay could not be loaded:', spec.script);
      };
      document.head.appendChild(script);
    };
    if (!spec.stylesheet) {
      loadScript();
      return;
    }
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL(spec.stylesheet + '?v=' + RUNTIME_VERSION, SITE_ROOT_URL).href;
    stylesheet.dataset.hbEventOverlayStyle = spec.key;
    stylesheet.onload = loadScript;
    stylesheet.onerror = () => {
      if (eventOverlayLoadingKey === spec.key) eventOverlayLoadingKey = '';
      console.warn('Event overlay styles could not be loaded:', spec.stylesheet);
    };
    eventOverlayStyleLink = stylesheet;
    document.head.appendChild(stylesheet);
  }

  function effectiveBackgroundStyle() {
    const isHummingWebPage = document.body?.classList.contains('web-page') === true;
    const flurrySelected = settings.backgroundStyle === 'moving' && effectiveMovingBackground() === 'flurry';
    let hummingWebFlurryEnabled = false;
    if (isHummingWebPage) {
      try { hummingWebFlurryEnabled = localStorage.getItem('hummingweb_flurry_enabled') === 'true'; } catch (_) {}
    }
    return isHummingWebPage && flurrySelected && !hummingWebFlurryEnabled
      ? 'gradient'
      : settings.backgroundStyle;
  }

  function ensureMovingBackgroundRuntime() {
    const mode = effectiveBackgroundStyle();
    let spec = null;
    if (mode === 'moving') {
      const moving = movingBackgroundFor(settings.movingBackground);
      if (!moving && !eventsCatalogLoaded) {
        loadEventsCatalog();
        return;
      }
      const chosen = moving && eventEnabled(moving.eventId) ? moving : movingBackgroundFor(DEFAULTS.movingBackground);
      spec = {
        key: 'moving:' + chosen.id,
        script: chosen.script,
        stylesheet: chosen.stylesheet
      };
    } else if (mode === 'space') {
      spec = {
        key: 'image',
        script: 'backgrounds/image/image-backgrounds.js',
        stylesheet: ''
      };
    }

    if (!spec) {
      window.HBBackgroundRuntime?.stop?.();
      window.HBBackgroundRuntime = null;
      document.querySelector('script[data-hb-background-runtime]')?.remove();
      backgroundRuntimeStyleLink?.remove();
      backgroundRuntimeStyleLink = null;
      backgroundRuntimeLoadingKey = '';
      return;
    }

    if (window.HBBackgroundRuntime?.key === spec.key) {
      window.HBBackgroundRuntime.apply(runtimeSettings());
      return;
    }
    if (backgroundRuntimeLoadingKey === spec.key) return;

    window.HBBackgroundRuntime?.stop?.();
    window.HBBackgroundRuntime = null;
    document.querySelector('script[data-hb-background-runtime]')?.remove();
    backgroundRuntimeStyleLink?.remove();
    backgroundRuntimeStyleLink = null;
    backgroundRuntimeLoadingKey = spec.key;

    const loadScript = () => {
      if (backgroundRuntimeLoadingKey !== spec.key) return;
      if (settings.backgroundStyle !== 'moving' && spec.key !== 'image') return;
      const script = document.createElement('script');
      script.src = new URL(spec.script + '?v=' + RUNTIME_VERSION, SITE_ROOT_URL).href;
      script.async = true;
      script.dataset.hbBackgroundRuntime = spec.key;
      script.onload = () => {
        if (backgroundRuntimeLoadingKey !== spec.key) {
          window.HBBackgroundRuntime?.stop?.();
          window.HBBackgroundRuntime = null;
          ensureMovingBackgroundRuntime();
          return;
        }
        if (window.HBBackgroundRuntime?.key === spec.key) {
          backgroundRuntimeLoadingKey = '';
          window.HBBackgroundRuntime.apply(runtimeSettings());
        } else {
          backgroundRuntimeLoadingKey = '';
          console.warn('Background effect script did not initialize:', spec.script);
        }
      };
      script.onerror = () => {
        if (backgroundRuntimeLoadingKey === spec.key) backgroundRuntimeLoadingKey = '';
        console.warn('Background effect could not be loaded:', spec.script);
      };
      document.head.appendChild(script);
    };

    if (!spec.stylesheet) {
      loadScript();
      return;
    }
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL(spec.stylesheet + '?v=' + RUNTIME_VERSION, SITE_ROOT_URL).href;
    stylesheet.dataset.hbBackgroundRuntimeStyle = spec.key;
    stylesheet.onload = loadScript;
    stylesheet.onerror = () => {
      if (backgroundRuntimeLoadingKey === spec.key) backgroundRuntimeLoadingKey = '';
      console.warn('Background effect styles could not be loaded:', spec.stylesheet);
    };
    backgroundRuntimeStyleLink = stylesheet;
    document.head.appendChild(stylesheet);
  }

  window.addEventListener('hummingweb-flurry-toggle', () => {
    if (!document.body?.classList.contains('web-page')) return;
    applySettings();
  });

  function isReallySlowDevice() {
    const cores = Number(navigator.hardwareConcurrency);
    const memory = Number(navigator.deviceMemory);
    const oneCore = Number.isFinite(cores) && cores > 0 && cores <= 1;
    const lowMemory = Number.isFinite(memory) && memory > 0 && memory <= 2;
    return oneCore || lowMemory;
  }

  function maybeShowSlowDevicePrompt() {
    if (!isReallySlowDevice() || settings.lightweight) return;
    try {
      if (localStorage.getItem(SLOW_DEVICE_PROMPT_KEY)) return;
    } catch (_) {}
    if (document.getElementById('slowDevicePrompt')) return;
    const prompt = document.createElement('div');
    prompt.id = 'slowDevicePrompt';
    prompt.className = 'slow-device-prompt';
    prompt.setAttribute('role', 'dialog');
    prompt.setAttribute('aria-label', 'Lightweight mode suggestion');
    prompt.innerHTML = '<p>Your device is really slow. Enable lightweight mode?</p>'
      + '<div class="slow-device-prompt-actions">'
      + '<button type="button" id="slowDeviceDismiss">No thanks</button>'
      + '<button type="button" id="slowDeviceEnable">Enable</button>'
      + '</div>';
    document.body.appendChild(prompt);
    prompt.querySelector('#slowDeviceDismiss').addEventListener('click', () => {
      try { localStorage.setItem(SLOW_DEVICE_PROMPT_KEY, 'dismissed'); } catch (_) {}
      prompt.remove();
    });
    prompt.querySelector('#slowDeviceEnable').addEventListener('click', () => {
      settings.lightweight = true;
      try { localStorage.setItem(SLOW_DEVICE_PROMPT_KEY, 'enabled'); } catch (_) {}
      saveSettings();
      applySettings();
      syncSettingsControls();
      prompt.remove();
    });
  }

  function initialize() {
    clearLegacyAccountData();
    clearHardRefreshMarker();
    originalDocumentTitle = document.title;
    const iconLinks = [...document.querySelectorAll('link[rel~="icon"], link[rel="shortcut icon"]')];
    originalFaviconHref = DEFAULT_FAVICON;
    if (!iconLinks.length) {
      const icon = document.createElement('link');
      icon.rel = 'icon';
      document.head.appendChild(icon);
      iconLinks.push(icon);
    }
    iconLinks.forEach(icon => { icon.href = DEFAULT_FAVICON; });
    applySettings();
    ensureMovingBackgroundRuntime();
    readStoredBackgroundImage().then(async blob => {
      if (blob) {
        customBackgroundImage = URL.createObjectURL(blob);
        customBackgroundImageIsLight = await isMostlyBrightBackgroundImage(customBackgroundImage);
      } else if (settings.backgroundStyle === 'image') {
        settings.backgroundStyle = 'gradient';
        saveSettings();
      }
      applySettings();
      updateBackgroundImageControl();
    }).catch(error => console.info('Could not load the saved PNG background:', error));
    injectSiteHeader();
    injectSiteFooter();
    injectSettingsDialog();
    loadEventsCatalog();
    bindHomeLogoRefresh();
    injectContextMenu();
    bindGlobalKeys();
    window.setTimeout(maybeShowSlowDevicePrompt, 1000);
  }

  function clearHardRefreshMarker() {
    const url = new URL(location.href);
    if (!url.searchParams.has('__hbt_hard_refresh')) return;
    url.searchParams.delete('__hbt_hard_refresh');
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  }

  function bindHomeLogoRefresh() {
    if (!document.body.classList.contains('home-page')) return;
    document.querySelectorAll('.site-brand').forEach(link => {
      if (link.dataset.hardRefreshBound === 'true') return;
      link.dataset.hardRefreshBound = 'true';
      link.addEventListener('click', hardRefreshCurrentDocument);
    });
    const heroLogo = document.querySelector('.home-hero-logo');
    if (!heroLogo || heroLogo.dataset.logoGameBound === 'true') return;
    heroLogo.dataset.logoGameBound = 'true';
    heroLogo.addEventListener('click', event => {
      // Re-read storage so an already-open homepage sees a game choice saved in another tab.
      settings = readSettings();
      const selectedGame = settings.logoClickGame;
      if (selectedGame === 'off') {
        hardRefreshCurrentDocument(event);
        return;
      }
      const miniGames = window.HummingbirdLogoGames;
      if (miniGames && typeof miniGames.open === 'function') {
        event.preventDefault();
        miniGames.open(selectedGame);
      } else {
        hardRefreshCurrentDocument(event);
      }
    });
  }

  async function hardRefreshCurrentDocument(event) {
    event.preventDefault();
    if (document.documentElement.dataset.hardRefreshing === 'true') return;
    document.documentElement.dataset.hardRefreshing = 'true';
    try {
      if ('caches' in window) {
        const paths = new Set([location.pathname, '/index.html', '/']);
        for (const name of await caches.keys()) {
          const cache = await caches.open(name);
          for (const request of await cache.keys()) {
            try {
              const url = new URL(request.url);
              if (url.origin === location.origin && paths.has(url.pathname)) {
                await cache.delete(request);
              }
            } catch (_) {}
          }
        }
      }
    } catch (error) {
      console.info('The browser did not allow the page cache to be cleared:', error);
    }
    const freshUrl = new URL(location.href);
    freshUrl.searchParams.set('__hbt_hard_refresh', Date.now().toString(36));
    location.replace(freshUrl.href);
  }

  function publishSiteAppearance(body, baseColor) {
    try {
      const bodyStyle = getComputedStyle(body);
      const rootStyle = getComputedStyle(document.documentElement);
      const gradientLayerStyle = null;
      const computedImage = bodyStyle.backgroundImage;
      const pageBackground = computedImage && computedImage !== 'none'
        ? computedImage
        : (bodyStyle.backgroundColor || baseColor || backgroundSampleColor());
      const activeBackgroundStyle = effectiveBackgroundStyle();
      const backgroundMotion = activeBackgroundStyle === 'gradient'
        && !settings.lightweight
        && !settings.reducedMotion;
      const appearance = {
        baseColor: bodyStyle.getPropertyValue('--liquid-base').trim() || baseColor || backgroundSampleColor(),
        accent: rootStyle.getPropertyValue('--accent').trim() || bodyStyle.getPropertyValue('--accent').trim() || '#A1FCA7',
        background: settings.background,
        backgroundStyle: activeBackgroundStyle,
        movingBackground: effectiveMovingBackground(),
        spaceBackground: settings.spaceBackground,
        pageBackground,
        backgroundSize: gradientLayerStyle?.backgroundSize || bodyStyle.backgroundSize || 'cover',
        backgroundPosition: gradientLayerStyle?.backgroundPosition || bodyStyle.backgroundPosition || 'center center',
        backgroundRepeat: gradientLayerStyle?.backgroundRepeat || bodyStyle.backgroundRepeat || 'no-repeat',
        backgroundMotion,
        pageBackgroundVersion: 3,
        isLight: body.classList.contains('light-background'),
        updatedAt: Date.now()
      };
      localStorage.setItem(SITE_APPEARANCE_RUNTIME_KEY, JSON.stringify(appearance));
      if ('BroadcastChannel' in window) {
        siteAppearanceChannel ||= new BroadcastChannel(SITE_APPEARANCE_CHANNEL_NAME);
        siteAppearanceChannel.postMessage(appearance);
      }
    } catch (error) {
      console.info('Could not publish Hummingbird appearance:', error);
    }
  }
  function normalizeBackgroundForStyle(style) {
    const allowed = style === 'gradient'
      ? GRADIENT_BACKGROUND_PRESETS
      : style === 'flat'
        ? FLAT_BACKGROUND_PRESETS
        : null;
    if (!allowed || allowed.includes(settings.background)) return false;
    settings.background = style === 'gradient' ? 'classic' : 'plain';
    return true;
  }

  function applySettings() {
    const body = document.body;
    body.classList.remove(
      'theme-normal', 'theme-dark', 'theme-light', 'theme-contrast',
      'plain-background', 'background-classic', 'background-forest', 'background-midnight', 'background-slate',
      'background-sunrise', 'background-ocean', 'background-charcoal', 'background-lavender',
      'background-sand', 'background-green-blue', 'background-paper', 'custom-background', 'solid-background', 'light-background', 'lightweight-mode',
      'background-style-gradient', 'background-style-flat', 'background-style-liquid', 'background-style-image', 'background-style-moving', 'background-style-space', 'background-style-landscapes',
      'liquid-glass-controls', 'no-glass', 'surface-glass', 'surface-solid', 'surface-minimal', 'surface-flat',
      'reduced-motion', 'compact-cards', 'hide-game-thumbnails'
    );
    const selectedBackgroundStyle = settings.backgroundStyle === 'landscapes'
      ? 'space'
      : (['gradient', 'flat', 'liquid', 'image', 'moving', 'space'].includes(settings.backgroundStyle)
        ? settings.backgroundStyle : DEFAULTS.backgroundStyle);
    settings.backgroundStyle = selectedBackgroundStyle;
    if (normalizeBackgroundForStyle(selectedBackgroundStyle)) saveSettings();
    const flurryIsSelected = body.classList.contains('web-page')
      && selectedBackgroundStyle === 'moving'
      && effectiveMovingBackground() === 'flurry';
    body.classList.toggle('web-flurry-selected', flurryIsSelected);
    const backgroundStyle = effectiveBackgroundStyle();
    const flurryBackground = backgroundStyle === 'moving' && effectiveMovingBackground() === 'flurry';
    // Flurry is a dark screensaver scene; keep the site's regular controls while it is active.
    // The saved brightness preference is left untouched and resumes on other backgrounds.
    const theme = flurryBackground ? 'normal' : (
      ['normal', 'dark', 'light', 'contrast'].includes(settings.brightness)
        ? settings.brightness : 'normal'
    );
    const surfaceStyle = ['glass', 'solid', 'minimal', 'flat'].includes(settings.surfaceStyle)
      ? settings.surfaceStyle : (settings.liquidGlass ? 'glass' : 'solid');
    settings.surfaceStyle = surfaceStyle;
    settings.liquidGlass = surfaceStyle === 'glass';
    body.classList.add(`theme-${theme}`, `surface-${surfaceStyle}`, `background-style-${backgroundStyle}`, 'liquid-glass-controls');
    if (backgroundStyle === 'image' && customBackgroundImage) {
      body.style.setProperty('background-image', 'url("' + customBackgroundImage + '")', 'important');
      body.style.setProperty('background-size', 'cover', 'important');
      body.style.setProperty('background-position', 'center center', 'important');
      body.style.setProperty('background-repeat', 'no-repeat', 'important');
      body.style.setProperty('background-attachment', 'fixed', 'important');
    } else {
      body.style.removeProperty('background-image');
      body.style.removeProperty('background-size');
      body.style.removeProperty('background-position');
      body.style.removeProperty('background-repeat');
      body.style.removeProperty('background-attachment');
    }
    body.style.removeProperty('--solid-page-background');
    // Preset/flat color classes belong only to the Gradient and Flat color modes.
    // Keep the selected color saved, but do not let it paint over an image or effect mode.
    if (backgroundStyle === 'gradient' || backgroundStyle === 'flat') {
      if (settings.background === 'plain') body.classList.add('plain-background');
      else if (['classic', 'forest', 'midnight', 'slate', 'sunrise', 'ocean', 'charcoal', 'lavender', 'sand', 'green-blue', 'paper'].includes(settings.background)) {
        body.classList.add(`background-${settings.background}`);
      } else if (Object.prototype.hasOwnProperty.call(SOLID_BACKGROUND_COLORS, settings.background)) {
        body.classList.add('solid-background');
        body.style.setProperty('--solid-page-background', SOLID_BACKGROUND_COLORS[settings.background]);
      } else if (settings.background === 'custom') body.classList.add('custom-background');
    }
    if (settings.lightweight) {
      body.classList.add('lightweight-mode');
      document.getElementById('slowDevicePrompt')?.remove();
    }
    if (surfaceStyle !== 'glass') body.classList.add('no-glass');
    if (settings.reducedMotion) body.classList.add('reduced-motion');
    if (settings.compactCards) body.classList.add('compact-cards');
    if (settings.hideGameThumbnails) body.classList.add('hide-game-thumbnails');

    const liquidBase = backgroundSampleColor();
    const liquidBackgroundIsLight = relativeLuminance(liquidBase) > 0.18;
    // Keep dark selections dark: only the glass ridges get brighter highlights.
    // Light selections stay softly tinted rather than being washed out to white.
    const liquidPalette = liquidBackgroundIsLight ? {
      highlight: mixHexColors(liquidBase, '#ffffff', 0.84),
      light: mixHexColors(liquidBase, '#ffffff', 0.62),
      mid: mixHexColors(liquidBase, '#ffffff', 0.34),
      deep: mixHexColors(liquidBase, '#000000', 0.16),
      shadow: mixHexColors(liquidBase, '#000000', 0.38),
      'scene-top': mixHexColors(liquidBase, '#ffffff', 0.18),
      'scene-mid': mixHexColors(liquidBase, '#ffffff', 0.08),
      'scene-bottom': mixHexColors(liquidBase, '#000000', 0.06)
    } : {
      highlight: mixHexColors(liquidBase, '#ffffff', 0.58),
      light: mixHexColors(liquidBase, '#ffffff', 0.34),
      mid: mixHexColors(liquidBase, '#ffffff', 0.15),
      deep: mixHexColors(liquidBase, '#000000', 0.28),
      shadow: mixHexColors(liquidBase, '#000000', 0.58),
      'scene-top': mixHexColors(liquidBase, '#ffffff', 0.08),
      'scene-mid': mixHexColors(liquidBase, '#000000', 0.12),
      'scene-bottom': mixHexColors(liquidBase, '#000000', 0.30)
    };

    // Give each gradient a single wave hue; the page background uses its own
    // separate multi-stop gradient so the waves stay monochromatic.
    const gradientWaveColors = {
      classic: '#89d99a',
      forest: '#9bc9a5',
      midnight: '#91b9eb',
      slate: '#a8c1d0',
      sunrise: '#f2a18b',
      ocean: '#8dd5d9',
      charcoal: '#dce4eb',
      lavender: '#c5afea',
      sand: '#e8cc98',
      'green-blue': '#8acbd0'
    };
    const gradientWaveColor = GRADIENT_BACKGROUND_PRESETS.includes(settings.background)
      ? (gradientWaveColors[settings.background] || gradientWaveColors.charcoal)
      : liquidBase;
    const liquidWavePalette = [
      mixHexColors(gradientWaveColor, '#000000', 0.34),
      mixHexColors(gradientWaveColor, '#ffffff', 0.08),
      gradientWaveColor,
      mixHexColors(gradientWaveColor, '#ffffff', 0.20),
      mixHexColors(gradientWaveColor, '#000000', 0.34)
    ];
    body.style.setProperty('--gradient-wave-color', gradientWaveColor);
    liquidWavePalette.forEach((color, index) => {
      body.style.setProperty('--liquid-wave-' + index, color);
    });
    body.style.setProperty('--flat-page-background', liquidBase);
    body.style.setProperty('--liquid-base', liquidBase);
    Object.entries(liquidPalette).forEach(([key, value]) => {
      body.style.setProperty(`--liquid-${key}`, value);
    });
    syncLiquidGlassBackdrop(body);
    body.style.setProperty('--corner-radius', `${clamp(settings.cornerRadius, 0, 32)}px`);
    // --panel is defined on :root, so opacity must live there as well.
    document.documentElement.style.setProperty('--glass-opacity', `${clamp(settings.glassOpacity, 0, 90) / 100}`);
    body.style.setProperty('--glass-blur', `${clamp(settings.glassBlur, 0, 24)}px`);
    const activeAccent = settings.autoAccent ? automaticAccentColor() : accentColor(settings.accent);
    document.documentElement.style.setProperty('--accent', activeAccent);
    body.style.setProperty('--accent', activeAccent);
    body.style.setProperty('--custom-page-background', settings.customBackground);
    applyBackgroundReadability(body);
    syncGradientBackdrop(body);
    ensureMovingBackgroundRuntime();
    syncEventOverlay();
    const browserThemeColor = document.querySelector('meta[name="theme-color"]');
    if (browserThemeColor) browserThemeColor.content = backgroundSampleColor();
    document.documentElement.style.setProperty('--font-scale', String(clamp(settings.fontScale, 85, 130) / 100));
    updateHeaderLabels();
    updateAccentControls();
    updateBackgroundPicker();
    applyTabDisguise();
    publishSiteAppearance(body, liquidBase);
    if (body.classList.contains('web-page')) {
      window.dispatchEvent(new Event('hummingweb-background-settings-updated'));
    }
  }

  function syncGradientBackdrop(body) {
    // Remove the old injected overlay entirely. Gradient presets are now painted
    // directly by the page's existing --page-bg rules, with no SVG/line layer.
    const layer = document.getElementById('hbGradientBackground');
    layer?.remove();
  }

  function mixHexColors(fromHex, toHex, amount) {
    const from = hexToRgb(fromHex);
    const to = hexToRgb(toHex);
    const ratio = Math.max(0, Math.min(1, Number(amount)));
    return '#' + from.map((channel, index) =>
      Math.round(channel + (to[index] - channel) * ratio).toString(16).padStart(2, '0')
    ).join('');
  }

  function syncLiquidGlassBackdrop(body) {
    if (settings.backgroundStyle !== 'liquid') {
      document.getElementById('liquidGlassBackdrop')?.classList.remove('is-visible');
      return;
    }

    let backdrop = document.getElementById('liquidGlassBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'liquidGlassBackdrop';
      backdrop.className = 'liquid-glass-backdrop';
      backdrop.setAttribute('aria-hidden', 'true');
      body.prepend(backdrop);
    }

    // Preset names match the files stored in backgrounds/liquid-glass/.
    const availableLiquidBackgrounds = new Set([
      'custom', 'blue', 'teal', 'mint', 'sage', 'lemon',
      'sand', 'rose', 'magenta', 'lavender', 'indigo', 'orange'
    ]);
    const preset = availableLiquidBackgrounds.has(settings.liquidGlassPreset)
      ? settings.liquidGlassPreset : 'custom';
    const imageUrl = new URL('backgrounds/liquid-glass/' + preset + '.png', SITE_ROOT_URL).href;
    let backgroundImage = 'url("' + imageUrl + '")';
    let blendMode = 'normal';

    // custom.png is neutral silver. Color blend changes its hue while preserving the image luminance.
    if (preset === 'custom') {
      const intensity = clamp(settings.liquidGlassTintIntensity, 0, 100) / 100;
      if (intensity > 0) {
        const [red, green, blue] = hexToRgb(settings.liquidGlassTintColor);
        const tint = 'rgba(' + red + ',' + green + ',' + blue + ',' + intensity + ')';
        backgroundImage = 'linear-gradient(' + tint + ',' + tint + '), ' + backgroundImage;
        blendMode = 'color, normal';
      }
    }

    // Four panels let the animation travel across a normal/mirrored pair,
    // then reset onto an identical pair without a visible orientation jump.
    let track = backdrop.querySelector('.liquid-glass-track');
    if (backdrop.dataset.loopVersion !== '7' || !track || track.children.length !== 4) {
      backdrop.replaceChildren();
      track = document.createElement('div');
      track.className = 'liquid-glass-track';
      for (let index = 0; index < 4; index += 1) {
        const panel = document.createElement('div');
        panel.className = 'liquid-glass-panel';
        panel.setAttribute('aria-hidden', 'true');
        const artwork = document.createElement('div');
        artwork.className = 'liquid-glass-artwork';
        panel.appendChild(artwork);
        track.appendChild(panel);
      }
      backdrop.appendChild(track);
      backdrop.dataset.loopVersion = '7';
    }

    track.querySelectorAll('.liquid-glass-artwork').forEach(artwork => {
      artwork.style.backgroundImage = backgroundImage;
      artwork.style.backgroundBlendMode = blendMode;
    });
    backdrop.classList.add('is-visible');
  }

  function clamp(value, min, max) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : min;
  }

  function backgroundSampleColor() {
    if (['moving', 'space'].includes(effectiveBackgroundStyle())) return '#142336';
    const samples = {
      classic: '#1a5d1a', forest: '#164b2a', midnight: '#243954', slate: '#354655',
      sunrise: '#9b5941', ocean: '#164b58', charcoal: '#30363b', lavender: '#6b5f80',
      sand: '#e3d2b2', 'green-blue': '#147c89', paper: '#f4f1e8', plain: '#ffffff'
    };
    if (settings.backgroundStyle === 'liquid') {
      const liquidSamples = {
        custom: '#9ba2aa', blue: '#93b7d2', teal: '#8fd4ce', mint: '#a1dfa6',
        sage: '#718d75', lemon: '#e4e9a7', sand: '#e7ba8d', rose: '#d99b9b',
        magenta: '#d77acb', lavender: '#aa91d8', indigo: '#555d9a', orange: '#ee831f'
      };
      const preset = liquidSamples[settings.liquidGlassPreset] ? settings.liquidGlassPreset : 'custom';
      if (preset === 'custom' && settings.liquidGlassTintIntensity > 0) {
        return mixHexColors(liquidSamples.custom, settings.liquidGlassTintColor, settings.liquidGlassTintIntensity / 100);
      }
      return liquidSamples[preset];
    }
    if (settings.background === 'custom' && /^#[0-9a-f]{6}$/i.test(settings.customBackground)) return settings.customBackground;
    return SOLID_BACKGROUND_COLORS[settings.background] || samples[settings.background] || '#30363b';
  }

  function hexToRgb(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return [48, 54, 59];
    return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
  }

  function relativeLuminance(hex) {
    const rgb = hexToRgb(hex).map(channel => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  function hslToHex(hue, saturation, lightness) {
    const h = ((hue % 360) + 360) % 360 / 360;
    const s = Math.max(0, Math.min(1, saturation));
    const l = Math.max(0, Math.min(1, lightness));
    const hueToRgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const rgb = s === 0 ? [l, l, l] : [hueToRgb(p, q, h + 1 / 3), hueToRgb(p, q, h), hueToRgb(p, q, h - 1 / 3)];
    return '#' + rgb.map(value => Math.round(value * 255).toString(16).padStart(2, '0')).join('');
  }

  function automaticAccentColor() {
    // Preserve the site's established green default rather than choosing its
    // complementary hue (which turned the original green into pink/purple).
    if (settings.background === 'classic') return '#A1FCA7';

    const sample = backgroundSampleColor();
    const [r, g, b] = hexToRgb(sample).map(value => value / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), chroma = max - min;
    let hue = 135;
    if (chroma > 0.05) {
      if (max === r) hue = ((g - b) / chroma) % 6 * 60;
      else if (max === g) hue = ((b - r) / chroma + 2) * 60;
      else hue = ((r - g) / chroma + 4) * 60;
      hue = (hue + 360) % 360;
    }
    const sourceSaturation = max === 0 ? 0 : chroma / max;
    const saturation = chroma < 0.05
      ? 0.24
      : Math.max(0.28, Math.min(0.62, sourceSaturation * 0.62 + 0.08));
    const lightness = relativeLuminance(sample) > 0.35 ? 0.42 : 0.72;
    return hslToHex(hue, saturation, lightness);
  }

  function applyBrightNavigationGlass(body) {
    const styleId = 'hb-bright-navigation-glass-override';
    const existing = document.getElementById(styleId);
    if (!body.classList.contains('light-background')) {
      existing?.remove();
      return;
    }
    // Append after all linked stylesheets so accumulated legacy tab rules cannot
    // repaint these tiles white or solid black. Keep only a very light smoky tint.
    const style = existing || document.createElement('style');
    style.id = styleId;
    style.textContent = `
      html body.light-background #siteHeader .site-header-actions > a.site-tab {
        background:rgba(8,14,22,.045) !important;
        background-color:rgba(8,14,22,.045) !important;
        background-image:none !important;
        color:#fff !important;
        border-color:rgba(255,255,255,.24) !important;
        box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 1px 7px rgba(0,0,0,.055) !important;
        backdrop-filter:blur(15px) saturate(135%) !important;
        -webkit-backdrop-filter:blur(15px) saturate(135%) !important;
      }
      html body.light-background #siteHeader .site-header-actions > a.site-tab:hover,
      html body.light-background #siteHeader .site-header-actions > a.site-tab:focus-visible {
        background:rgba(8,14,22,.085) !important;
        background-color:rgba(8,14,22,.085) !important;
        background-image:none !important;
      }
      html body.light-background #siteHeader .site-header-actions > a.site-tab.is-current {
        background:rgba(8,14,22,.065) !important;
        background-color:rgba(8,14,22,.065) !important;
        background-image:none !important;
        color:color-mix(in srgb,var(--accent) 28%,#fff 72%) !important;
        border-bottom-color:color-mix(in srgb,var(--accent) 28%,#fff 72%) !important;
      }
    `;
    if (!existing) document.head.appendChild(style);
  }

  function applyBackgroundReadability(body) {
    // The image presets need their own contrast hint: their color sample is not
    // representative of the photo's overall brightness.
    const activeBackgroundStyle = effectiveBackgroundStyle();
    const brightPhoto =
      (activeBackgroundStyle === 'space'
        && ['bliss', 'blue-aurora', 'pink-aurora', 'macos-half-dome', 'yosemite-lake'].includes(settings.spaceBackground)) ||
      (activeBackgroundStyle === 'moving' && effectiveMovingBackground() === 'snowing-lake');
    const brightUploadedImage = activeBackgroundStyle === 'image' && customBackgroundImageIsLight;
    const flurryBackground = activeBackgroundStyle === 'moving' && settings.movingBackground === 'flurry';
    const isLight = !flurryBackground && (
      settings.brightness === 'light'
      || brightPhoto
      || brightUploadedImage
      || relativeLuminance(backgroundSampleColor()) > 0.18
    );
    body.classList.toggle('light-background', isLight);
    applyBrightNavigationGlass(body);
    // Keep the original white typography on every background. Contrast is
    // provided by a soft shadow on glyphs, not by switching the text to black.
    body.style.setProperty('--page-text', '#f3faf5');
    body.style.setProperty('--page-muted', 'rgba(243,250,245,.82)');
    body.style.setProperty('--card-text', '#f3faf5');
    body.style.setProperty('--card-title', '#f3faf5');
    body.style.setProperty('--panel-border', 'rgba(255,255,255,.22)');
    body.style.setProperty('color-scheme', 'dark');
  }

  function accentColor(name) {
    if (name === 'auto') return automaticAccentColor();
    return ({
      green: '#A1FCA7',
      blue: '#718b91',
      violet: '#897d91',
      amber: '#b58b53',
      slate: '#A1ACA4'
    })[name] || (name === 'custom' && /^#[0-9a-f]{6}$/i.test(settings.customAccent) ? settings.customAccent : '#A1FCA7');
  }

  function injectSiteHeader() {
    if (document.getElementById('siteHeader')) return;
    const header = document.createElement('header');
    header.id = 'siteHeader';
    header.className = 'site-header';
    const isHome = document.body.classList.contains('home-page');
    header.innerHTML = `
      <a class="site-brand" href="index.html" aria-label="Home"><img src="${LOGO_URL}" alt="Home" width="270" height="124"></a>
      <nav class="site-header-actions" aria-label="Main navigation">
        <a class="site-tab" href="index.html">Home</a>
        <a class="site-tab" href="gallery.html">Applications and projects</a>
        <a class="site-tab" href="games.html">Games</a>
        <a class="site-tab" href="submit.html">Game feedback</a>
        <a class="site-tab" href="web.html">Search the HummingWeb</a>
        <a class="site-tab" href="chat/">Chat</a>
        <a class="site-tab site-settings-tab" href="settings.html">Settings</a>
      </nav>`;
    document.body.prepend(header);
    applyBrightNavigationGlass(document.body);

    injectSettingsDialog();
    const normalizeTabPath = pathname => pathname.replace(/\/index\.html$/i, '/').replace(/\/+$/, '') || '/';
    const current = normalizeTabPath(location.pathname);
    header.querySelectorAll('a.site-tab').forEach(link => {
      try {
        const target = normalizeTabPath(new URL(link.getAttribute('href'), document.baseURI).pathname);
        if (target === current) {
          link.classList.add('is-current');
          link.setAttribute('aria-current', 'page');
        }
      } catch (error) {
        console.warn('Could not resolve a navigation link:', error);
      }
    });
  }


  function injectSiteFooter() {
    if (document.getElementById('siteLegalFooter')) return;
    const footer = document.createElement('footer');
    footer.id = 'siteLegalFooter';
    footer.className = 'site-footer';
    footer.innerHTML = `
      <p>© 2026 humming[bird]Tech. All rights reserved.</p>
      <p>All original code is licensed under <a href="https://ghp.hummingbird.rf.gd/LICENSE">HURL</a>.</p>`;
    document.body.appendChild(footer);
  }

  function updateHeaderLabels() {
    const lightweight = document.getElementById('settingLightweight');
    if (lightweight) lightweight.checked = Boolean(settings.lightweight);
  }

  function capitalize(value) {
    return String(value).charAt(0).toUpperCase() + String(value).slice(1);
  }

  function toggleLightweightEngine() {
    settings.lightweight = !settings.lightweight;
    saveSettings();
    applySettings();
    syncSettingsControls();
  }

  function requestChatNotificationPermission() {
    if (!('Notification' in window)) return Promise.resolve('unsupported');
    return new Promise(resolve => {
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        const current = Notification.permission === 'granted' || Notification.permission === 'denied' ? Notification.permission : 'default';
        resolve(value === 'granted' || value === 'denied' || value === 'default' ? value : current);
      };
      try {
        const result = Notification.requestPermission(finish);
        if (result && typeof result.then === 'function') result.then(finish, () => finish(''));
      } catch (_) {
        finish('');
      }
    });
  }

  function injectSettingsDialog() {
    const currentPage = location.pathname.split('/').pop() || 'index.html';
    if (currentPage !== 'settings.html' || document.getElementById('siteSettingsPanel')) return;
    const panel = document.createElement('section');
    panel.id = 'siteSettingsPanel';
    panel.className = 'site-settings-panel';
    panel.hidden = false;
    panel.innerHTML = `
      <div class="settings-panel-heading"><div><h2>Settings</h2><p>Personalize how humming[bird]Tech looks and works.</p></div><span class="settings-beta-label">BETA TEST</span></div>
      <label class="settings-search"><span>Find a setting</span><input id="settingsSearch" type="search" placeholder="Search settings…" autocomplete="off"></label>
      <div class="settings-panel-grid">
        <section class="settings-section"><h3>Appearance</h3>
          <div class="settings-background-style">
            <span class="settings-background-style-label">Background style</span>
            <div class="settings-background-style-options" role="group" aria-label="Background style">
              <button class="settings-background-style-option" type="button" data-background-style="gradient" aria-pressed="true">Gradient</button>
              <button class="settings-background-style-option" type="button" data-background-style="flat" aria-pressed="false">Flat color</button>
              <button class="settings-background-style-option" type="button" data-background-style="liquid" aria-pressed="false">Liquid Glass</button>
              
              <button class="settings-background-style-option" type="button" data-background-style="image" aria-pressed="false">Upload a PNG</button>
              <button class="settings-background-style-option" type="button" data-background-style="space" aria-pressed="false">Image backgrounds</button>
              <button class="settings-background-style-option" type="button" data-background-style="moving" aria-pressed="false">Moving backgrounds</button>
            </div>
          </div>
          <label class="settings-field settings-space-background-field" id="spaceBackgroundField"><span>Choose image background</span>
            <select id="settingSpaceBackground" aria-label="Choose image background">
              <option value="bliss">Bliss</option>
              <option value="andromeda">Andromeda</option>
              <option value="galaxy">Galaxy</option>
              <option value="blue-aurora">Blue Aurora</option>
              <option value="pink-aurora">Pink Aurora</option>
              <option value="macos-half-dome">macOS Half Dome</option>
              <option value="yosemite-lake">Yosemite Lake</option>
            </select>
          </label>
          <label class="settings-field settings-moving-background-field" id="movingBackgroundField"><span>Moving background</span>
            <select id="settingMovingBackground" aria-label="Moving background">
              <option value="flurry">Flurry</option>
              <option value="snowing-lake">Snowing Lake</option>
            </select>
          </label>
          <div class="settings-field settings-background-field"><span>Background</span>
            <div class="settings-background-picker" id="backgroundPicker">
              <select id="settingBackground" class="settings-background-native-select" tabindex="-1" aria-hidden="true" aria-label="Background">
                <optgroup label="Gradient presets">
                  <option value="classic">Classic</option><option value="forest">Forest</option><option value="midnight">Midnight</option><option value="slate">Slate</option><option value="sunrise">Sunset</option><option value="ocean">Ocean</option><option value="charcoal">Charcoal</option><option value="lavender">Lavender</option><option value="sand">Sand</option><option value="green-blue">Green &amp; blue</option>
                </optgroup>
                <optgroup label="Flat colors">
                  <option value="paper">Paper</option><option value="plain">Plain white</option>
                  <option value="solid-black">Black</option><option value="solid-dark-gray">Dark gray</option><option value="solid-gray">Gray</option><option value="solid-red">Red</option><option value="solid-orange">Orange</option><option value="solid-yellow">Yellow</option><option value="solid-green">Green</option><option value="solid-blue">Blue</option><option value="solid-purple">Purple</option><option value="solid-pink">Pink</option>
                  <option value="custom">Custom color</option>
                </optgroup>
              </select>
            </div>
          </div>
          <label class="settings-field" id="customBackgroundField"><span>Custom background</span><input id="settingCustomBackground" type="color" aria-label="Custom background color"></label>
          <div id="liquidGlassBackgroundField" class="settings-liquid-glass-controls" hidden>
            <label class="settings-field"><span>Liquid Glass color</span>
              <select id="settingLiquidGlassPreset" aria-label="Liquid Glass color">
                <option value="custom">Silver / custom tint</option><option value="blue">Blue</option>
                <option value="teal">Teal</option><option value="mint">Mint</option>
                <option value="sage">Sage</option><option value="lemon">Lemon</option>
                <option value="sand">Sand</option><option value="rose">Rose</option>
                <option value="magenta">Magenta</option><option value="lavender">Lavender</option>
                <option value="indigo">Indigo</option><option value="orange">Orange</option>
              </select>
            </label>
            <label class="settings-field" id="liquidGlassTintColorField"><span>Silver tint color</span>
              <input id="settingLiquidGlassTintColor" type="color" aria-label="Silver tint color">
            </label>
            <label class="settings-range" id="liquidGlassTintIntensityField">
              <span>Tint intensity <output id="liquidGlassTintIntensityValue">0%</output></span>
              <input id="settingLiquidGlassTintIntensity" type="range" min="0" max="100" step="1" aria-label="Silver tint intensity">
            </label>
            <p class="settings-description">The custom option starts with neutral silver. Choose a tint color and raise its intensity to colorize the silver artwork.</p>
          </div>
          <input id="settingBackgroundPng" type="file" accept="image/png,.png" hidden>
          <div class="settings-action-row"><button id="clearBackgroundPng" type="button" hidden>Remove PNG background</button></div>
          <div class="settings-accent-controls">
            <label class="settings-check"><input id="settingAutoAccent" type="checkbox"><span>Automatically choose accent color from the background</span></label>
            <p id="settingAccentModeHelp" class="settings-description">Automatic accent is on. Choose a preset or custom color below to switch to manual mode.</p>
            <div class="settings-accent-manual">
              <label class="settings-field"><span>Accent color</span><select id="settingAccent"><option value="green">Green</option><option value="blue">Muted teal</option><option value="violet">Plum</option><option value="amber">Warm</option><option value="slate">Graphite</option><option value="custom">Custom</option></select></label>
              <label class="settings-field"><span>Pick a custom accent</span><input id="settingCustomAccent" type="color" aria-label="Custom accent color"></label>
              <div class="settings-past-colors"><span>Past colors</span><div id="pastAccentColors" class="past-accent-swatches" aria-label="Previously used accent colors"></div></div>
            </div>
          </div>
          <label class="settings-field"><span>Text size</span><select id="settingFontScale"><option value="90">Small</option><option value="100">Default</option><option value="110">Large</option><option value="120">Extra large</option><option value="130">Huge</option></select></label>
        </section>

        <section class="settings-section"><h3>Events</h3>
          <p class="settings-description">Events are loaded from the <code>events/</code> folder. Turn an event off to remove its effects and backgrounds.</p>
          <div id="settingsEventsList"><p class="settings-description">Loading events…</p></div>
        </section>

        <section class="settings-section"><h3>Backup &amp; restore</h3>
          <p class="settings-description">Save this site’s local browser data, including settings, bookmarks, recently played games, and game progress stored by this site. Storage kept separately by external game sites may not be included.</p>
          <div class="settings-action-row"><button id="settingsExport" type="button">Export site data</button><button id="settingsImport" type="button">Import site data</button><input id="settingsImportFile" type="file" accept="application/json,.json" hidden></div>
        </section>

        <section class="settings-section"><h3>Display</h3>
          <label class="settings-check"><input id="settingHideGameThumbnails" type="checkbox"><span>Hide game thumbnails</span></label>
        </section>

        <section class="settings-section"><h3>Home logo game</h3>
          <label class="settings-field"><span>Game when clicking the large homepage logo</span><select id="settingLogoClickGame"><option value="flappy">Flappy Bird</option><option value="dino">Chrome Dinosaur</option><option value="snake">Snake</option><option value="pong">Pong</option><option value="tetris">Tetris</option><option value="chess">Chess</option><option value="off">Off — show the normal logo</option></select></label>
          <p class="settings-description">The selected game opens when you click the large logo in the middle of Home. Close it to return to the logo. The small top-left logo always goes Home.</p>
        </section>

        <section class="settings-section"><h3>Screen Overlay</h3>
          <p class="settings-description">Show a full-screen cover image and switch the browser tab to match. Press Escape or click the top-left hint to hide it.</p>
          <div class="settings-action-row"><button id="settingEmergencyKeyButton" type="button">Change shortcut (F9)</button><button id="resetEmergencyKey" type="button">Reset shortcut</button></div>
          <p id="emergencyKeyHelp" class="settings-description">Choose one key. Browser shortcuts and keys pressed while typing are left alone.</p>
          <label class="settings-field"><span>Cover image</span><select id="settingEmergencyTemplate">
            <option value="classroom">Google Classroom</option><option value="khan">Khan Academy</option><option value="youtube">YouTube</option><option value="wikipedia">Wikipedia</option><option value="desmos">Desmos</option><option value="gmail">Gmail</option>
          </select></label>
          <p class="settings-description">Overlay images live in <code>img/overlays/</code>. Already uploaded: <code>google-classroom.png</code> and <code>khan-academy.png</code>. Still missing: <code>youtube.png</code>, <code>wikipedia.png</code>, <code>desmos.png</code>, and <code>gmail.png</code>. JPG, JPEG, WebP, and AVIF also work.</p>
          <details class="emergency-advanced-settings">
            <summary>Further optimization</summary>
            <p class="settings-description">Classroom is displayed directly from <code>img/overlays/google-classroom.png</code>. To change its teacher name or profile circles, edit that PNG image.</p>
          </details>
          <label class="settings-check"><input id="settingDisguiseOnLeave" type="checkbox"><span>Show the screen overlay when I leave this tab</span></label>
          <label class="settings-check"><input id="settingStayDisguisedOnReturn" type="checkbox"><span>Keep the screen overlay on when I come back</span></label>
          <div class="settings-action-row"><button id="previewEmergencyDisguise" type="button">Preview screen overlay</button></div>
          <div class="settings-subsection" style="margin-top:22px;padding-top:16px;border-top:1px solid var(--panel-border)">
            <h4 style="margin:0 0 12px;font-size:.9rem;letter-spacing:.045em;text-transform:uppercase;color:var(--page-text)">Tab disguise</h4>
            <label class="settings-field">
              <span>Choose a tab disguise</span>
              <select id="settingDisguiseChoice">
                <option value="">Choose one…</option>
                <option value="classroom">Google Classroom</option>
                <option value="khan">Khan Academy</option>
                <option value="docs">Google Docs</option>
                <option value="youtube">YouTube</option>
                <option value="wikipedia">Wikipedia</option>
                <option value="desmos">Desmos</option>
                <option value="quizlet">Quizlet</option>
                <option value="gmail">Gmail</option>
                <option value="drive">Google Drive</option>
                <option value="canvas">Canvas</option>
              </select>
            </label>
            <div class="settings-action-row"><button id="applyTabDisguise" type="button">Apply</button><button id="clearTabDisguise" type="button">Clear</button></div>
          </div>
        </section>

        <section class="settings-section"><h3>Game browsing</h3>
          <label class="settings-check"><input id="settingShowRecentlyPlayed" type="checkbox"><span>Show recently played games</span></label>
        </section>

        <section class="settings-section"><h3>Chat</h3>
          <label class="settings-check"><input id="settingShowExplicitWords" type="checkbox"><span>Show explicit words</span></label>
          <p class="settings-description">Turn this on to show chat messages with banned words and allow them in your messages. When it is off, chat hides those messages.</p>
          <label class="settings-check"><input id="settingChatNotifications" type="checkbox"><span>HummingChat notifications</span></label>
          <p class="settings-description" id="settingChatNotificationsHelp">Get a browser notification for new HummingChat messages when HummingChat is in another tab or the browser is not focused. HummingChat also asks you once when you open it.</p>
        </section>

        <section class="settings-section"><h3>Interface</h3>
          <label class="settings-range"><span>Corner roundness <output id="cornerRadiusValue">9px</output></span><input id="settingCornerRadius" type="range" min="0" max="32" step="1"></label>
          <label class="settings-range"><span>Liquid glass opacity <output id="glassOpacityValue">14%</output></span><input id="settingGlassOpacity" type="range" min="0" max="90" step="1"></label>
          <label class="settings-range"><span>Glass blur <output id="glassBlurValue">10px</output></span><input id="settingGlassBlur" type="range" min="0" max="24" step="1"></label>
          <label class="settings-field"><span>Surface style</span><select id="settingSurfaceStyle"><option value="glass">Liquid glass</option><option value="solid">Solid</option><option value="minimal">Minimal</option><option value="flat">Flat</option></select></label>
          <label class="settings-check"><input id="settingCompactCards" type="checkbox"><span>Compact cards</span></label>
          <label class="settings-check"><input id="settingReducedMotion" type="checkbox"><span>Reduce motion</span></label>
        </section>

        <section class="settings-section"><h3>Performance &amp; controls</h3>
          <label class="settings-check"><input id="settingLightweight" type="checkbox"><span>Lightweight mode</span></label>
          <label class="settings-check"><input id="settingContextMenu" type="checkbox"><span>Use the custom right-click menu</span></label>
        </section>

  
      </div>
      <div class="settings-footer">
        <button class="settings-reset" id="settingsReset" type="button">Reset preferences</button>
      </div>`;
    const header = document.getElementById('siteHeader');
    if (!header) return;
    document.body.classList.add('settings-page');
    document.title = 'Settings (Beta test) | humming[bird]Tech';
    header.insertAdjacentElement('afterend', panel);
    organizeSettingsSections(panel);
    initializeBackgroundPicker(panel);
    initializeBackgroundImagePicker(panel);
    document.getElementById('settingsExport').addEventListener('click', exportSiteData);
    document.getElementById('settingsImport').addEventListener('click', () => document.getElementById('settingsImportFile').click());
    document.getElementById('settingsImportFile').addEventListener('change', importSiteDataFile);
    document.getElementById('settingsSearch').addEventListener('input', event => filterSettingsSections(event.target.value));
    document.getElementById('settingsReset').addEventListener('click', () => {
      settings = { ...DEFAULTS, eventStates: {}, pastAccentColors: [] };
      try { localStorage.removeItem(SLOW_DEVICE_PROMPT_KEY); } catch (_) {}
      if (customBackgroundImage) URL.revokeObjectURL(customBackgroundImage);
      customBackgroundImage = '';
      customBackgroundImageIsLight = false;
      deleteStoredBackgroundImage().catch(error => console.info('Could not clear the saved PNG background:', error));
      if (emergencyOverlayActive) exitEmergencyDisguise();
      saveSettings();
      applySettings();
      syncSettingsControls();
    });
    const bindings = {
      settingBackground: 'background', settingMovingBackground: 'movingBackground', settingSpaceBackground: 'spaceBackground', settingAutoAccent: 'autoAccent', settingAccent: 'accent',
      settingCustomBackground: 'customBackground', settingCustomAccent: 'customAccent',
      settingFontScale: 'fontScale', settingCornerRadius: 'cornerRadius',
      settingGlassOpacity: 'glassOpacity', settingGlassBlur: 'glassBlur',
      settingLiquidGlassPreset: 'liquidGlassPreset',
      settingLiquidGlassTintColor: 'liquidGlassTintColor',
      settingLiquidGlassTintIntensity: 'liquidGlassTintIntensity',
      settingSurfaceStyle: 'surfaceStyle', settingCompactCards: 'compactCards',
      settingReducedMotion: 'reducedMotion', settingLightweight: 'lightweight',
      settingContextMenu: 'customContextMenu', settingShowRecentlyPlayed: 'showRecentlyPlayed',
      settingHideGameThumbnails: 'hideGameThumbnails', settingShowExplicitWords: 'showExplicitWords', settingLogoClickGame: 'logoClickGame', settingDisguiseTitle: 'disguiseTitle',
      settingDisguiseFaviconUrl: 'disguiseFaviconUrl', settingEmergencyTemplate: 'emergencyTemplate',
      settingDisguiseOnLeave: 'disguiseOnLeave', settingStayDisguisedOnReturn: 'stayDisguisedOnReturn',
    };
    Object.entries(bindings).forEach(([id, key]) => {
      const control = document.getElementById(id);
      if (!control) return;
      if (control.tagName === 'SELECT') {
        control.addEventListener('change', () => updateSettingFromControl(control, key));
      } else {
        control.addEventListener('input', () => updateSettingFromControl(control, key));
        control.addEventListener('change', () => updateSettingFromControl(control, key));
      }
    });
    const chatNotifyControl = document.getElementById('settingChatNotifications');
    const chatNotifyHelp = document.getElementById('settingChatNotificationsHelp');
    const chatNotifyHelpDefault = chatNotifyHelp ? chatNotifyHelp.textContent : '';
    const chatNotifySupported = 'Notification' in window;
    if (chatNotifyControl && !chatNotifySupported) {
      chatNotifyControl.disabled = true;
      if (chatNotifyHelp) chatNotifyHelp.textContent = 'This browser does not support notifications.';
    }
    if (chatNotifyControl) {
      chatNotifyControl.addEventListener('change', async () => {
        if (chatNotifyHelp) chatNotifyHelp.textContent = chatNotifyHelpDefault;
        if (!chatNotifySupported) {
          settings.chatNotifications = false;
          saveSettings();
          syncSettingsControls();
          if (chatNotifyHelp) chatNotifyHelp.textContent = 'This browser does not support notifications.';
          return;
        }
        if (!chatNotifyControl.checked) {
          settings.chatNotifications = false;
          saveSettings();
          syncSettingsControls();
          return;
        }
        chatNotifyControl.disabled = true;
        let permission = Notification.permission === 'granted' || Notification.permission === 'denied' ? Notification.permission : 'default';
        if (permission === 'default') permission = await requestChatNotificationPermission();
        chatNotifyControl.disabled = false;
        settings.chatNotifications = permission === 'granted';
        if (permission === 'granted') {
          try { localStorage.setItem('humming-chat-notify-prompted', '1'); } catch (_) {}
        }
        saveSettings();
        syncSettingsControls();
        if (chatNotifyHelp) {
          if (permission === 'denied') chatNotifyHelp.textContent = 'Notifications are blocked. Allow them for this site in your browser settings.';
          else if (permission !== 'granted') chatNotifyHelp.textContent = 'Notifications were not enabled. Turn the switch on to try again.';
        }
      });
    }
    document.querySelectorAll('[data-background-style]').forEach(button => {
      button.addEventListener('click', () => {
        const nextStyle = button.dataset.backgroundStyle;
        if (!['gradient', 'flat', 'liquid', 'image', 'moving', 'space'].includes(nextStyle)) return;
        if (nextStyle === 'image') {
          // Select the saved image immediately when one exists, then open the picker to replace it.
          if (customBackgroundImage) {
            settings.backgroundStyle = 'image';
            saveSettings();
            applySettings();
            syncSettingsControls();
          }
          document.getElementById('settingBackgroundPng')?.click();
          return;
        }
        settings.backgroundStyle = nextStyle;
        normalizeBackgroundForStyle(nextStyle);
        saveSettings();
        applySettings();
        syncSettingsControls();
      });
    });

    document.getElementById('settingEmergencyKeyButton').addEventListener('click', beginEmergencyKeyCapture);
    document.getElementById('resetEmergencyKey').addEventListener('click', () => {
      settings.emergencyKey = DEFAULTS.emergencyKey;
      saveSettings();
      updateEmergencyKeyButton();
    });
    document.getElementById('previewEmergencyDisguise').addEventListener('click', () => {
      if (emergencyOverlayActive) exitEmergencyDisguise();
      else enterEmergencyDisguise(true);
    });
    document.getElementById('applyTabDisguise').addEventListener('click', () => {
      const choice = document.getElementById('settingDisguiseChoice')?.value || '';
      const preset = BUILT_IN_TAB_PRESETS[choice];
      if (!preset) {
        window.alert('Choose a tab disguise first.');
        return;
      }
      settings.disguiseTitle = preset.title;
      if (['classroom', 'khan', 'youtube', 'wikipedia', 'desmos', 'gmail'].includes(choice)) {
        settings.emergencyTemplate = choice;
      }
      settings.disguiseFaviconUrl = getPresetFaviconUrl(preset);
      settings.disguiseFaviconData = '';
      settings.tabDisguiseActive = true;
      saveSettings();
      syncSettingsControls();
    });
    document.getElementById('clearTabDisguise').addEventListener('click', clearTabDisguise);

    renderEventsSettings();
    syncSettingsControls();
    loadEventsCatalog();
  }

  function initializeBackgroundPicker(panel) {
    const picker = panel.querySelector('#backgroundPicker');
    const select = panel.querySelector('#settingBackground');
    if (!picker || !select || picker.dataset.initialized === 'true') return;
    picker.dataset.initialized = 'true';

    // Use one real native select. The former custom button/listbox duplicated it
    // and could leave an empty Background row when special modes hid the picker.
    picker.querySelectorAll('#settingBackgroundTrigger, #settingBackgroundMenu').forEach(element => element.remove());
    select.hidden = false;
    select.removeAttribute('aria-hidden');
    select.removeAttribute('tabindex');
    select.style.removeProperty('display');
  }
  function updateBackgroundPicker() {
    const picker = document.getElementById('backgroundPicker');
    const select = document.getElementById('settingBackground');
    if (!picker || !select) return;
    const mode = settings.backgroundStyle;
    const visibleGroup = mode === 'gradient' ? 'gradient' : mode === 'flat' ? 'flat' : 'all';
    const isSpecialBackground = ['image', 'moving', 'space', 'liquid'].includes(mode);
    const backgroundField = document.querySelector('.settings-background-field');
    if (backgroundField) backgroundField.hidden = isSpecialBackground;
    picker.hidden = isSpecialBackground;
    const movingField = document.getElementById('movingBackgroundField');
    if (movingField) movingField.hidden = mode !== 'moving';
    const spaceField = document.getElementById('spaceBackgroundField');
    if (spaceField) spaceField.hidden = mode !== 'space';
    const liquidGlassField = document.getElementById('liquidGlassBackgroundField');
    if (liquidGlassField) liquidGlassField.hidden = mode !== 'liquid';
    updateLiquidGlassControls();

    picker.querySelectorAll('.settings-background-group').forEach(group => {
      group.hidden = visibleGroup !== 'all' && group.dataset.backgroundGroup !== visibleGroup;
    });
    select.querySelectorAll('optgroup').forEach(group => {
      const groupType = group.label.toLowerCase().includes('gradient') ? 'gradient' : 'flat';
      group.hidden = visibleGroup !== 'all' && groupType !== visibleGroup;
    });

    const customField = document.getElementById('customBackgroundField');
    if (customField) customField.hidden = isSpecialBackground || (mode !== 'flat' && settings.background !== 'custom');
    updateBackgroundImageControl();

    const trigger = picker.querySelector('#settingBackgroundTrigger');
    const label = trigger?.querySelector('.settings-background-trigger-label');
    const selected = select.selectedOptions?.[0];
    if (label) label.textContent = selected?.textContent || 'Choose a background';
    if (trigger) trigger.setAttribute('aria-label', `Background: ${selected?.textContent || 'Choose a background'}`);
    picker.querySelectorAll('.settings-background-option').forEach(item => {
      const isSelected = item.dataset.backgroundValue === select.value;
      item.setAttribute('aria-selected', String(isSelected));
      item.classList.toggle('is-selected', isSelected);
    });
  }

  function updateLiquidGlassControls() {
    const presetControl = document.getElementById('settingLiquidGlassPreset');
    const tintColorField = document.getElementById('liquidGlassTintColorField');
    const tintIntensityField = document.getElementById('liquidGlassTintIntensityField');
    const isCustom = settings.liquidGlassPreset === 'custom';
    if (presetControl) presetControl.value = settings.liquidGlassPreset;
    if (tintColorField) tintColorField.hidden = !isCustom;
    if (tintIntensityField) tintIntensityField.hidden = !isCustom;
    const tintColor = document.getElementById('settingLiquidGlassTintColor');
    if (tintColor) tintColor.value = settings.liquidGlassTintColor;
    const intensity = document.getElementById('settingLiquidGlassTintIntensity');
    if (intensity) intensity.value = String(settings.liquidGlassTintIntensity);
    const output = document.getElementById('liquidGlassTintIntensityValue');
    if (output) output.textContent = settings.liquidGlassTintIntensity + '%';
  }

  function openSettings() {
    const settingsUrl = new URL('settings.html', SITE_ROOT_URL);
    if (location.pathname.endsWith('/settings.html')) {
      document.getElementById('siteSettingsPanel')?.scrollIntoView({
        behavior: settings.reducedMotion || settings.lightweight ? 'auto' : 'smooth',
        block: 'start'
      });
      return;
    }
    location.assign(settingsUrl.href);
  }

  function organizeSettingsSections(panel) {
    const grid = panel.querySelector('.settings-panel-grid');
    if (!grid || grid.dataset.organized === 'true') return;
    const definitions = [
      { id: 'appearance', label: 'Appearance', headings: ['Appearance', 'Interface'] },
      { id: 'events', label: 'Events', headings: ['Events'] },
      { id: 'games', label: 'Games', headings: ['Display', 'Home logo game', 'Game browsing'] },
      { id: 'chat', label: 'Chat', headings: ['Chat'] },
      { id: 'overlay', label: 'Screen overlay', headings: ['Screen Overlay'] },
      { id: 'performance', label: 'Performance', headings: ['Performance & controls'] },
      { id: 'data', label: 'Data & backup', headings: ['Backup & restore'] }
    ];
    const sections = [...grid.querySelectorAll(':scope > .settings-section')];
    const nav = document.createElement('nav');
    nav.className = 'settings-category-nav';
    nav.setAttribute('aria-label', 'Settings categories');
    const remaining = new Set(sections);

    definitions.forEach(definition => {
      const category = document.createElement('div');
      category.className = 'settings-category-panel';
      category.dataset.settingsCategory = definition.id;
      const matches = sections.filter(section => {
        const heading = section.querySelector('h3')?.textContent.trim() || '';
        return definition.headings.includes(heading);
      });
      matches.forEach(section => {
        category.appendChild(section);
        remaining.delete(section);
      });
      if (!matches.length) return;

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'settings-category-button';
      button.dataset.settingsCategory = definition.id;
      button.textContent = definition.label;
      button.setAttribute('aria-controls', `settings-category-${definition.id}`);
      button.addEventListener('click', () => {
        const search = panel.querySelector('#settingsSearch');
        if (search) search.value = '';
        filterSettingsSections('');
        setActiveSettingsCategory(panel, definition.id);
        category.scrollIntoView({
          behavior: settings.reducedMotion || settings.lightweight ? 'auto' : 'smooth',
          block: 'start'
        });
      });
      category.id = `settings-category-${definition.id}`;
      nav.appendChild(button);
      grid.appendChild(category);
    });

    if (remaining.size) {
      const category = document.createElement('div');
      category.className = 'settings-category-panel';
      category.dataset.settingsCategory = 'other';
      category.id = 'settings-category-other';
      remaining.forEach(section => category.appendChild(section));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'settings-category-button';
      button.dataset.settingsCategory = 'other';
      button.textContent = 'Other';
      button.setAttribute('aria-controls', category.id);
      button.addEventListener('click', () => {
        const search = panel.querySelector('#settingsSearch');
        if (search) search.value = '';
        filterSettingsSections('');
        setActiveSettingsCategory(panel, 'other');
        category.scrollIntoView({
          behavior: settings.reducedMotion || settings.lightweight ? 'auto' : 'smooth',
          block: 'start'
        });
      });
      nav.appendChild(button);
      grid.appendChild(category);
    }

    grid.classList.add('settings-category-content');
    grid.dataset.organized = 'true';
    const layout = document.createElement('div');
    layout.className = 'settings-layout';
    grid.parentNode.insertBefore(layout, grid);
    layout.append(nav, grid);
    panel.dataset.activeCategory = 'appearance';
    filterSettingsSections('');
    bindSettingsCategoryScrollSpy(panel);
  }

  function setActiveSettingsCategory(panel, categoryId) {
    if (!panel || !categoryId) return;
    panel.dataset.activeCategory = categoryId;
    panel.querySelectorAll('.settings-category-button').forEach(button => {
      const active = button.dataset.settingsCategory === categoryId;
      button.setAttribute('aria-pressed', String(active));
      if (active) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
  }

  function bindSettingsCategoryScrollSpy(panel) {
    const categories = [...panel.querySelectorAll('.settings-category-panel')];
    if (!categories.length || panel.dataset.scrollSpyBound === 'true') return;
    panel.dataset.scrollSpyBound = 'true';

    const updateActiveFromScroll = () => {
      const search = panel.querySelector('#settingsSearch');
      if (search?.value.trim()) return;

      const marker = Math.max(150, Math.min(300, window.innerHeight * 0.34));
      let active = categories[0];

      categories.forEach(category => {
        const rect = category.getBoundingClientRect();
        if (rect.top <= marker) active = category;
      });

      const atPageBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      if (atPageBottom) active = categories[categories.length - 1];
      setActiveSettingsCategory(panel, active.dataset.settingsCategory);
    };

    let scheduled = false;
    const scheduleUpdate = () => {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(() => {
        scheduled = false;
        updateActiveFromScroll();
      });
    };
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    updateActiveFromScroll();
  }

  function filterSettingsSections(query) {
    const panel = document.getElementById('siteSettingsPanel');
    if (!panel) return;
    const needle = String(query || '').trim().toLowerCase();
    const searching = needle.length > 0;
    const activeCategory = panel.dataset.activeCategory || 'appearance';
    const categoryPanels = [...panel.querySelectorAll('.settings-category-panel')];

    categoryPanels.forEach(category => {
      let categoryVisible = false;
      category.querySelectorAll('.settings-section').forEach(section => {
        const heading = section.querySelector('h3')?.textContent.toLowerCase() || '';
        const headingMatches = !searching || heading.includes(needle);
        let visible = 0;
        section.querySelectorAll('.settings-field, .settings-range, .settings-check, .settings-action-row, .settings-description, .settings-preset-grid, .settings-past-colors, .settings-preset-manager').forEach(row => {
          const match = !searching || headingMatches || row.textContent.toLowerCase().includes(needle);
          row.hidden = !match;
          if (match) visible++;
        });
        section.hidden = visible === 0;
        if (visible) categoryVisible = true;
      });
      // Keep every category in the page during normal browsing. Search is the
      // only mode that temporarily hides categories without matching settings.
      category.hidden = searching && !categoryVisible;
      const button = panel.querySelector(`.settings-category-button[data-settings-category="${category.dataset.settingsCategory}"]`);
      if (button) button.hidden = searching && !categoryVisible;
    });

    if (!searching) {
      const active = panel.querySelector(`.settings-category-panel[data-settings-category="${activeCategory}"]`);
      if (active) setActiveSettingsCategory(panel, activeCategory);
    }
  }

  function clearLegacyAccountData() {
    // Remove values created by the old local-only account controls.
    ['hummingbird_account_id_v1', 'hummingbird_account_name_v1', 'hummingbird_account_tier_v1'].forEach(key => {
      try { localStorage.removeItem(key); } catch (_) {}
    });
  }

  function exportSiteData() {
    const storage = {};
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (key !== null && !key.startsWith('hummingbird_account_')) storage[key] = localStorage.getItem(key);
    }
    const backup = {
      format: 'hummingbird-site-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      storage
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hummingbird-site-backup.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function importSiteDataFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed && ['hummingbird-site-backup', 'hummingbird-account-backup'].includes(parsed.format) && parsed.storage && typeof parsed.storage === 'object' && !Array.isArray(parsed.storage)) {
        localStorage.clear();
        for (const [key, value] of Object.entries(parsed.storage)) {
          if (typeof value === 'string' && !key.startsWith('hummingbird_account_')) localStorage.setItem(key, value);
        }
      } else if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        // Continue to accept older settings-only exports from previous versions.
        const allowed = new Set(Object.keys(DEFAULTS));
        const cleaned = {};
        for (const [key, value] of Object.entries(parsed)) {
          if (allowed.has(key) && typeof value === typeof DEFAULTS[key]) cleaned[key] = value;
        }
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(cleaned));
      } else {
        throw new Error('This file is not a Hummingbird site-data backup.');
      }
      clearLegacyAccountData();
      settings = readSettings();
      if (emergencyOverlayActive) exitEmergencyDisguise();
      saveSettings();
      applySettings();
      syncSettingsControls();
      window.alert('Site data restored. The page will reload so saved game data can be re-read.');
      window.location.reload();
    } catch (error) {
      window.alert('Could not restore site data: ' + error.message);
    } finally {
      event.target.value = '';
    }
  }

  function recordPastAccentColor(color) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return;
    settings.pastAccentColors = [color, ...(settings.pastAccentColors || []).filter(item => item.toLowerCase() !== color.toLowerCase())].slice(0, 10);
  }

  function updateAccentControls() {
    const automatic = settings.autoAccent === true;
    const help = document.getElementById('settingAccentModeHelp');
    if (help) {
      help.textContent = automatic
        ? 'Automatic accent is on. Choose a preset or custom color below to switch to manual mode.'
        : 'Manual accent is on. Turn automatic mode back on to match the selected background.';
    }
    const controls = document.querySelector('.settings-accent-controls');
    if (controls) controls.dataset.mode = automatic ? 'automatic' : 'manual';
  }

  function renderPastAccentColors() {
    const container = document.getElementById('pastAccentColors');
    if (!container) return;
    container.replaceChildren();
    (settings.pastAccentColors || []).forEach(color => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'past-accent-swatch';
      button.style.setProperty('--swatch-color', color);
      button.title = `Use ${color}`;
      button.setAttribute('aria-label', `Use accent color ${color}`);
      button.addEventListener('click', () => {
        settings.customAccent = color;
        settings.accent = 'custom';
        settings.autoAccent = false;
        recordPastAccentColor(color);
        saveSettings();
        applySettings();
        syncSettingsControls();
      });
      container.appendChild(button);
    });
    if (!container.children.length) {
      const empty = document.createElement('span');
      empty.className = 'settings-muted';
      empty.textContent = 'Your recent custom colors will appear here.';
      container.appendChild(empty);
    }
    updateAccentControls();
  }

  const BUILT_IN_TAB_PRESETS = {
    classroom: {
      title: 'Home - Classroom',
      domain: 'classroom.google.com',
      faviconUrl: 'https://ssl.gstatic.com/classroom/favicon.png'
    },
    khan: { title: 'Khan Academy', domain: 'khanacademy.org' },
    docs: {
      title: 'Google Docs',
      domain: 'docs.google.com',
      faviconUrl: 'img/humming.png?v=20261222-favicon-pixel-bird-v3'
    },
    youtube: { title: 'YouTube', domain: 'youtube.com' },
    wikipedia: { title: 'Wikipedia', domain: 'wikipedia.org' },
    desmos: { title: 'Desmos', domain: 'desmos.com' },
    quizlet: { title: 'Quizlet', domain: 'quizlet.com' },
    gmail: {
      title: 'Gmail',
      domain: 'mail.google.com'
    },
    drive: {
      title: 'Google Drive',
      domain: 'drive.google.com',
      faviconUrl: 'img/humming.png?v=20261222-favicon-pixel-bird-v3'
    },
    canvas: { title: 'Canvas', domain: 'instructure.com' }
  };

  function getPresetFaviconUrl(preset) {
    return preset && typeof preset.faviconUrl === 'string' && preset.faviconUrl
      ? preset.faviconUrl
      : DEFAULT_FAVICON;
  }

  function getBuiltInPresetForTitle(title) {
    if (title === 'Google Classroom') return BUILT_IN_TAB_PRESETS.classroom;
    return Object.values(BUILT_IN_TAB_PRESETS).find(preset => preset.title === title) || null;
  }

  function clearTabDisguise() {
    settings.disguiseTitle = '';
    settings.disguiseFaviconUrl = '';
    settings.disguiseFaviconData = '';
    settings.tabDisguiseActive = false;
    saveSettings();
    syncSettingsControls();
    applyTabDisguise();
  }

  function setFavicon(href) {
    const link = getFaviconLink();
    const source = String(href || '');
    link.rel = 'icon';
    link.type = source.startsWith('data:image/svg+xml') || /\.svg(?:[?#]|$)/i.test(source)
      ? 'image/svg+xml'
      : 'image/png';
    link.href = source || DEFAULT_FAVICON;
  }

  function getFaviconLink() {
    let link = document.querySelector('link[rel~="icon"], link[rel="shortcut icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    if (!originalFaviconHref) originalFaviconHref = link.href || DEFAULT_FAVICON;
    return link;
  }

  function applyTabDisguise() {
    if (emergencyOverlayActive) return;
    getFaviconLink();
    if (settings.tabDisguiseActive) {
      document.title = settings.disguiseTitle || originalDocumentTitle;
      const preset = getBuiltInPresetForTitle(settings.disguiseTitle);
      // Only Google Classroom changes the favicon. Every other disguise keeps
      // the page's regular site icon, even when an older saved setting contains one.
      if (preset === BUILT_IN_TAB_PRESETS.classroom) {
        setFavicon(preset.faviconUrl);
      } else {
        setFavicon(originalFaviconHref || DEFAULT_FAVICON);
      }
    } else {
      document.title = originalDocumentTitle;
      setFavicon(originalFaviconHref || DEFAULT_FAVICON);
    }
  }

  function handleFaviconUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      window.alert('Please choose a favicon smaller than 512 KB.');
      event.target.value = '';
      return;
    }
    readImageFile(file).then(dataUrl => {
      settings.disguiseFaviconData = dataUrl;
      settings.disguiseFaviconUrl = '';
      saveSettings();
      syncSettingsControls();
      applyTabDisguise();
    }).catch(error => window.alert(error.message));
  }

  function readImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) { reject(new Error('Choose a valid image file.')); return; }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('The image could not be read.'));
      reader.readAsDataURL(file);
    });
  }

  function updateEmergencyKeyButton() {
    const button = document.getElementById('settingEmergencyKeyButton');
    const help = document.getElementById('emergencyKeyHelp');
    if (button) button.textContent = isCapturingEmergencyKey ? 'Press a key…' : `Change shortcut (${settings.emergencyKey})`;
    if (help && !isCapturingEmergencyKey) help.textContent = 'Choose one key to show the cover. Press Escape at any time to hide it.';
  }

  function beginEmergencyKeyCapture() {
    isCapturingEmergencyKey = true;
    updateEmergencyKeyButton();
    const help = document.getElementById('emergencyKeyHelp');
    if (help) help.textContent = 'Now press the key you want to use. Modifier and browser-reserved keys cannot be assigned.';
  }

  function isEditableTarget(target) {
    return Boolean(target && (target.isContentEditable || target.closest?.('input, textarea, select, [contenteditable="true"]')));
  }

  function handleEmergencyKeydown(event) {
    if (event.key === 'Escape' && emergencyOverlayActive) {
      event.preventDefault();
      event.stopImmediatePropagation();
      exitEmergencyDisguise();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.repeat) return;
    if (isCapturingEmergencyKey && !isEditableTarget(event.target)) {
      const key = event.key;
      const reserved = ['Escape', 'Tab', 'Enter', ' ', 'F1', 'F3', 'F4', 'F5', 'F6', 'F7', 'F11', 'F12', 'Backspace', 'Delete'];
      const allowedFunctionKey = ['F2', 'F8', 'F9', 'F10'].includes(key);
      if (!reserved.includes(key) && (key.length === 1 || allowedFunctionKey)) {
        event.preventDefault();
        settings.emergencyKey = key;
        isCapturingEmergencyKey = false;
        saveSettings();
        updateEmergencyKeyButton();
      }
      return;
    }
    if (isCapturingEmergencyKey || isEditableTarget(event.target)) return;
    if (event.key.toLowerCase() === String(settings.emergencyKey).toLowerCase()) {
      event.preventDefault();
      if (emergencyOverlayActive) exitEmergencyDisguise();
      else enterEmergencyDisguise(false);
    }
  }

  const EMERGENCY_IMAGE_FILES = {
    classroom: 'google-classroom',
    khan: 'khan-academy',
    youtube: 'youtube',
    wikipedia: 'wikipedia',
    desmos: 'desmos',
    gmail: 'gmail'
  };

  function emergencyPresetDetails() {
    const key = EMERGENCY_IMAGE_FILES[settings.emergencyTemplate] ? settings.emergencyTemplate : 'classroom';
    return BUILT_IN_TAB_PRESETS[key] || BUILT_IN_TAB_PRESETS.classroom;
  }

  function emergencyScreenMarkup() {
    const key = EMERGENCY_IMAGE_FILES[settings.emergencyTemplate] ? settings.emergencyTemplate : 'classroom';
    const fileBase = EMERGENCY_IMAGE_FILES[key];
    const label = emergencyPresetDetails().title;
    return `
      <img class="emergency-cover-image" data-cover-base="${escapeAttribute(fileBase)}" src="img/overlays/${escapeAttribute(fileBase)}.png" alt="${escapeAttribute(label)}" draggable="false">
      <div class="emergency-cover-missing" hidden>
        <strong>Cover image not found</strong>
        <span>Add <code>img/overlays/${escapeAttribute(fileBase)}.png</code> (or a JPG, JPEG, WebP, or AVIF) to the site's <code>img/overlays/</code> folder.</span>
      </div>
      <button class="emergency-overlay-hint" type="button" aria-label="Hide screen overlay">Press Escape to hide overlay</button>`;
  }

  function enterEmergencyDisguise(preview) {
    emergencyOverlayActive = true;
    emergencyPreviewActive = Boolean(preview);
    let overlay = document.getElementById('emergencyDisguiseOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'emergencyDisguiseOverlay';
      overlay.className = 'emergency-disguise-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      document.body.appendChild(overlay);
    }
    overlay.innerHTML = emergencyScreenMarkup();
    const coverImage = overlay.querySelector('.emergency-cover-image');
    const missingCover = overlay.querySelector('.emergency-cover-missing');
    if (coverImage && missingCover) {
      const extensions = ['png', 'jpg', 'jpeg', 'webp', 'avif'];
      let extensionIndex = 0;
      coverImage.addEventListener('error', () => {
        extensionIndex += 1;
        if (extensionIndex < extensions.length) {
          coverImage.src = `img/overlays/${coverImage.dataset.coverBase}.${extensions[extensionIndex]}`;
          return;
        }
        coverImage.hidden = true;
        missingCover.hidden = false;
      });
    }
    const hideButton = overlay.querySelector('.emergency-overlay-hint');
    hideButton?.addEventListener('click', exitEmergencyDisguise);
    overlay.setAttribute('aria-hidden', 'false');
    overlay.classList.add('is-visible');
    document.body.classList.add('emergency-disguise-active');
    const details = emergencyPresetDetails();
    document.title = details.title;
    setFavicon(getPresetFaviconUrl(details));
  }

  function exitEmergencyDisguise() {
    emergencyOverlayActive = false;
    emergencyPreviewActive = false;
    const overlay = document.getElementById('emergencyDisguiseOverlay');
    if (overlay) { overlay.classList.remove('is-visible'); overlay.setAttribute('aria-hidden', 'true'); }
    document.body.classList.remove('emergency-disguise-active');
    applyTabDisguise();
  }

  function handleAutomaticEmergencyDisguise() {
    if (!settings.disguiseOnLeave) return;
    if (document.visibilityState === 'hidden') {
      if (!emergencyOverlayActive) enterEmergencyDisguise(false);
      return;
    }
    if (document.visibilityState === 'visible' && emergencyOverlayActive && !settings.stayDisguisedOnReturn) {
      exitEmergencyDisguise();
    }
  }

  function updateSettingFromControl(control, key) {
    const automaticAccentBeforeChange = settings.autoAccent === true;
    const isCheckbox = control.type === 'checkbox';
    settings[key] = isCheckbox ? control.checked : (control.type === 'range' || control.type === 'number' ? Number(control.value) : control.value);
    if (key === 'customBackground') {
      settings.background = 'custom';
      const backgroundSelect = document.getElementById('settingBackground');
      if (backgroundSelect) backgroundSelect.value = 'custom';
    }
    // Changing the background must not switch an existing automatic accent
    // preference into manual mode. Only deliberate accent edits do that.
    if (key === 'background' || key === 'customBackground') {
      settings.autoAccent = automaticAccentBeforeChange;
      const automaticControl = document.getElementById('settingAutoAccent');
      if (automaticControl) automaticControl.checked = automaticAccentBeforeChange;
    }
    if (key === 'accent' || key === 'customAccent') {
      settings.autoAccent = false;
    }
    if (key === 'customAccent') {
      settings.accent = 'custom';
      recordPastAccentColor(settings.customAccent);
      const accentSelect = document.getElementById('settingAccent');
      if (accentSelect) accentSelect.value = 'custom';
    }
    if (key === 'surfaceStyle') settings.liquidGlass = settings.surfaceStyle === 'glass';
    saveSettings();
    applySettings();
    updateBackgroundPicker();
    syncMovingBackgroundOptions();
    if (key === 'background' || key === 'customBackground' || key === 'autoAccent') {
      const automaticControl = document.getElementById('settingAutoAccent');
      if (automaticControl) automaticControl.checked = settings.autoAccent === true;
      updateAccentControls();
    }
    updateRangeOutputs();
    updateLiquidGlassControls();
    renderPastAccentColors();
    if (key === 'emergencyTemplate' && emergencyOverlayActive) enterEmergencyDisguise(emergencyPreviewActive);
  }

  function updateRangeOutputs() {
    const radius = document.getElementById('cornerRadiusValue');
    const opacity = document.getElementById('glassOpacityValue');
    const blur = document.getElementById('glassBlurValue');
    if (radius) radius.textContent = `${settings.cornerRadius}px`;
    if (opacity) opacity.textContent = `${settings.glassOpacity}%`;
    if (blur) blur.textContent = `${settings.glassBlur}px`;
    const tintIntensity = document.getElementById('liquidGlassTintIntensityValue');
    if (tintIntensity) tintIntensity.textContent = `${settings.liquidGlassTintIntensity}%`;
  }

  function syncSettingsControls() {
    const chatNotifyOn = typeof Notification !== 'undefined' && Notification.permission === 'granted' && settings.chatNotifications === true;
    const values = {
      settingBackground: settings.background, settingMovingBackground: effectiveMovingBackground(), settingSpaceBackground: settings.spaceBackground, settingAutoAccent: settings.autoAccent, settingAccent: settings.accent, settingCustomBackground: settings.customBackground,
      settingCustomAccent: settings.customAccent, settingFontScale: settings.fontScale,
      settingCornerRadius: settings.cornerRadius, settingGlassOpacity: settings.glassOpacity,
      settingGlassBlur: settings.glassBlur,
      settingLiquidGlassPreset: settings.liquidGlassPreset,
      settingLiquidGlassTintColor: settings.liquidGlassTintColor,
      settingLiquidGlassTintIntensity: settings.liquidGlassTintIntensity,
      settingSurfaceStyle: settings.surfaceStyle,
      settingCompactCards: settings.compactCards, settingReducedMotion: settings.reducedMotion,
      settingLightweight: settings.lightweight, settingContextMenu: settings.customContextMenu,
      settingShowRecentlyPlayed: settings.showRecentlyPlayed, settingHideGameThumbnails: settings.hideGameThumbnails,
      settingShowExplicitWords: settings.showExplicitWords,
      settingChatNotifications: chatNotifyOn,
      settingLogoClickGame: settings.logoClickGame,
      settingEmergencyTemplate: settings.emergencyTemplate, settingDisguiseOnLeave: settings.disguiseOnLeave,
      settingStayDisguisedOnReturn: settings.stayDisguisedOnReturn,
    };
    Object.entries(values).forEach(([id, value]) => {
      const control = document.getElementById(id);
      if (!control) return;
      if (control.type === 'checkbox') control.checked = Boolean(value);
      else control.value = String(value);
    });
    const disguiseChoice = document.getElementById('settingDisguiseChoice');
    if (disguiseChoice) {
      disguiseChoice.value = Object.entries(BUILT_IN_TAB_PRESETS)
        .find(([, preset]) => preset.title === settings.disguiseTitle)?.[0] || '';
    }
    document.querySelectorAll('[data-background-style]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.backgroundStyle === settings.backgroundStyle));
    });
    updateBackgroundPicker();
    updateRangeOutputs();
    updateHeaderLabels();
    renderPastAccentColors();
    updateEmergencyKeyButton();
    applyTabDisguise();
    document.querySelectorAll('[data-event-toggle]').forEach(input => {
      input.checked = eventEnabled(input.dataset.eventToggle);
    });
    syncMovingBackgroundOptions();
  }

  function injectContextMenu() {
    if (document.getElementById('customContextMenu')) return;
    contextMenuElement = document.createElement('div');
    contextMenuElement.id = 'customContextMenu';
    contextMenuElement.className = 'custom-context-menu';
    contextMenuElement.setAttribute('role', 'menu');
    document.body.appendChild(contextMenuElement);

    document.addEventListener('contextmenu', event => {
      if (!settings.customContextMenu) return;
      event.preventDefault();
      contextImage = event.target instanceof HTMLImageElement ? event.target : event.target.closest?.('img') || null;
      renderContextMenu();
      contextMenuElement.style.display = 'block';
      const rect = contextMenuElement.getBoundingClientRect();
      const left = Math.max(8, Math.min(event.clientX, window.innerWidth - rect.width - 8));
      const top = Math.max(8, Math.min(event.clientY, window.innerHeight - rect.height - 8));
      contextMenuElement.style.left = `${left}px`;
      contextMenuElement.style.top = `${top}px`;
    });

    document.addEventListener('click', hideContextMenu);
    document.addEventListener('scroll', hideContextMenu, true);
    window.addEventListener('resize', hideContextMenu);
    contextMenuElement.addEventListener('click', handleContextMenuAction);
  }


  function openErudaConsole() {
    const initializeConsole = () => {
      if (!window.eruda) throw new Error('Eruda did not finish loading.');
      if (!erudaInitialized) {
        window.eruda.init();
        erudaInitialized = true;
      }
      window.eruda.show();
    };

    if (window.eruda) {
      initializeConsole();
      return Promise.resolve();
    }
    if (!erudaLoadPromise) {
      erudaLoadPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn-games-html.humming6ird-9.workers.dev/npm/eruda';
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Could not load Eruda. Check your connection and try again.'));
        document.head.appendChild(script);
      }).catch(error => {
        erudaLoadPromise = null;
        throw error;
      });
    }
    return erudaLoadPromise.then(initializeConsole);
  }

  function renderContextMenu() {
    const selection = window.getSelection()?.toString().trim() || '';
    const imageItems = contextImage ? `
      <div class="context-divider"></div>
      <button class="context-item" type="button" data-action="save-image">Save image as…</button>
      <button class="context-item" type="button" data-action="copy-image-url">Copy image URL</button>
      <button class="context-item" type="button" data-action="copy-image-base64">Copy image base64 string</button>` : '';
    contextMenuElement.innerHTML = `
      <button class="context-item" type="button" data-action="back">Back</button>
      <button class="context-item" type="button" data-action="forward">Forward</button>
      <button class="context-item" type="button" data-action="reload">Reload</button>
      <div class="context-divider"></div>
      <button class="context-item" type="button" data-action="print">Print…</button>
      <button class="context-item" type="button" data-action="save-page">Save page as…</button>
      <button class="context-item" type="button" data-action="search" data-selection="${escapeAttribute(selection)}">Search the web</button>
      ${imageItems}
      <div class="context-divider"></div>
      <button class="context-item" type="button" data-action="eruda">Developer console (Eruda)</button>
      <button class="context-item" type="button" data-action="settings">Settings</button>`;
  }

  function escapeAttribute(value) {
    return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  }

  async function handleContextMenuAction(event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    event.stopPropagation();
    const action = button.dataset.action;
    const selectedImage = contextImage;
    hideContextMenu();
    try {
      switch (action) {
        case 'back': history.back(); break;
        case 'forward': history.forward(); break;
        case 'reload': location.reload(); break;
        case 'print': window.print(); break;
        case 'save-page': saveCurrentPage(); break;
        case 'search': {
          const query = button.dataset.selection || window.getSelection()?.toString() || 'HummingbirdTech';
          window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank', 'noopener,noreferrer');
          break;
        }
        case 'save-image': if (selectedImage) await saveImage(selectedImage); break;
        case 'copy-image-url': if (selectedImage) await copyText(selectedImage.currentSrc || selectedImage.src); break;
        case 'copy-image-base64': if (selectedImage) await copyImageAsBase64(selectedImage); break;
        case 'eruda': await openErudaConsole(); break;
        case 'settings': openSettings(); break;
      }
    } catch (error) {
      console.warn('Context menu action failed:', error);
      window.alert(error.message || 'That action could not be completed.');
    }
  }

  function hideContextMenu() {
    if (contextMenuElement) contextMenuElement.style.display = 'none';
    contextImage = null;
  }

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(String(text));
      return;
    }
    const field = document.createElement('textarea');
    field.value = String(text);
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('Clipboard access is not available in this browser.');
  }

  async function fetchImageBlob(image) {
    const url = image.currentSrc || image.src;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!response.ok) throw new Error(`The image could not be fetched (HTTP ${response.status}).`);
    return response.blob();
  }

  async function saveImage(image) {
    const blob = await fetchImageBlob(image);
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = (new URL(image.currentSrc || image.src)).pathname.split('/').pop() || 'image';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
  }

  async function copyImageAsBase64(image) {
    const blob = await fetchImageBlob(image);
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('The image could not be converted to base64.'));
      reader.readAsDataURL(blob);
    });
    await copyText(dataUrl);
  }

  function saveCurrentPage() {
    const blob = new Blob([document.documentElement.outerHTML], { type: 'text/html;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `${location.pathname.split('/').pop() || 'page'}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
  }

  function bindGlobalKeys() {
    document.addEventListener('keydown', handleEmergencyKeydown, true);
    const bindFrameShortcut = frame => {
      if (!(frame instanceof HTMLIFrameElement) || frame.dataset.emergencyKeyBound === 'true') return;
      frame.dataset.emergencyKeyBound = 'true';
      const bind = () => {
        try { frame.contentDocument?.addEventListener('keydown', handleEmergencyKeydown, true); } catch (_) {}
      };
      frame.addEventListener('load', bind);
      bind();
    };
    document.querySelectorAll('iframe').forEach(bindFrameShortcut);
    if ('MutationObserver' in window) {
      const frameObserver = new MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(node => {
          if (!(node instanceof Element)) return;
          if (node.matches?.('iframe')) bindFrameShortcut(node);
          node.querySelectorAll?.('iframe').forEach(bindFrameShortcut);
        }));
      });
      frameObserver.observe(document.body, { childList: true, subtree: true });
    }
    document.addEventListener('visibilitychange', handleAutomaticEmergencyDisguise);
    window.addEventListener('blur', () => {
      // A cross-origin iframe takes focus away from the parent window.
      // Defer the check until focus has settled, then ignore iframe focus:
      // clicking or typing inside chat frames/HummingWeb is not leaving the site.
      window.setTimeout(() => {
        if (!settings.disguiseOnLeave || emergencyOverlayActive) return;
        if (document.visibilityState === 'hidden') return; // visibilitychange handles actual tab switches
        if (document.activeElement instanceof HTMLIFrameElement) return;
        enterEmergencyDisguise(false);
      }, 0);
    });
    window.addEventListener('focus', () => {
      if (emergencyOverlayActive && !settings.stayDisguisedOnReturn && document.visibilityState === 'visible') exitEmergencyDisguise();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') hideContextMenu();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === ',') {
        event.preventDefault();
        openSettings();
      }
    });
  }

  // Keep these functions available to any existing page markup while moving
  // the controls into the shared site header.
  window.toggleLightweightEngine = toggleLightweightEngine;
  window.openHummingbirdSettings = openSettings;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
