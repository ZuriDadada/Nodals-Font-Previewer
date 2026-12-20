import { Archive } from "./libarchive.js";
import { translations, langMap } from "./i18n.js";

Archive.init({
    workerUrl: "/worker/bundle.js"
});

// ==========================================
// 1. Global Variables and DOM Elements
// ==========================================
const fontUpload = document.getElementById("font-upload");
const fontList = document.getElementById("font-list");
const fontSelects = document.querySelectorAll(".font-select");
const fontURL = document.getElementById("font-url");
const loadFontURLButton = document.getElementById("load-font-url");
const loadFontURLStatus = document.getElementById("font-url-status");
const addBlockButton = document.getElementById("add-block");
const editorBlocksContainer = document.getElementById("editor-blocks");
const languageSelector = document.getElementById("language-selector");

const loadedFonts = [];
const downloadProxy = "https://nodals-files-downloader.pages.dev/api/download";

let currentLang = "en";

// Function to apply translations with persistence
function setLanguage(lang) {
    currentLang = lang;

    document.documentElement.lang = langMap[lang] || "en-US";

    document.querySelectorAll("[data-i18n]").forEach(element => {
        const key = element.getAttribute("data-i18n");
        if (translations[lang][key]) {
            element.textContent = translations[lang][key];
        }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
        const key = element.getAttribute("data-i18n-placeholder");
        if (translations[lang][key]) {
            element.placeholder = translations[lang][key];
        }
    });

    updateFontList();
    updateDeleteButtons();

    try {
        localStorage.setItem("nodals-font-previewer-language", lang);
    } catch (error) {
        console.warn("Could not save language preference:", error);
    }
}

// Language selector event listener
languageSelector.addEventListener("change", (event) => {
    setLanguage(event.target.value);
});

// ==========================================
// 2. Core Functions
// ==========================================

// Font Manager
async function loadFont(blob, fontName, file = null) {
    if (loadedFonts.some(font => font.name === fontName)) {
        return false;
    }

    const objectURL = URL.createObjectURL(blob);
    const fontFace = new FontFace(fontName, `url("${objectURL}")`);

    try {
        await fontFace.load();
        document.fonts.add(fontFace);

        loadedFonts.push({
            name: fontName,
            file: file,
            fontFace: fontFace,
            objectURL: objectURL
        });

        updateFontList();
        updateFontSelects();
        updatePreview();

        return true;
    } catch (error) {
        URL.revokeObjectURL(objectURL);
        console.error(`Failed to load font: ${fontName}`, error);
        return false;
    }
}

// Load fonts from ZIP
async function loadZip(file, fileName = "Remote ZIP") {
    const maxZipSize = 100 * 1024 * 1024;
    const maxExtractedSize = 500 * 1024 * 1024;

    if (file.size > maxZipSize) {
        throw new Error(translations[currentLang].errorZipExceeds);
    }

    try {
        const zip = await JSZip.loadAsync(file);

        const fontFiles = Object.values(zip.files).filter(entry => {
            return !entry.dir && /\.(ttf|otf|woff2?)$/i.test(entry.name);
        });

        if (fontFiles.length === 0) {
            throw new Error(translations[currentLang].errorNoFontInZip);
        }

        const totalSize = fontFiles.reduce((total, entry) => {
            return total + (entry._data?.uncompressedSize || 0);
        }, 0);

        if (totalSize > maxExtractedSize) {
            throw new Error(translations[currentLang].errorUncompressedExceeds);
        }

        let loadedCount = 0;

        for (const entry of fontFiles) {
            const blob = await entry.async("blob");
            const fontFileName = entry.name.split("/").pop();
            const fontName = fontFileName.replace(/\.[^/.]+$/, "");

            const loaded = await loadFont(blob, fontName);

            if (!loaded) {
                throw new Error(translations[currentLang].errorLoadFailedExists + fontName);
            }

            loadedCount++;
        }

        return loadedCount;
    } catch (error) {
        console.error("Failed to load ZIP:", fileName, error);
        throw error;
    }
}

