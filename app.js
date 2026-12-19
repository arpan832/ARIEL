const greet = document.getElementById('greet');
const clock = document.getElementById('clock');
const todayLabel = document.getElementById('today-label');

function updateTime() {
    const now = new Date();
    const hour = now.getHours();
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = now.toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase();

    clock.textContent = time;
    todayLabel.textContent = `${date} / LOCAL TIME`;
    greet.firstChild.textContent = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

updateTime();
setInterval(updateTime, 1000);

const defaultApps = [
    { name: 'GitHub', url: 'https://github.com', pic: 'https://github.githubassets.com/favicons/favicon.png' },
    { name: 'YouTube', url: 'https://youtube.com', pic: 'https://www.youtube.com/s/desktop/12d6b690/img/favicon_144x144.png' },
    { name: 'Vercel', url: 'https://vercel.com', pic: 'https://assets.vercel.com/image/upload/front/favicon/vercel/180x180.png' }
];

function loadApps() {
    const appGrid = document.getElementById('app-grid');
    appGrid.innerHTML = '';

    defaultApps.forEach(app => {
        const card = document.createElement('a');
        card.className = 'app-card';
        card.href = app.url;
        card.target = '_blank';
        card.rel = 'noopener';

        const img = document.createElement('img');
        img.src = app.pic;
        img.alt = '';
        img.className = 'app-icon';
        img.onerror = () => { img.style.visibility = 'hidden'; };

        const label = document.createElement('span');
        label.className = 'app-name';
        label.textContent = app.name;

        card.append(img, label);
        appGrid.appendChild(card);
    });
}

loadApps();

const nasaApiKey = 'cJpzYFpWIN0zzTnG9LnrbY7yGsnFmoJ1fVfipRlt';
const nasaUrl = `https://api.nasa.gov/planetary/apod?api_key=${nasaApiKey}`;
const backdrop = document.getElementById('space-backdrop');
const fallbackBackgrounds = ['nasa.jpg', 'satelite.jpg', 'nasa1.jpg'];
let currentBackgroundSource = '';
const customBackgroundStorageKey = 'ariel-custom-background';

function hasExtensionStorage() {
    return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

function readCustomBackground() {
    return new Promise(resolve => {
        if (hasExtensionStorage()) {
            chrome.storage.local.get(customBackgroundStorageKey, result => {
                if (chrome.runtime.lastError) {
                    resolve(null);
                    return;
                }
                resolve(result[customBackgroundStorageKey] || null);
            });
            return;
        }

        try {
            resolve(JSON.parse(localStorage.getItem(customBackgroundStorageKey)) || null);
        } catch {
            resolve(null);
        }
    });
}

function saveCustomBackground(background) {
    return new Promise((resolve, reject) => {
        if (hasExtensionStorage()) {
            chrome.storage.local.set({ [customBackgroundStorageKey]: background }, () => {
                if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
                else resolve();
            });
            return;
        }

        try {
            localStorage.setItem(customBackgroundStorageKey, JSON.stringify(background));
            resolve();
        } catch (error) {
            reject(error);
        }
    });
}

function removeCustomBackground() {
    return new Promise(resolve => {
        if (hasExtensionStorage()) {
            chrome.storage.local.remove(customBackgroundStorageKey, resolve);
            return;
        }

        localStorage.removeItem(customBackgroundStorageKey);
        resolve();
    });
}

const themeStorageKey = 'ariel-theme-settings';
const themePalettes = {
    nebula: { boxColor: '#161d3d', cyan: '#6ee7ff', violet: '#9d8cff', orange: '#ffb476' },
    aurora: { boxColor: '#12352f', cyan: '#72f1c1', violet: '#8ba7ff', orange: '#ffd27d' },
    solar: { boxColor: '#3d2518', cyan: '#82e8ff', violet: '#d29cff', orange: '#ff9b6a' },
    lunar: { boxColor: '#252b35', cyan: '#b3d5ff', violet: '#a9b4c9', orange: '#f4c5a1' }
};
const defaultThemeSettings = { mode: 'dark', palette: 'nebula', boxColor: themePalettes.nebula.boxColor, autoPalette: true };
let themeSettings = { ...defaultThemeSettings };

function readThemeSettings() {
    return new Promise(resolve => {
        if (hasExtensionStorage()) {
            chrome.storage.local.get(themeStorageKey, result => {
                if (chrome.runtime.lastError) {
                    resolve({ ...defaultThemeSettings });
                    return;
                }
                resolve({ ...defaultThemeSettings, ...(result[themeStorageKey] || {}) });
            });
            return;
        }

        try {
            resolve({ ...defaultThemeSettings, ...(JSON.parse(localStorage.getItem(themeStorageKey)) || {}) });
        } catch {
            resolve({ ...defaultThemeSettings });
        }
    });
}

function saveThemeSettings() {
    return new Promise((resolve, reject) => {
        if (hasExtensionStorage()) {
            chrome.storage.local.set({ [themeStorageKey]: themeSettings }, () => {
                if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
                else resolve();
            });
            return;
        }

        try {
            localStorage.setItem(themeStorageKey, JSON.stringify(themeSettings));
            resolve();
        } catch (error) {
            reject(error);
        }
    });
}

function hexToRgb(hex) {
    const value = String(hex || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(value)) return null;
    return {
        r: parseInt(value.slice(0, 2), 16),
        g: parseInt(value.slice(2, 4), 16),
        b: parseInt(value.slice(4, 6), 16)
    };
}

function mixRgb(first, second, amount) {
    return {
        r: Math.round(first.r + (second.r - first.r) * amount),
        g: Math.round(first.g + (second.g - first.g) * amount),
        b: Math.round(first.b + (second.b - first.b) * amount)
    };
}

function rgbString(rgb) {
    return `${rgb.r}, ${rgb.g}, ${rgb.b}`;
}

function rgbToHex(rgb) {
    return `#${[rgb.r, rgb.g, rgb.b].map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
}

function applyThemeSettings() {
    const root = document.documentElement;
    const palette = themePalettes[themeSettings.palette] || themePalettes.nebula;
    const base = hexToRgb(themeSettings.boxColor) || hexToRgb(palette.boxColor);
    const darkEnd = mixRgb(base, { r: 5, g: 8, b: 20 }, .68);
    const card = mixRgb(base, themeSettings.mode === 'light' ? { r: 255, g: 255, b: 255 } : { r: 7, g: 11, b: 28 }, themeSettings.mode === 'light' ? .7 : .12);
    const cardHover = mixRgb(base, themeSettings.mode === 'light' ? { r: 225, g: 238, b: 255 } : { r: 56, g: 66, b: 125 }, .55);

    root.dataset.theme = themeSettings.mode === 'light' ? 'light' : 'dark';
    root.style.setProperty('--box-rgb', rgbString(base));
    root.style.setProperty('--box-end-rgb', rgbString(themeSettings.mode === 'light' ? { r: 241, g: 245, b: 252 } : darkEnd));
    root.style.setProperty('--card-rgb', rgbString(card));
    root.style.setProperty('--card-hover-rgb', rgbString(cardHover));
    root.style.setProperty('--cyan', palette.cyan);
    root.style.setProperty('--violet', palette.violet);
    root.style.setProperty('--orange', palette.orange);

    document.querySelectorAll('[data-theme-mode]').forEach(button => {
        button.classList.toggle('is-active', button.dataset.themeMode === themeSettings.mode);
    });
    document.querySelectorAll('[data-palette]').forEach(button => {
        button.classList.toggle('is-active', button.dataset.palette === themeSettings.palette);
    });
    const colorInput = document.getElementById('box-color');
    const autoPalette = document.getElementById('auto-palette');
    if (colorInput) colorInput.value = themeSettings.boxColor;
    if (autoPalette) autoPalette.checked = Boolean(themeSettings.autoPalette);
}

async function initializeTheme() {
    themeSettings = await readThemeSettings();
    if (!themePalettes[themeSettings.palette] && themeSettings.palette !== 'custom') themeSettings.palette = 'nebula';
    if (!['dark', 'light'].includes(themeSettings.mode)) themeSettings.mode = 'dark';
    applyThemeSettings();
    return themeSettings;
}

const themeReady = initializeTheme();

async function applyBackgroundPalette(imageSource) {
    await themeReady;
    if (!themeSettings.autoPalette) return;

    try {
        const image = new Image();
        if (/^https?:/i.test(imageSource)) image.crossOrigin = 'anonymous';
        image.src = imageSource;
        await image.decode();

        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(image, 0, 0, 24, 24);
        const pixels = context.getImageData(0, 0, 24, 24).data;
        let red = 0;
        let green = 0;
        let blue = 0;
        let count = 0;
        for (let index = 0; index < pixels.length; index += 4) {
            if (pixels[index + 3] < 180) continue;
            red += pixels[index];
            green += pixels[index + 1];
            blue += pixels[index + 2];
            count += 1;
        }
        if (!count) return;
        if (!themeSettings.autoPalette) return;

        const average = { r: red / count, g: green / count, b: blue / count };
        const target = themeSettings.mode === 'light'
            ? mixRgb(average, { r: 245, g: 247, b: 252 }, .68)
            : mixRgb(average, { r: 7, g: 11, b: 28 }, .68);
        themeSettings.boxColor = rgbToHex(target);
        applyThemeSettings();
        await saveThemeSettings();
    } catch {
        // Cross-origin images may deny pixel sampling; keep the selected palette.
    }
}

function setBackgroundImage(imageUrl) {
    currentBackgroundSource = imageUrl;
    backdrop.style.backgroundImage = `linear-gradient(180deg, rgba(7, 11, 28, .42), rgba(7, 11, 28, .88)), url("${imageUrl}")`;
}

function setFallbackBackground() {
    setBackgroundImage(fallbackBackgrounds[new Date().getDate() % fallbackBackgrounds.length]);
}

async function loadNasaBackground() {
    await themeReady;
    const customBackground = await readCustomBackground();
    if (customBackground?.src) {
        setBackgroundImage(customBackground.src);
        applyBackgroundPalette(customBackground.src);
        return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const fallbackImage = fallbackBackgrounds[new Date().getDate() % fallbackBackgrounds.length];
    setBackgroundImage(fallbackImage);
    applyBackgroundPalette(fallbackImage);

    try {
        const response = await fetch(nasaUrl, { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error(`NASA API error: ${response.status}`);
        const data = await response.json();
        if (data.media_type === 'image' && (data.hdurl || data.url)) {
            const imageUrl = (data.hdurl || data.url).replace(/^http:\/\//, 'https://');
            setBackgroundImage(imageUrl);
            applyBackgroundPalette(imageUrl);
        }
    } catch (error) {
        console.warn('Using local space background:', error.message);
    } finally {
        clearTimeout(timeout);
    }
}

loadNasaBackground();
document.getElementById('refresh-wallpaper').addEventListener('click', loadNasaBackground);

const widgetFallbackImages = [
    { title: 'Earth From Apollo 17', src: 'https://images-assets.nasa.gov/image/AS17-148-22727/AS17-148-22727~orig.jpg' },
    { title: 'Jupiter Great Red Spot', src: 'https://images-assets.nasa.gov/image/PIA21775/PIA21775~orig.jpg' },
    { title: 'Pillars of Creation', src: 'https://images-assets.nasa.gov/image/PIA09178/PIA09178~orig.jpg' },
    { title: 'Saturn From Cassini', src: 'https://images-assets.nasa.gov/image/PIA11141/PIA11141~orig.jpg' },
    { title: 'The Andromeda Galaxy', src: 'https://images-assets.nasa.gov/image/PIA04921/PIA04921~orig.jpg' },
    { title: 'Mars Curiosity Rover', src: 'https://images-assets.nasa.gov/image/PIA16937/PIA16937~orig.jpg' },
    { title: 'Orion Nebula', src: 'https://images-assets.nasa.gov/image/PIA08653/PIA08653~orig.jpg' },
    { title: 'Moon Over Earth', src: 'https://images-assets.nasa.gov/image/PIA00342/PIA00342~orig.jpg' }
];

async function fetchWidgetImages() {
    try {
        const response = await fetch(`${nasaUrl}&count=12`, { cache: 'no-store' });
        if (!response.ok) throw new Error(`NASA widget API error: ${response.status}`);
        const data = await response.json();
        const images = data.filter(item => item.media_type === 'image' && (item.hdurl || item.url)).map(item => ({
            title: item.title,
            src: (item.hdurl || item.url).replace(/^http:\/\//, 'https://')
        }));
        return images.length ? images : widgetFallbackImages;
    } catch (error) {
        console.warn('Using saved APOD transmissions:', error.message);
        return widgetFallbackImages;
    }
}

function shuffle(array) {
    for (let index = array.length - 1; index > 0; index--) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [array[index], array[randomIndex]] = [array[randomIndex], array[index]];
    }
    return array;
}

function startSlideshow() {
    const imageElement = document.getElementById('widget-image');
    const captionElement = document.querySelector('.widget-caption');
    let images = shuffle([...widgetFallbackImages]);
    let index = 0;

    imageElement.addEventListener('error', () => {
        imageElement.src = 'nasa1.jpg';
    });

    function changeImage() {
        const current = images[index % images.length];
        imageElement.src = current.src;
        imageElement.alt = current.title;
        captionElement.textContent = current.title;
        index += 1;
    }

    changeImage();
    setInterval(changeImage, 10000);
    fetchWidgetImages().then(nextImages => { images = shuffle([...nextImages]); index = 0; changeImage(); });
}

startSlideshow();

const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
searchForm.addEventListener('submit', event => {
    if (!searchInput.value.trim()) event.preventDefault();
});
document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInput.focus();
        searchInput.select();
    }
});

const bookmarkGrid = document.getElementById('bookmark-grid');
const bookmarkForm = document.getElementById('bookmark-form');
const bookmarkName = document.getElementById('bookmark-name');
const bookmarkUrl = document.getElementById('bookmark-url');
const bookmarkStorageKey = 'ariel-bookmarks';
const starterBookmarks = [
    { name: 'NASA', url: 'https://www.nasa.gov' },
    { name: 'Figma', url: 'https://www.figma.com' },
    { name: 'Notion', url: 'https://www.notion.so' }
];

function getBookmarks() {
    try {
        const saved = JSON.parse(localStorage.getItem(bookmarkStorageKey));
        return Array.isArray(saved) ? saved : starterBookmarks;
    }
    catch { return starterBookmarks; }
}

function renderBookmarks() {
    const bookmarks = getBookmarks();
    bookmarkGrid.innerHTML = '';
    if (!bookmarks.length) {
        bookmarkGrid.innerHTML = '<p class="empty-bookmarks">Your constellation is empty. Add a destination to get started.</p>';
        return;
    }

    bookmarks.filter(bookmark => bookmark && bookmark.name && bookmark.url).forEach(bookmark => {
        const card = document.createElement('a');
        card.className = 'bookmark-card';
        card.href = bookmark.url;
        card.target = '_blank';
        card.rel = 'noopener';
        const icon = document.createElement('img');
        icon.className = 'bookmark-favicon';
        icon.alt = '';
        icon.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(bookmark.url)}&sz=64`;
        const copy = document.createElement('span');
        copy.className = 'bookmark-copy';
        copy.innerHTML = `<span class="bookmark-name"></span><span class="bookmark-url"></span>`;
        copy.querySelector('.bookmark-name').textContent = bookmark.name;
        const hostname = new URL(bookmark.url).hostname.replace('www.', '');
        copy.querySelector('.bookmark-url').textContent = hostname;
        card.dataset.label = `${bookmark.name} - ${hostname}`;
        card.setAttribute('aria-label', `${bookmark.name}, ${hostname}`);
        card.title = `${bookmark.name} - ${hostname}`;
        card.append(icon, copy);
        bookmarkGrid.appendChild(card);
    });
}

