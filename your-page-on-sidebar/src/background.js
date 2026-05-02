"use strict";

const DEFAULT_SETTINGS = {
    homePageMode: "blank",
    homePageUrl: "",
    homePageFavoriteId: "",
    useSyncStorage: false,
    favorites: [],
    history: [],
    maxHistoryItems: 100
};

function getMessage(name) {
    return browser.i18n.getMessage(name) || name;
}

function getStorageBySyncFlag(isSyncEnabled) {
    if (isSyncEnabled) {
        return browser.storage.sync;
    }

    return browser.storage.local;
}

async function readLocalSyncFlag() {
    const localData = await browser.storage.local.get("useSyncStorage");
    return Boolean(localData.useSyncStorage);
}

async function getActiveStorage() {
    const isSyncEnabled = await readLocalSyncFlag();
    return getStorageBySyncFlag(isSyncEnabled);
}

function normalizeUrl(rawValue) {
    if (!rawValue) {
        return "";
    }

    const trimmedValue = String(rawValue).trim();

    if (!trimmedValue) {
        return "";
    }

    try {
        return new URL(trimmedValue).toString();
    } catch (error) {
        try {
            return new URL(`https://${trimmedValue}`).toString();
        } catch (secondError) {
            return "";
        }
    }
}

function sanitizeFavorite(favorite) {
    if (!favorite || typeof favorite !== "object") {
        return null;
    }

    const id = String(favorite.id || crypto.randomUUID());
    const title = String(favorite.title || "").trim();
    const url = normalizeUrl(favorite.url);
    const folder = String(favorite.folder || "General").trim() || "General";

    if (!title) {
        return null;
    }

    if (!url) {
        return null;
    }

    return { id, title, url, folder };
}

function sanitizeHistoryEntry(entry) {
    if (!entry || typeof entry !== "object") {
        return null;
    }

    const url = normalizeUrl(entry.url);

    if (!url) {
        return null;
    }

    const title = String(entry.title || url);
    const visitedAt = Number(entry.visitedAt || Date.now());

    return { url, title, visitedAt };
}

function sanitizeSettings(inputSettings) {
    const rawSettings = inputSettings || {};
    const nextSettings = { ...DEFAULT_SETTINGS };

    nextSettings.homePageMode = rawSettings.homePageMode === "url" ? "url" : "blank";
    nextSettings.homePageUrl = normalizeUrl(rawSettings.homePageUrl);
    nextSettings.homePageFavoriteId = String(rawSettings.homePageFavoriteId || "");
    nextSettings.useSyncStorage = Boolean(rawSettings.useSyncStorage);

    if (typeof rawSettings.maxHistoryItems === "number" && rawSettings.maxHistoryItems >= 10 && rawSettings.maxHistoryItems <= 1000) {
        nextSettings.maxHistoryItems = Math.floor(rawSettings.maxHistoryItems);
    }

    const rawFavorites = Array.isArray(rawSettings.favorites) ? rawSettings.favorites : [];
    const nextFavorites = [];

    for (let favorite of rawFavorites) {
        const sanitizedFavorite = sanitizeFavorite(favorite);

        if (!sanitizedFavorite) {
            continue;
        }

        nextFavorites.push(sanitizedFavorite);
    }

    nextSettings.favorites = nextFavorites;

    const rawHistory = Array.isArray(rawSettings.history) ? rawSettings.history : [];
    const nextHistory = [];

    for (let entry of rawHistory) {
        const sanitizedEntry = sanitizeHistoryEntry(entry);

        if (!sanitizedEntry) {
            continue;
        }

        nextHistory.push(sanitizedEntry);
    }

    nextSettings.history = nextHistory.slice(0, nextSettings.maxHistoryItems);

    return nextSettings;
}

async function readSettings() {
    const activeStorage = await getActiveStorage();
    const storedValues = await activeStorage.get(Object.keys(DEFAULT_SETTINGS));
    const combined = { ...DEFAULT_SETTINGS, ...storedValues };

    return sanitizeSettings(combined);
}

async function writeSettings(newSettings) {
    const sanitizedSettings = sanitizeSettings(newSettings);
    const targetStorage = getStorageBySyncFlag(sanitizedSettings.useSyncStorage);

    await targetStorage.set(sanitizedSettings);
    await browser.storage.local.set({ useSyncStorage: sanitizedSettings.useSyncStorage });

    if (sanitizedSettings.useSyncStorage) {
        await browser.storage.local.set(sanitizedSettings);
        return sanitizedSettings;
    }

    await browser.storage.sync.remove(Object.keys(DEFAULT_SETTINGS));
    return sanitizedSettings;
}

async function addHistoryEntry(rawUrl, rawTitle) {
    const validUrl = normalizeUrl(rawUrl);

    if (!validUrl) {
        return;
    }

    const currentSettings = await readSettings();
    const maxHistoryItems = currentSettings.maxHistoryItems;
    const entryTitle = String(rawTitle || validUrl);
    const deduplicatedHistory = currentSettings.history.filter((entry) => entry.url !== validUrl);

    deduplicatedHistory.unshift({
        url: validUrl,
        title: entryTitle,
        visitedAt: Date.now()
    });

    const nextSettings = {
        ...currentSettings,
        history: deduplicatedHistory.slice(0, maxHistoryItems)
    };

    await writeSettings(nextSettings);
}

browser.runtime.onInstalled.addListener(async () => {
    const initialSettings = await readSettings();
    await writeSettings(initialSettings);
});

browser.runtime.onMessage.addListener(async (message) => {
    if (!message || !message.type) {
        return undefined;
    }

    if (message.type === "GET_SETTINGS") {
        return readSettings();
    }

    if (message.type === "SAVE_SETTINGS") {
        const payloadSettings = message.payload || {};
        const mergedSettings = { ...(await readSettings()), ...payloadSettings };

        await writeSettings(mergedSettings);

        return { ok: true };
    }

    if (message.type === "ADD_HISTORY_ENTRY") {
        const payload = message.payload || {};
        await addHistoryEntry(payload.url, payload.title);

        return { ok: true };
    }

    if (message.type === "CLEAR_HISTORY") {
        const currentSettings = await readSettings();
        const nextSettings = { ...currentSettings, history: [] };
        await writeSettings(nextSettings);

        return { ok: true };
    }

    if (message.type === "GET_LABEL") {
        return { text: getMessage(message.payload?.name || "") };
    }

    return undefined;
});
