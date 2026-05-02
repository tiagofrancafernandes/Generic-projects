"use strict";

const homeBlankElement = document.getElementById("home-blank");
const homeUrlElement = document.getElementById("home-url");
const homeUrlInputElement = document.getElementById("home-url-input");
const homeFavoriteSelectElement = document.getElementById("home-favorite-select");
const favoriteTitleElement = document.getElementById("favorite-title");
const favoriteUrlElement = document.getElementById("favorite-url");
const favoriteFolderElement = document.getElementById("favorite-folder");
const addFavoriteElement = document.getElementById("add-favorite");
const favoritesListElement = document.getElementById("favorites-list");
const maxHistoryItemsElement = document.getElementById("max-history-items");
const historyListElement = document.getElementById("history-list");
const clearHistoryElement = document.getElementById("clear-history");
const enableSyncElement = document.getElementById("enable-sync");
const exportSettingsElement = document.getElementById("export-settings");
const importSettingsFileElement = document.getElementById("import-settings-file");
const saveSettingsElement = document.getElementById("save-settings");
const statusTextElement = document.getElementById("status-text");

let currentSettings = null;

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

function renderHomeFavoritesSelect() {
    homeFavoriteSelectElement.innerHTML = "";

    const noneOptionElement = document.createElement("option");
    noneOptionElement.value = "";
    noneOptionElement.textContent = "(none)";
    homeFavoriteSelectElement.appendChild(noneOptionElement);

    for (let favorite of currentSettings.favorites) {
        const optionElement = document.createElement("option");
        optionElement.value = favorite.id;
        optionElement.textContent = `${favorite.folder} / ${favorite.title}`;
        homeFavoriteSelectElement.appendChild(optionElement);
    }

    homeFavoriteSelectElement.value = currentSettings.homePageFavoriteId || "";
}

function renderFavorites() {
    favoritesListElement.innerHTML = "";

    for (let index = 0; index < currentSettings.favorites.length; index += 1) {
        const favorite = currentSettings.favorites[index];

        const itemElement = document.createElement("li");
        itemElement.textContent = `${favorite.folder} - ${favorite.title} (${favorite.url})`;

        const upButtonElement = document.createElement("button");
        upButtonElement.type = "button";
        upButtonElement.className = "list-button";
        upButtonElement.textContent = "↑";
        upButtonElement.addEventListener("click", () => {
            if (index <= 0) {
                return;
            }

            const previous = currentSettings.favorites[index - 1];
            currentSettings.favorites[index - 1] = currentSettings.favorites[index];
            currentSettings.favorites[index] = previous;

            renderFavorites();
            renderHomeFavoritesSelect();
        });

        const downButtonElement = document.createElement("button");
        downButtonElement.type = "button";
        downButtonElement.className = "list-button";
        downButtonElement.textContent = "↓";
        downButtonElement.addEventListener("click", () => {
            if (index >= currentSettings.favorites.length - 1) {
                return;
            }

            const next = currentSettings.favorites[index + 1];
            currentSettings.favorites[index + 1] = currentSettings.favorites[index];
            currentSettings.favorites[index] = next;

            renderFavorites();
            renderHomeFavoritesSelect();
        });

        const removeButtonElement = document.createElement("button");
        removeButtonElement.type = "button";
        removeButtonElement.className = "list-button";
        removeButtonElement.textContent = "Remove";
        removeButtonElement.addEventListener("click", () => {
            currentSettings.favorites = currentSettings.favorites.filter((entry) => entry.id !== favorite.id);

            if (currentSettings.homePageFavoriteId === favorite.id) {
                currentSettings.homePageFavoriteId = "";
            }

            renderFavorites();
            renderHomeFavoritesSelect();
        });

        itemElement.appendChild(upButtonElement);
        itemElement.appendChild(downButtonElement);
        itemElement.appendChild(removeButtonElement);

        favoritesListElement.appendChild(itemElement);
    }
}

