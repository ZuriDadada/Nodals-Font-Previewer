import { Archive } from "./libarchive.js";

Archive.init({
    workerUrl: "/worker-bundle.js"
});

// ==========================================
// Global Variables and DOM Elements
// ==========================================
const fontUpload = document.getElementById("font-upload");
const fontList = document.getElementById("font-list");
const fontSelects = document.querySelectorAll(".font-select");

const fontURL = document.getElementById("font-url");
const loadFontURLButton = document.getElementById("load-font-url");
const loadFontURLStatus = document.getElementById("font-url-status");

const addBlockButton = document.getElementById("add-block");
const editorBlocksContainer = document.getElementById("editor-blocks");

const loadedFonts = [];
const downloadProxy = "https://nodals-files-downloader.pages.dev/api/download";

// ==========================================
// Core Functions
// ==========================================

// Load a font
async function loadFont(blob, fontName, file = null) {
    // Avoid duplicate fonts
    if (loadedFonts.some(font => font.name === fontName)) {
        return false;
    }

    const objectURL = URL.createObjectURL(blob);

    const fontFace = new FontFace(
        fontName,
        `url("${objectURL}")`
    );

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
        throw new Error("ZIP file exceeds 100 MB");
    }

    try {
        const zip = await JSZip.loadAsync(file);

        const fontFiles = Object.values(zip.files).filter(entry => {
            return (
                !entry.dir &&
                /\.(ttf|otf|woff2?)$/i.test(entry.name)
            );
        });

        if (fontFiles.length === 0) {
            throw new Error("No supported font files found in ZIP");
        }

        // Check total uncompressed size
        const totalSize = fontFiles.reduce((total, entry) => {
            return total + (entry._data?.uncompressedSize || 0);
        }, 0);

        if (totalSize > maxExtractedSize) {
            throw new Error("Total uncompressed font size exceeds 500 MB");
        }

        let loadedCount = 0;

        for (const entry of fontFiles) {
            const blob = await entry.async("blob");

            const fontFileName = entry.name.split("/").pop();
            const fontName = fontFileName.replace(/\.[^/.]+$/, "");

            const loaded = await loadFont(blob, fontName);

            if (!loaded) {
                throw new Error(`Font loading failed or already exists: ${fontName}`);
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
        throw new Error("7z file exceeds 100 MB");
    }

    let archive;

    try {
        loadFontURLStatus.textContent = "Opening 7z...";
        archive = await Archive.open(file);

        // List archive contents without extracting everything
        loadFontURLStatus.textContent = "Reading 7z directory...";
        const entries = await archive.getFilesArray();

        const fontEntries = entries.filter(entry => {
            return (
                entry.file &&
                /\.(ttf|otf|woff2?)$/i.test(entry.file.name)
            );
        });

        if (fontEntries.length === 0) {
            throw new Error("No supported font files found in 7z");
        }

        // Check total font size
        const totalSize = fontEntries.reduce((total, entry) => {
            return total + entry.file.size;
        }, 0);

        if (totalSize > maxExtractedSize) {
            throw new Error("Total uncompressed font size exceeds 500 MB");
        }

        let loadedCount = 0;

        for (const entry of fontEntries) {
            loadFontURLStatus.textContent =
                `Extracting: ${entry.file.name}`;
            const fontFile = await entry.file.extract();

            const fontName = fontFile.name.replace(
                /\.[^/.]+$/,
                ""
            );

            const loaded = await loadFont(
                fontFile,
                fontName,
                fontFile
            );

            if (!loaded) {
                throw new Error(
                    `Font loading failed or already exists: ${fontName}`
                );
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
// Event Listeners
// ==========================================

// Upload fonts
fontUpload.addEventListener("change", async (event) => {
    const files = Array.from(event.target.files);

    loadFontURLStatus.textContent = "Loading...";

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
                    throw new Error(`Font loading failed or already exists: ${fontName}`);
                }
            }
        }

        loadFontURLStatus.textContent = "File processing complete!";

    } catch (error) {
        loadFontURLStatus.textContent = `Load failed: ${error.message}`;

        console.error("Failed to upload font:", error);
    }

    fontUpload.value = "";
});

// Load font from URL
loadFontURLButton.addEventListener("click", async () => {
    const url = fontURL.value.trim();

    if (!url) {
        loadFontURLStatus.textContent = "Please enter a font download URL first";
        return;
    }

    try {
        const parsedURL = new URL(url);

        if (
            parsedURL.protocol !== "https:" &&
            parsedURL.protocol !== "http:"
        ) {
            throw new Error("Unsupported URL format");
        }

        const fileName = decodeURIComponent(
            parsedURL.pathname.split("/").pop()
        );

        const fontName =
            fileName.replace(/\.[^/.]+$/, "") || "Remote Font";

        loadFontURLStatus.textContent = "Loading...";
        loadFontURLButton.disabled = true;

        // Use the proxy for supported GitHub hosts.
        const githubHosts = [
            "github.com",
            "www.github.com",
            "raw.githubusercontent.com",
            "codeload.github.com",
            "gist.githubusercontent.com",
            "objects.githubusercontent.com",
            "release-assets.githubusercontent.com"
        ];

        const useProxy = githubHosts.includes(
            parsedURL.hostname.toLowerCase()
        );

        const downloadURL = useProxy
            ? `${downloadProxy}?url=${encodeURIComponent(parsedURL.href)}`
            : parsedURL.href;

        const response = await fetch(downloadURL);

        if (!response.ok) {
            let message = `HTTP ${response.status}`;

            try {
                const data = await response.json();

                if (data.error) {
                    message = data.error;
                }
            } catch {
                // Keep the original HTTP error.
            }

            throw new Error(message);
        }

        // Download with progress monitoring

        const reader = response.body.getReader();
        const contentLength = Number(
            response.headers.get("Content-Length")
        );

        const total = contentLength > 0 ? contentLength : null;

        let received = 0;
        const chunks = [];

        while (true) {
            const { done, value } = await reader.read();

            if (done) {
                break;
            }

            chunks.push(value);
            received += value.length;

            const downloaded = (
                received / (1024 * 1024)
            ).toFixed(2);

            if (total) {
                const totalMB = (
                    total / (1024 * 1024)
                ).toFixed(2);

                const percentage = (
                    received / total * 100
                ).toFixed(1);

                loadFontURLStatus.textContent =
                    `Downloading: ${downloaded} / ${totalMB} MiB (${percentage}%)`;
            } else {
                loadFontURLStatus.textContent =
                    `Downloading: Received ${downloaded} MiB`;
            }
        }

        const blob = new Blob(chunks, {
            type: response.headers.get("Content-Type") ||
                "application/octet-stream"
        });

        if (/\.zip$/i.test(fileName)) {
            await loadZip(blob, fileName);

            loadFontURLStatus.textContent = "ZIP file processing complete!";
            fontURL.value = "";
            return;
        }

        const loaded = await loadFont(blob, fontName);

        if (!loaded) {
            throw new Error("Font loading failed or already exists");
        }

        loadFontURLStatus.textContent = "Font loaded successfully!";
        fontURL.value = "";

    } catch (error) {
        loadFontURLStatus.textContent =
            `Load failed: ${error.message}`;

        console.error("Failed to load remote font:", error);

    } finally {
        loadFontURLButton.disabled = false;
    }
});

// ==========================================
// UI Updates and Interactions
// ==========================================

// Update font list
function updateFontList() {
    fontList.replaceChildren();

    if (loadedFonts.length === 0) {
        fontList.textContent = "No fonts loaded yet";
        return;
    }

    loadedFonts.forEach(font => {
        const item = document.createElement("div");
        item.className = "font-item";

        const name = document.createElement("span");
        name.textContent = font.name;

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-font";
        deleteButton.textContent = "Delete";
        deleteButton.dataset.fontName = font.name;

        item.appendChild(name);
        item.appendChild(deleteButton);

        fontList.appendChild(item);
    });
}

// Delete loaded font
fontList.addEventListener("click", event => {
    if (!event.target.matches(".delete-font")) {
        return;
    }

    const fontName = event.target.dataset.fontName;

    const index = loadedFonts.findIndex(
        font => font.name === fontName
    );

    if (index === -1) {
        return;
    }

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
        defaultOption.textContent = "Select a font";
        select.appendChild(defaultOption);

        loadedFonts.forEach(font => {
            const option = document.createElement("option");
            option.value = font.name;
            option.textContent = font.name;
            select.appendChild(option);
        });

        select.value = loadedFonts.some(font => font.name === selectedFont)
            ? selectedFont
            : "";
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

        previewText.textContent = textarea.value;

        previewText.style.fontFamily = fontSelect.value
            ? `"${fontSelect.value}"`
            : "inherit";

        previewText.style.fontSize = `${fontSize.value}px`;
        previewText.style.fontWeight = fontWeight.value;

        previewArea.appendChild(previewText);
    });
}