renderBookmarks();
document.getElementById('add-bookmark').addEventListener('click', () => {
    bookmarkForm.hidden = false;
    bookmarkName.focus();
});
document.getElementById('cancel-bookmark').addEventListener('click', () => {
    bookmarkForm.reset();
    bookmarkForm.hidden = true;
});
bookmarkForm.addEventListener('submit', event => {
    event.preventDefault();
    const nextBookmark = { name: bookmarkName.value.trim(), url: bookmarkUrl.value.trim() };
    try {
        const bookmarks = [...getBookmarks(), nextBookmark];
        localStorage.setItem(bookmarkStorageKey, JSON.stringify(bookmarks));
        renderBookmarks();
        bookmarkForm.reset();
        bookmarkForm.hidden = true;
    } catch (error) {
        console.warn('Could not save bookmark:', error.message);
    }
});

const timeTotal = document.getElementById('time-total');
const timeSites = document.getElementById('time-sites');
const clearTimeStats = document.getElementById('clear-time-stats');

function formatTrackedDuration(totalSeconds) {
    const seconds = Math.max(0, Number(totalSeconds) || 0);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours) return `${hours}h${minutes ? ` ${minutes}m` : ''}`;
    return `${minutes}m`;
}

function renderTimeStats(stats) {
    if (!timeTotal || !timeSites || !stats) return;
    timeTotal.textContent = formatTrackedDuration(stats.totalActiveSeconds);
    timeSites.innerHTML = '';

    if (!stats.sites?.length) {
        const empty = document.createElement('span');
        empty.className = 'time-empty';
        empty.textContent = 'No tracked sites yet.';
        timeSites.appendChild(empty);
        return;
    }

    stats.sites.forEach(site => {
        const item = document.createElement('span');
        item.className = 'time-site';
        item.title = `${site.domain}: ${formatTrackedDuration(site.seconds)}`;

        const domain = document.createElement('strong');
        domain.textContent = site.domain;
        const duration = document.createElement('span');
        duration.textContent = formatTrackedDuration(site.seconds);
        item.append(domain, duration);
        timeSites.appendChild(item);
    });
}