// Load fonts from 7z
async function load7z(file, fileName = "Remote 7z") {
    const maxArchiveSize = 100 * 1024 * 1024;
    const maxExtractedSize = 500 * 1024 * 1024;

    if (file.size > maxArchiveSize) {
        throw new Error(translations[currentLang].error7zExceeds);
    }

    let archive;

    try {
        loadFontURLStatus.textContent = translations[currentLang].statusOpening7z;
        archive = await Archive.open(file);

        loadFontURLStatus.textContent = translations[currentLang].statusReading7z;
        const entries = await archive.getFilesArray();

        const fontEntries = entries.filter(entry => {
            return entry.file && /\.(ttf|otf|woff2?)$/i.test(entry.file.name);
        });

        if (fontEntries.length === 0) {
            throw new Error(translations[currentLang].errorNoFontIn7z);
        }

        const totalSize = fontEntries.reduce((total, entry) => {
            return total + entry.file.size;
        }, 0);

        if (totalSize > maxExtractedSize) {
            throw new Error(translations[currentLang].errorUncompressedExceeds);
        }

        let loadedCount = 0;

        for (const entry of fontEntries) {
            loadFontURLStatus.textContent = translations[currentLang].statusExtracting + entry.file.name;
            const fontFile = await entry.file.extract();
            const fontName = fontFile.name.replace(/\.[^/.]+$/, "");

            const loaded = await loadFont(fontFile, fontName, fontFile);

            if (!loaded) {
                throw new Error(translations[currentLang].errorLoadFailedExists + fontName);
            }

            loadedCount++;
        }

        return loadedCount;
    } catch (error) {
        console.error("Failed to load 7z:", fileName, error);
        throw error;
    } finally {
        if (archive) {
            await archive.close();
        }
    }
}

// ==========================================
// 3. Event Listeners
// ==========================================

// Upload fonts
fontUpload.addEventListener("change", async (event) => {
    const files = Array.from(event.target.files);
    loadFontURLStatus.textContent = translations[currentLang].statusLoading;

    try {
        for (const file of files) {
            if (/\.zip$/i.test(file.name)) {
                await loadZip(file, file.name);
            } else if (/\.7z$/i.test(file.name)) {
                await load7z(file, file.name);
            } else {
                const fontName = file.name.replace(/\.[^/.]+$/, "");
                const loaded = await loadFont(file, fontName, file);

                if (!loaded) {
                    throw new Error(translations[currentLang].errorLoadFailedExists + fontName);
                }
            }
        }
        loadFontURLStatus.textContent = translations[currentLang].statusProcessingComplete;
    } catch (error) {
        loadFontURLStatus.textContent = translations[currentLang].statusLoadFailed + error.message;
        console.error("Failed to upload font:", error);
    }

    fontUpload.value = "";
});