// Listen for editor changes
document.addEventListener("input", event => {
    const target = event.target;
    const block = target.closest(".editor-block");

    if (!block) {
        return;
    }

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
    } else if (
        target.matches(".font-select") ||
        target.matches(".editor-block textarea")
    ) {
        updatePreview();
    }
});

document.addEventListener("change", event => {
    const target = event.target;

    if (target.matches(".font-select")) {
        updatePreview();
    }

    if (
        target.matches(".font-size-number") ||
        target.matches(".font-weight-number")
    ) {
        const block = target.closest(".editor-block");
        const range = target.matches(".font-size-number")
            ? block.querySelector(".font-size")
            : block.querySelector(".font-weight");

        target.value = range.value;
        updatePreview();
    }
});

// Add editor block

// Create delete buttons
function updateDeleteButtons() {
    document.querySelectorAll(".editor-block").forEach(block => {
        let deleteButton = block.querySelector(".delete-block");

        if (!deleteButton) {
            deleteButton = document.createElement("button");
            deleteButton.className = "delete-block";
            deleteButton.textContent = "Delete Block";

            block.appendChild(deleteButton);
        }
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

        // Keep at least one editor block
        if (blocks.length <= 1) {
            return;
        }

        event.target.closest(".editor-block").remove();

        updatePreview();
    }
});