function sendTrackerMessage(type) {
    return new Promise(resolve => {
        if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
            resolve(null);
            return;
        }

        chrome.runtime.sendMessage({ type }, response => {
            if (chrome.runtime.lastError) {
                resolve(null);
                return;
            }
            resolve(response || null);
        });
    });
}

async function loadTimeStats() {
    const stats = await sendTrackerMessage('get-today-stats');
    if (stats) renderTimeStats(stats);
}

if (timeTotal && timeSites) {
    loadTimeStats();
    setInterval(loadTimeStats, 30000);
}

clearTimeStats?.addEventListener('click', async () => {
    const stats = await sendTrackerMessage('clear-today-stats');
    if (stats) renderTimeStats(stats);
});

const settingsTrigger = document.getElementById('settings-trigger');
const settingsDrawer = document.getElementById('settings-drawer');
const settingsScrim = document.getElementById('settings-scrim');
const settingsClose = document.getElementById('settings-close');
const backgroundFile = document.getElementById('background-file');
const backgroundUrlForm = document.getElementById('background-url-form');
const backgroundUrl = document.getElementById('background-url');
const restoreBackground = document.getElementById('restore-background');
const backgroundStatus = document.getElementById('background-status');
const backgroundLibrary = document.getElementById('background-library');
const backgroundLibraryStorageKey = 'ariel-background-library';

