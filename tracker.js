const STORAGE_KEY = 'ariel-time-today';
const SESSION_KEY = 'ariel-time-session';
const CHECKPOINT_ALARM = 'ariel-time-checkpoint';
const IDLE_THRESHOLD_SECONDS = 60;
const MAX_CHECKPOINT_SECONDS = 90;

let checkpointQueue = Promise.resolve();

function getDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function emptyState() {
    return { dateKey: getDateKey(), totalActiveSeconds: 0, sites: {} };
}

function getDomain(url) {
    try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
        return parsed.hostname.toLowerCase().replace(/^www\./, '');
    } catch {
        return null;
    }
}

async function getTodayState() {
    const stored = (await chrome.storage.local.get(STORAGE_KEY))[STORAGE_KEY];
    if (!stored || stored.dateKey !== getDateKey() || !stored.sites) return emptyState();
    return {
        dateKey: stored.dateKey,
        totalActiveSeconds: Number(stored.totalActiveSeconds) || 0,
        sites: { ...stored.sites }
    };
}

async function discoverSession() {
    let focused = false;
    let activeTab = null;

    try {
        const window = await chrome.windows.getLastFocused();
        focused = Boolean(window && window.focused && window.type === 'normal');
        if (focused) {
            const tabs = await chrome.tabs.query({ active: true, windowId: window.id });
            activeTab = tabs[0] || null;
        }
    } catch {
        focused = false;
    }

    let idleState = 'idle';
    try {
        idleState = await chrome.idle.queryState(IDLE_THRESHOLD_SECONDS);
    } catch {
        idleState = 'active';
    }

    return {
        tabId: activeTab?.id ?? null,
        domain: activeTab && !activeTab.incognito ? getDomain(activeTab.url) : null,
        windowFocused: focused,
        idleState,
        lastCheckpoint: Date.now()
    };
}

function isTrackable(session) {
    return Boolean(session && session.windowFocused && session.idleState === 'active' && session.domain);
}

async function checkpoint() {
    const now = Date.now();
    const storedSession = (await chrome.storage.local.get(SESSION_KEY))[SESSION_KEY];
    const state = await getTodayState();

    if (isTrackable(storedSession) && storedSession.lastCheckpoint) {
        const elapsed = Math.min(
            MAX_CHECKPOINT_SECONDS,
            Math.max(0, Math.floor((now - storedSession.lastCheckpoint) / 1000))
        );
        state.totalActiveSeconds += elapsed;
        state.sites[storedSession.domain] = (state.sites[storedSession.domain] || 0) + elapsed;
    }

    const currentSession = await discoverSession();
    await chrome.storage.local.set({
        [STORAGE_KEY]: state,
        [SESSION_KEY]: currentSession
    });
    return state;
}

function queueCheckpoint() {
    checkpointQueue = checkpointQueue.then(checkpoint, checkpoint);
    return checkpointQueue;
}

function scheduleCheckpoint() {
    chrome.alarms.create(CHECKPOINT_ALARM, { periodInMinutes: 0.5 });
}

async function resetSession() {
    await chrome.storage.local.set({ [SESSION_KEY]: await discoverSession() });
}

function formatStats(state) {
    const sites = Object.entries(state.sites || {})
        .filter(([, seconds]) => Number(seconds) > 0)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([domain, seconds]) => ({ domain, seconds: Number(seconds) }));

    return {
        dateKey: state.dateKey,
        totalActiveSeconds: state.totalActiveSeconds,
        sites
    };
}

chrome.runtime.onInstalled.addListener(() => {
    scheduleCheckpoint();
    resetSession();
});

chrome.runtime.onStartup.addListener(() => {
    scheduleCheckpoint();
    resetSession();
});

chrome.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === CHECKPOINT_ALARM) queueCheckpoint();
});

chrome.tabs.onActivated.addListener(() => queueCheckpoint());
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (tab.active && (changeInfo.url || changeInfo.status === 'complete')) queueCheckpoint();
});
chrome.windows.onFocusChanged.addListener(() => queueCheckpoint());
chrome.idle.onStateChanged.addListener(() => queueCheckpoint());

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === 'get-today-stats') {
        queueCheckpoint()
            .then(() => getTodayState())
            .then(state => sendResponse(formatStats(state)))
            .catch(() => sendResponse(formatStats(emptyState())));
        return true;
    }

    if (message?.type === 'clear-today-stats') {
        queueCheckpoint()
            .then(async () => {
                const state = emptyState();
                await chrome.storage.local.set({
                    [STORAGE_KEY]: state,
                    [SESSION_KEY]: await discoverSession()
                });
                sendResponse(formatStats(state));
            })
            .catch(() => sendResponse(formatStats(emptyState())));
        return true;
    }

    return false;
});

scheduleCheckpoint();