// Load font from URL
loadFontURLButton.addEventListener("click", async () => {
    const url = fontURL.value.trim();

    if (!url) {
        loadFontURLStatus.textContent = translations[currentLang].errorEnterUrlFirst;
        return;
    }

    try {
        const parsedURL = new URL(url);

        if (parsedURL.protocol !== "https:" && parsedURL.protocol !== "http:") {
            throw new Error(translations[currentLang].errorUnsupportedURL);
        }

        const fileName = decodeURIComponent(parsedURL.pathname.split("/").pop());
        const fontName = fileName.replace(/\.[^/.]+$/, "") || "Remote Font";

        loadFontURLStatus.textContent = translations[currentLang].statusLoading;
        loadFontURLButton.disabled = true;

        const githubHosts = [
            "github.com",
            "www.github.com",
            "raw.githubusercontent.com",
            "codeload.github.com",
            "gist.githubusercontent.com",
            "objects.githubusercontent.com",
            "release-assets.githubusercontent.com"
        ];

        const useProxy = githubHosts.includes(parsedURL.hostname.toLowerCase());
        const downloadURL = useProxy
            ? `${downloadProxy}?url=${encodeURIComponent(parsedURL.href)}`
            : parsedURL.href;

        const response = await fetch(downloadURL);

        if (!response.ok) {
            let message = `HTTP ${response.status}`;
            try {
                const data = await response.json();
                if (data.error) message = data.error;
            } catch {
                // Keep the original HTTP error.
            }
            throw new Error(message);
        }

        const reader = response.body.getReader();
        const contentLength = Number(response.headers.get("Content-Length"));
        const total = contentLength > 0 ? contentLength : null;

        let received = 0;
        const chunks = [];

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            chunks.push(value);
            received += value.length;
            const downloaded = (received / (1024 * 1024)).toFixed(2);

            if (total) {
                const totalMB = (total / (1024 * 1024)).toFixed(2);
                const percentage = (received / total * 100).toFixed(1);
                loadFontURLStatus.textContent = `${translations[currentLang].statusDownloading}${downloaded} / ${totalMB} MiB (${percentage}%)`;
            } else {
                loadFontURLStatus.textContent = `${translations[currentLang].statusReceived}${downloaded} MiB`;
            }
        }

        const blob = new Blob(chunks, {
            type: response.headers.get("Content-Type") || "application/octet-stream"
        });

        if (/\.zip$/i.test(fileName)) {
            await loadZip(blob, fileName);
            loadFontURLStatus.textContent = translations[currentLang].statusZipComplete;
            fontURL.value = "";
            return;
        }

        const loaded = await loadFont(blob, fontName);
        if (!loaded) {
            throw new Error(translations[currentLang].errorFontLoadFailed);
        }

        loadFontURLStatus.textContent = translations[currentLang].statusFontLoaded;
        fontURL.value = "";
    } catch (error) {
        loadFontURLStatus.textContent = translations[currentLang].statusLoadFailed + error.message;
        console.error("Failed to load remote font:", error);
    } finally {
        loadFontURLButton.disabled = false;
    }
});

// ==========================================
// 4. UI Updates and Interactions
// ==========================================

// Update font list
function updateFontList() {
    fontList.replaceChildren();

    if (loadedFonts.length === 0) {
        fontList.textContent = translations[currentLang].noFontsLoaded;
        return;
    }

    loadedFonts.forEach(font => {
        const item = document.createElement("div");
        item.className = "font-item";

        const name = document.createElement("span");
        name.textContent = font.name;

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-font";
        deleteButton.textContent = translations[currentLang].deleteFont;
        deleteButton.dataset.fontName = font.name;

        item.appendChild(name);
        item.appendChild(deleteButton);
        fontList.appendChild(item);
    });
}

// Delete loaded font
fontList.addEventListener("click", event => {
    if (!event.target.matches(".delete-font")) return;

    const fontName = event.target.dataset.fontName;
    const index = loadedFonts.findIndex(font => font.name === fontName);

    if (index === -1) return;

    const font = loadedFonts[index];
    document.fonts.delete(font.fontFace);
    URL.revokeObjectURL(font.objectURL);
    loadedFonts.splice(index, 1);

    updateFontList();
    updateFontSelects();
    updatePreview();
});

// Update font selectors
function updateFontSelects() {
    document.querySelectorAll(".font-select").forEach(select => {
        const selectedFont = select.value;
        select.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = translations[currentLang].selectFontOption;
        select.appendChild(defaultOption);

        loadedFonts.forEach(font => {
            const option = document.createElement("option");
            option.value = font.name;
            option.textContent = font.name;
            select.appendChild(option);
        });

        select.value = loadedFonts.some(font => font.name === selectedFont) ? selectedFont : "";
    });
}