function setSettingsOpen(isOpen) {
    settingsDrawer?.classList.toggle('is-open', isOpen);
    settingsScrim?.classList.toggle('is-open', isOpen);
    settingsDrawer?.setAttribute('aria-hidden', String(!isOpen));
    settingsTrigger?.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) settingsClose?.focus();
}

function setBackgroundStatus(message) {
    if (backgroundStatus) backgroundStatus.textContent = message;
}

function readBackgroundLibrary() {
    return new Promise(resolve => {
        if (hasExtensionStorage()) {
            chrome.storage.local.get(backgroundLibraryStorageKey, result => {
                if (chrome.runtime.lastError) resolve([]);
                else resolve(Array.isArray(result[backgroundLibraryStorageKey]) ? result[backgroundLibraryStorageKey] : []);
            });
            return;
        }

        try {
            const saved = JSON.parse(localStorage.getItem(backgroundLibraryStorageKey));
            resolve(Array.isArray(saved) ? saved : []);
        } catch {
            resolve([]);
        }
    });
}

function saveBackgroundLibrary(library) {
    return new Promise((resolve, reject) => {
        if (hasExtensionStorage()) {
            chrome.storage.local.set({ [backgroundLibraryStorageKey]: library }, () => {
                if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
                else resolve();
            });
            return;
        }

        try {
            localStorage.setItem(backgroundLibraryStorageKey, JSON.stringify(library));
            resolve();
        } catch (error) {
            reject(error);
        }
    });
}