function renderHistory() {
    historyListElement.innerHTML = "";

    for (let historyEntry of currentSettings.history) {
        const itemElement = document.createElement("li");
        itemElement.textContent = `${historyEntry.title} (${new Date(historyEntry.visitedAt).toLocaleString()})`;
        historyListElement.appendChild(itemElement);
    }
}

async function loadSettings() {
    currentSettings = await browser.runtime.sendMessage({ type: "GET_SETTINGS" });

    homeBlankElement.checked = currentSettings.homePageMode !== "url";
    homeUrlElement.checked = currentSettings.homePageMode === "url";
    homeUrlInputElement.value = currentSettings.homePageUrl || "";
    maxHistoryItemsElement.value = String(currentSettings.maxHistoryItems || 100);
    enableSyncElement.checked = Boolean(currentSettings.useSyncStorage);

    renderFavorites();
    renderHomeFavoritesSelect();
    renderHistory();
}

addFavoriteElement.addEventListener("click", () => {
    const title = String(favoriteTitleElement.value || "").trim();
    const url = normalizeUrl(favoriteUrlElement.value);
    const folder = String(favoriteFolderElement.value || "General").trim() || "General";

    if (!title || !url) {
        statusTextElement.textContent = "Please provide valid title and URL.";
        return;
    }

    currentSettings.favorites.push({
        id: crypto.randomUUID(),
        title,
        url,
        folder
    });

    favoriteTitleElement.value = "";
    favoriteUrlElement.value = "";
    favoriteFolderElement.value = "";

    renderFavorites();
    renderHomeFavoritesSelect();
});

clearHistoryElement.addEventListener("click", () => {
    currentSettings.history = [];
    renderHistory();
});

exportSettingsElement.addEventListener("click", async () => {
    const exportedSettings = await browser.runtime.sendMessage({ type: "GET_SETTINGS" });
    const exportedJson = JSON.stringify(exportedSettings, null, 2);
    const blob = new Blob([exportedJson], { type: "application/json" });
    const downloadUrl = URL.createObjectURL(blob);
    const anchorElement = document.createElement("a");

    anchorElement.href = downloadUrl;
    anchorElement.download = "your-page-on-sidebar-settings.json";
    anchorElement.click();

    URL.revokeObjectURL(downloadUrl);
});

importSettingsFileElement.addEventListener("change", async (event) => {
    const inputElement = event.target;

    if (!inputElement.files || inputElement.files.length === 0) {
        return;
    }

    const file = inputElement.files[0];
    const fileText = await file.text();

    try {
        const parsedData = JSON.parse(fileText);
        await browser.runtime.sendMessage({ type: "SAVE_SETTINGS", payload: parsedData });
        await loadSettings();
        statusTextElement.textContent = "Settings imported.";
    } catch (error) {
        statusTextElement.textContent = "Invalid import file.";
    }
});

saveSettingsElement.addEventListener("click", async () => {
    const selectedMode = homeUrlElement.checked ? "url" : "blank";
    const homeUrl = selectedMode === "url" ? normalizeUrl(homeUrlInputElement.value) : "";
    const homeFavoriteId = String(homeFavoriteSelectElement.value || "");
    const maxHistoryItems = Number(maxHistoryItemsElement.value || "100");

    if (selectedMode === "url" && !homeUrl && !homeFavoriteId) {
        statusTextElement.textContent = "Choose a valid home URL or favorite.";
        return;
    }

    if (maxHistoryItems < 10 || maxHistoryItems > 1000) {
        statusTextElement.textContent = "Max history must be between 10 and 1000.";
        return;
    }

    const payload = {
        homePageMode: selectedMode,
        homePageUrl: homeUrl,
        homePageFavoriteId: homeFavoriteId,
        useSyncStorage: Boolean(enableSyncElement.checked),
        favorites: currentSettings.favorites,
        history: currentSettings.history,
        maxHistoryItems: maxHistoryItems
    };

    await browser.runtime.sendMessage({ type: "SAVE_SETTINGS", payload });

    statusTextElement.textContent = "Settings saved.";
});

loadSettings();