// Update font preview
function updatePreview() {
    const previewArea = document.getElementById("preview-area");
    const editorBlocks = document.querySelectorAll(".editor-block");

    previewArea.replaceChildren();

    editorBlocks.forEach(block => {
        const fontSelect = block.querySelector(".font-select");
        const fontSize = block.querySelector(".font-size");
        const fontWeight = block.querySelector(".font-weight");
        const textarea = block.querySelector("textarea");

        const previewText = document.createElement("p");
        previewText.textContent = textarea.value || translations[currentLang].previewAreaPlaceholder;
        previewText.style.fontFamily = fontSelect.value ? `"${fontSelect.value}"` : "inherit";
        previewText.style.fontSize = `${fontSize.value}px`;
        previewText.style.fontWeight = fontWeight.value;

        previewArea.appendChild(previewText);
    });
}

// Listen for editor changes
document.addEventListener("input", event => {
    const target = event.target;
    const block = target.closest(".editor-block");

    if (!block) return;

    if (target.matches(".font-size")) {
        block.querySelector(".font-size-number").value = target.value;
        updatePreview();
    } else if (target.matches(".font-size-number")) {
        if (target.value !== "") {
            block.querySelector(".font-size").value = target.value;
        }
        updatePreview();
    } else if (target.matches(".font-weight")) {
        block.querySelector(".font-weight-number").value = target.value;
        updatePreview();
    } else if (target.matches(".font-weight-number")) {
        if (target.value !== "") {
            block.querySelector(".font-weight").value = target.value;
        }
        updatePreview();
    } else if (target.matches(".font-select") || target.matches(".editor-block textarea")) {
        updatePreview();
    }
});

document.addEventListener("change", event => {
    const target = event.target;

    if (target.matches(".font-select")) {
        updatePreview();
    }

    if (target.matches(".font-size-number") || target.matches(".font-weight-number")) {
        const block = target.closest(".editor-block");
        const range = target.matches(".font-size-number")
            ? block.querySelector(".font-size")
            : block.querySelector(".font-weight");

        target.value = range.value;
        updatePreview();
    }
});

// Create delete buttons
function updateDeleteButtons() {
    document.querySelectorAll(".editor-block").forEach(block => {
        let deleteButton = block.querySelector(".delete-block");

        if (!deleteButton) {
            deleteButton = document.createElement("button");
            deleteButton.className = "delete-block";
            block.appendChild(deleteButton);
        }

        deleteButton.textContent = translations[currentLang].deleteBlock;
    });
}

// Add initial delete button
updateDeleteButtons();

// Add new editor block
addBlockButton.addEventListener("click", () => {
    const newBlock = document.querySelector(".editor-block").cloneNode(true);

    newBlock.querySelector(".font-select").value = "";
    newBlock.querySelector(".font-size").value = "24";
    newBlock.querySelector(".font-weight").value = "400";
    newBlock.querySelector(".font-size-number").value = "24";
    newBlock.querySelector(".font-weight-number").value = "400";
    newBlock.querySelector("textarea").value = "";

    editorBlocksContainer.appendChild(newBlock);

    updateFontSelects();
    updatePreview();
});

// Delete editor block
editorBlocksContainer.addEventListener("click", event => {
    if (event.target.matches(".delete-block")) {
        const blocks = document.querySelectorAll(".editor-block");

        if (blocks.length <= 1) return;

        event.target.closest(".editor-block").remove();
        updatePreview();
    }
});

// Get initial language from storage or browser settings
function getInitialLanguage() {
    try {
        const saved = localStorage.getItem("nodals-font-previewer-language");
        if (saved && translations[saved]) {
            return saved;
        }
    } catch (error) {
        console.warn("Could not read language preference:", error);
    }

    const browserLang = navigator.language.toLowerCase();

    if (browserLang.startsWith("zh")) {
        if (
            browserLang.includes("tw") ||
            browserLang.includes("hk") ||
            browserLang.includes("mo") ||
            browserLang.includes("hant")
        ) {
            return "zh-Hant";
        }
        return "zh-Hans";
    }

    if (browserLang.startsWith("ru")) return "ru";
    if (browserLang.startsWith("de")) return "de";
    if (browserLang.startsWith("ko")) return "ko";

    return "en";
}

// Initialize on load
const initialLang = getInitialLanguage();
languageSelector.value = initialLang;
setLanguage(initialLang);