async function addBackgroundToLibrary(url) {
    const library = await readBackgroundLibrary();
    const withoutDuplicate = library.filter(item => item.url !== url);
    withoutDuplicate.unshift({ url, savedAt: Date.now() });
    await saveBackgroundLibrary(withoutDuplicate);
}

async function renderBackgroundLibrary() {
    if (!backgroundLibrary) return;
    const library = await readBackgroundLibrary();
    backgroundLibrary.innerHTML = '';

    if (!library.length) {
        const empty = document.createElement('span');
        empty.className = 'library-empty';
        empty.textContent = 'No saved web images yet.';
        backgroundLibrary.appendChild(empty);
        return;
    }

    library.forEach(item => {
        const row = document.createElement('div');
        row.className = 'library-item';

        const link = document.createElement('span');
        link.className = 'library-link';
        link.textContent = item.url;
        link.title = item.url;

        const apply = document.createElement('button');
        apply.className = 'library-apply';
        apply.type = 'button';
        apply.dataset.action = 'apply';
        apply.dataset.url = item.url;
        apply.textContent = 'Use';

        const remove = document.createElement('button');
        remove.className = 'library-delete';
        remove.type = 'button';
        remove.dataset.action = 'delete';
        remove.dataset.url = item.url;
        remove.textContent = '×';
        remove.setAttribute('aria-label', `Remove ${item.url}`);

        row.append(link, apply, remove);
        backgroundLibrary.appendChild(row);
    });
}

