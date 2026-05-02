"use strict";

const homeButtonElement = document.getElementById("home-button");
const urlInputElement = document.getElementById("url-input");
const goButtonElement = document.getElementById("go-button");
const favoritesContainerElement = document.getElementById("favorites-container");
const historySearchElement = document.getElementById("history-search");
const historyListElement = document.getElementById("history-list");
const contentFrameElement = document.getElementById("content-frame");

let activeSettings = null;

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

function openUrl(rawUrl, title) {
    const validUrl = normalizeUrl(rawUrl);

    if (!validUrl) {
        return;
    }

    contentFrameElement.src = validUrl;

    browser.runtime.sendMessage({
        type: "ADD_HISTORY_ENTRY",
        payload: {
            url: validUrl,
            title: title || validUrl
        }
    });
}

function groupFavoritesByFolder(favorites) {
    const folderMap = new Map();

    for (let favorite of favorites) {
        const folderName = String(favorite.folder || "General");

        if (!folderMap.has(folderName)) {
            folderMap.set(folderName, []);
        }

        folderMap.get(folderName).push(favorite);
    }

    return folderMap;
}

function renderFavorites() {
    favoritesContainerElement.innerHTML = "";

    const favorites = Array.isArray(activeSettings.favorites) ? activeSettings.favorites : [];
    const folderMap = groupFavoritesByFolder(favorites);

    for (let folderEntry of folderMap.entries()) {
        const folderName = folderEntry[0];
        const folderFavorites = folderEntry[1];

        const folderElement = document.createElement("div");
        folderElement.className = "favorite-folder";

        const folderTitleElement = document.createElement("h3");
        folderTitleElement.className = "favorite-folder-title";
        folderTitleElement.textContent = folderName;
        folderElement.appendChild(folderTitleElement);

        for (let favorite of folderFavorites) {
            const buttonElement = document.createElement("button");
            buttonElement.type = "button";
            buttonElement.className = "favorite-button";
            buttonElement.textContent = favorite.title;
            buttonElement.addEventListener("click", () => {
                openUrl(favorite.url, favorite.title);
            });

            folderElement.appendChild(buttonElement);
        }

        favoritesContainerElement.appendChild(folderElement);
    }
}

function renderHistoryList() {
    historyListElement.innerHTML = "";

    const rawFilter = historySearchElement.value || "";
    const normalizedFilter = rawFilter.trim().toLowerCase();
    const historyEntries = Array.isArray(activeSettings.history) ? activeSettings.history : [];

    for (let entry of historyEntries) {
        const searchableText = `${entry.title} ${entry.url}`.toLowerCase();

        if (normalizedFilter && !searchableText.includes(normalizedFilter)) {
            continue;
        }

        const itemElement = document.createElement("li");
        const openButtonElement = document.createElement("button");

        openButtonElement.type = "button";
        openButtonElement.className = "favorite-button";
        openButtonElement.textContent = entry.title;
        openButtonElement.addEventListener("click", () => {
            openUrl(entry.url, entry.title);
        });

        itemElement.appendChild(openButtonElement);
        historyListElement.appendChild(itemElement);
    }
}

function getHomeUrlFromSettings() {
    if (!activeSettings) {
        return "";
    }

    if (activeSettings.homePageMode !== "url") {
        return "";
    }

    if (activeSettings.homePageFavoriteId) {
        for (let favorite of activeSettings.favorites) {
            if (favorite.id === activeSettings.homePageFavoriteId) {
                return favorite.url;
            }
        }
    }

    return activeSettings.homePageUrl || "";
}

function applyTranslations() {
    document.getElementById("go-button").textContent = browser.i18n.getMessage("go") || "Go";
    document.getElementById("favorites-title").textContent = browser.i18n.getMessage("favorites") || "Favorites";
    document.getElementById("history-title").textContent = browser.i18n.getMessage("history") || "History";
    historySearchElement.placeholder = browser.i18n.getMessage("searchHistory") || "Search history";
}

async function initializeSidebar() {
    applyTranslations();

    activeSettings = await browser.runtime.sendMessage({ type: "GET_SETTINGS" });

    renderFavorites();
    renderHistoryList();

    const homeUrl = getHomeUrlFromSettings();

    if (homeUrl) {
        openUrl(homeUrl, "Home");
    }
}

goButtonElement.addEventListener("click", () => {
    openUrl(urlInputElement.value, urlInputElement.value);
});

homeButtonElement.addEventListener("click", () => {
    const homeUrl = getHomeUrlFromSettings();

    if (!homeUrl) {
        contentFrameElement.src = "about:blank";
        return;
    }

    openUrl(homeUrl, "Home");
});

urlInputElement.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") {
        return;
    }

    openUrl(urlInputElement.value, urlInputElement.value);
});

historySearchElement.addEventListener("input", () => {
    renderHistoryList();
});

initializeSidebar();