function readImageAsBackground(file) {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            try {
                const maxDimension = 2400;
                const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
                canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
                canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', .84));
            } catch (error) {
                reject(error);
            } finally {
                URL.revokeObjectURL(objectUrl);
            }
        };
        image.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('The selected file could not be read.'));
        };
        image.src = objectUrl;
    });
}

settingsTrigger?.addEventListener('click', () => setSettingsOpen(true));
settingsClose?.addEventListener('click', () => setSettingsOpen(false));
settingsScrim?.addEventListener('click', () => setSettingsOpen(false));
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && settingsDrawer?.classList.contains('is-open')) setSettingsOpen(false);
});

backgroundFile?.addEventListener('change', async () => {
    const file = backgroundFile.files?.[0];
    if (!file) return;

    try {
        setBackgroundStatus('Preparing local image...');
        const src = await readImageAsBackground(file);
        await saveCustomBackground({ src, source: 'local', name: file.name });
        setBackgroundImage(src);
        applyBackgroundPalette(src);
        setBackgroundStatus('Local background applied.');
    } catch (error) {
        setBackgroundStatus(error.message || 'Could not save that image.');
    } finally {
        backgroundFile.value = '';
    }
});

backgroundUrlForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const value = backgroundUrl.value.trim();

    try {
        const parsed = new URL(value);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Use an http or https image address.');
        await saveCustomBackground({ src: parsed.href, source: 'web' });
        await addBackgroundToLibrary(parsed.href);
        await renderBackgroundLibrary();
        setBackgroundImage(parsed.href);
        applyBackgroundPalette(parsed.href);
        setBackgroundStatus('Web background applied.');
    } catch (error) {
        setBackgroundStatus(error.message || 'Enter a valid image address.');
    }
});

restoreBackground?.addEventListener('click', async () => {
    await removeCustomBackground();
    backgroundUrl.value = '';
    setBackgroundStatus('NASA background restored.');
    loadNasaBackground();
});

backgroundLibrary?.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const url = button.dataset.url;
    const library = await readBackgroundLibrary();

    if (button.dataset.action === 'delete') {
        await saveBackgroundLibrary(library.filter(item => item.url !== url));
        renderBackgroundLibrary();
        return;
    }

    try {
        await saveCustomBackground({ src: url, source: 'web' });
        setBackgroundImage(url);
        applyBackgroundPalette(url);
        setBackgroundStatus('Saved background applied.');
    } catch (error) {
        setBackgroundStatus(error.message || 'Could not apply that background.');
    }
});

renderBackgroundLibrary();

document.querySelectorAll('[data-theme-mode]').forEach(button => {
    button.addEventListener('click', async () => {
        await themeReady;
        themeSettings.mode = button.dataset.themeMode;
        applyThemeSettings();
        await saveThemeSettings();
        if (themeSettings.autoPalette && currentBackgroundSource) applyBackgroundPalette(currentBackgroundSource);
    });
});

document.querySelectorAll('[data-palette]').forEach(button => {
    button.addEventListener('click', async () => {
        await themeReady;
        const palette = themePalettes[button.dataset.palette];
        if (!palette) return;
        themeSettings.palette = button.dataset.palette;
        themeSettings.boxColor = palette.boxColor;
        themeSettings.autoPalette = false;
        applyThemeSettings();
        await saveThemeSettings();
    });
});

document.getElementById('box-color')?.addEventListener('input', async event => {
    await themeReady;
    themeSettings.palette = 'custom';
    themeSettings.boxColor = event.target.value;
    themeSettings.autoPalette = false;
    applyThemeSettings();
    await saveThemeSettings();
});

document.getElementById('auto-palette')?.addEventListener('change', async event => {
    await themeReady;
    themeSettings.autoPalette = event.target.checked;
    await saveThemeSettings();
    if (themeSettings.autoPalette && currentBackgroundSource) applyBackgroundPalette(currentBackgroundSource);
});
