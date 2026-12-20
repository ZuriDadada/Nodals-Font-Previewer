import { Archive } from "./libarchive.js";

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

// ==========================================
// 2. Internationalization (i18n) Dictionary
// ==========================================
const translations = {
        de: {
        headerSubtitle: "Schriftvorschau",
        languageLabel: "Sprache:",
        fontManagerTitle: "Schriftarten-Manager",
        urlPlaceholder: "Geben Sie die Download-URL der Schriftart ein...",
        loadFontButton: "Schriftart laden",
        noFontsLoaded: "Noch keine Schriftarten geladen",
        textEditorTitle: "Texteditor",
        fontLabel: "Schriftart:",
        selectFontOption: "Schriftart auswählen",
        sizeLabel: "Größe:",
        weightLabel: "Gewicht:",
        textLabel: "Text:",
        textPlaceholder: "Geben Sie den Vorschautext ein...",
        addBlockButton: "Textblock hinzufügen",
        fontPreviewTitle: "Schriftvorschau",
        previewAreaPlaceholder: "Der Vorschauinhalt wird hier angezeigt",
        deleteBlock: "Block löschen",
        deleteFont: "Löschen",
        statusLoading: "Wird geladen...",
        statusProcessingComplete: "Dateiverarbeitung abgeschlossen!",
        statusLoadFailed: "Laden fehlgeschlagen: ",
        statusZipComplete: "ZIP-Dateiverarbeitung abgeschlossen!",
        statusFontLoaded: "Schriftart erfolgreich geladen!",
        statusOpening7z: "7z wird geöffnet...",
        statusReading7z: "7z-Verzeichnis wird gelesen...",
        statusExtracting: "Wird extrahiert: ",
        statusDownloading: "Wird heruntergeladen: ",
        statusReceived: "Wird heruntergeladen: Empfangen ",
        errorZipExceeds: "ZIP-Datei überschreitet 100 MB",
        errorNoFontInZip: "Keine unterstützten Schriftartendateien in ZIP gefunden",
        errorUncompressedExceeds: "Die Gesamtgröße der entpackten Schriftarten überschreitet 500 MB",
        errorLoadFailedExists: "Schriftart konnte nicht geladen werden oder existiert bereits: ",
        error7zExceeds: "7z-Datei überschreitet 100 MB",
        errorNoFontIn7z: "Keine unterstützten Schriftartendateien in 7z gefunden",
        errorUnsupportedURL: "Nicht unterstütztes URL-Format",
        errorEnterUrlFirst: "Bitte geben Sie zuerst eine Download-URL für die Schriftart ein",
        errorFontLoadFailed: "Schriftart konnte nicht geladen werden oder existiert bereits"
    },
    en: {
        headerSubtitle: "Font Previewer",
        languageLabel: "Language:",
        fontManagerTitle: "Font Manager",
        urlPlaceholder: "Enter font download URL...",
        loadFontButton: "Load Font",
        noFontsLoaded: "No fonts loaded yet",
        textEditorTitle: "Text Editor",
        fontLabel: "Font:",
        selectFontOption: "Select a font",
        sizeLabel: "Size:",
        weightLabel: "Weight:",
        textLabel: "Text:",
        textPlaceholder: "Enter preview text...",
        addBlockButton: "Add Text Block",
        fontPreviewTitle: "Font Preview",
        previewAreaPlaceholder: "Preview content will appear here",
        deleteBlock: "Delete Block",
        deleteFont: "Delete",
        statusLoading: "Loading...",
        statusProcessingComplete: "File processing complete!",
        statusLoadFailed: "Load failed: ",
        statusZipComplete: "ZIP file processing complete!",
        statusFontLoaded: "Font loaded successfully!",
        statusOpening7z: "Opening 7z...",
        statusReading7z: "Reading 7z directory...",
        statusExtracting: "Extracting: ",
        statusDownloading: "Downloading: ",
        statusReceived: "Downloading: Received ",
        errorZipExceeds: "ZIP file exceeds 100 MB",
        errorNoFontInZip: "No supported font files found in ZIP",
        errorUncompressedExceeds: "Total uncompressed font size exceeds 500 MB",
        errorLoadFailedExists: "Font loading failed or already exists: ",
        error7zExceeds: "7z file exceeds 100 MB",
        errorNoFontIn7z: "No supported font files found in 7z",
        errorUnsupportedURL: "Unsupported URL format",
        errorEnterUrlFirst: "Please enter a font download URL first",
        errorFontLoadFailed: "Font loading failed or already exists"
    },
    ko: {
        headerSubtitle: "글꼴 미리보기",
        languageLabel: "언어:",
        fontManagerTitle: "글꼴 관리자",
        urlPlaceholder: "글꼴 다운로드 주소를 입력하십시오...",
        loadFontButton: "글꼴 불러오기",
        noFontsLoaded: "아직 불러온 글꼴이 없습니다",
        textEditorTitle: "텍스트 편집기",
        fontLabel: "글꼴:",
        selectFontOption: "글꼴을 선택하십시오",
        sizeLabel: "크기:",
        weightLabel: "굵기:",
        textLabel: "텍스트:",
        textPlaceholder: "미리보기 텍스트를 입력하십시오...",
        addBlockButton: "텍스트 블록 추가",
        fontPreviewTitle: "글꼴 미리보기",
        previewAreaPlaceholder: "미리보기 내용이 여기에 표시됩니다",
        deleteBlock: "블록 삭제",
        deleteFont: "삭제",
        statusLoading: "불러오는 중...",
        statusProcessingComplete: "파일 처리가 완료되었습니다!",
        statusLoadFailed: "불러오기 실패: ",
        statusZipComplete: "ZIP 파일 처리가 완료되었습니다!",
        statusFontLoaded: "글꼴이 성공적으로 불러와졌습니다!",
        statusOpening7z: "7z 파일을 여는 중...",
        statusReading7z: "7z 디렉터리를 읽는 중...",
        statusExtracting: "압축 해제 중: ",
        statusDownloading: "다운로드 중: ",
        statusReceived: "다운로드 중: 수신됨 ",
        errorZipExceeds: "ZIP 파일이 100MB를 초과합니다",
        errorNoFontInZip: "ZIP에서 지원되는 글꼴 파일을 찾을 수 없습니다",
        errorUncompressedExceeds: "압축 해제된 글꼴의 총 크기가 500MB를 초과합니다",
        errorLoadFailedExists: "글꼴 불러오기 실패 또는 이미 존재함: ",
        error7zExceeds: "7z 파일이 100MB를 초과합니다",
        errorNoFontIn7z: "7z에서 지원되는 글꼴 파일을 찾을 수 없습니다",
        errorUnsupportedURL: "지원되지 않는 URL 형식",
        errorEnterUrlFirst: "먼저 글꼴 다운로드 주소를 입력하십시오",
        errorFontLoadFailed: "글꼴 불러오기 실패 또는 이미 존재함"
    },
    ru: {
        headerSubtitle: "Предпросмотр шрифтов",
        languageLabel: "Язык:",
        fontManagerTitle: "Менеджер шрифтов",
        urlPlaceholder: "Введите URL для загрузки шрифта...",
        loadFontButton: "Загрузить шрифт",
        noFontsLoaded: "Шрифты еще не загружены",
        textEditorTitle: "Текстовый редактор",
        fontLabel: "Шрифт:",
        selectFontOption: "Выберите шрифт",
        sizeLabel: "Размер:",
        weightLabel: "Насыщенность:",
        textLabel: "Текст:",
        textPlaceholder: "Введите текст для предпросмотра...",
        addBlockButton: "Добавить текстовый блок",
        fontPreviewTitle: "Предпросмотр шрифта",
        previewAreaPlaceholder: "Здесь появится содержимое для предпросмотра",
        deleteBlock: "Удалить блок",
        deleteFont: "Удалить",
        statusLoading: "Загрузка...",
        statusProcessingComplete: "Обработка файла завершена!",
        statusLoadFailed: "Ошибка загрузки: ",
        statusZipComplete: "Обработка ZIP-файла завершена!",
        statusFontLoaded: "Шрифт успешно загружен!",
        statusOpening7z: "Открытие 7z...",
        statusReading7z: "Чтение каталога 7z...",
        statusExtracting: "Извлечение: ",
        statusDownloading: "Загрузка: ",
        statusReceived: "Загрузка: Получено ",
        errorZipExceeds: "ZIP-файл превышает 100 МБ",
        errorNoFontInZip: "В ZIP не найдены поддерживаемые файлы шрифтов",
        errorUncompressedExceeds: "Общий размер распакованных шрифтов превышает 500 МБ",
        errorLoadFailedExists: "Ошибка загрузки шрифта или он уже существует: ",
        error7zExceeds: "7z-файл превышает 100 МБ",
        errorNoFontIn7z: "В 7z не найдены поддерживаемые файлы шрифтов",
        errorUnsupportedURL: "Неподдерживаемый формат URL",
        errorEnterUrlFirst: "Пожалуйста, сначала введите URL для загрузки шрифта",
        errorFontLoadFailed: "Ошибка загрузки шрифта или он уже существует"
    },
    "zh-Hans": {
        headerSubtitle: "字体预览器",
        languageLabel: "语言：",
        fontManagerTitle: "字体管理",
        urlPlaceholder: "请输入字体下载地址……",
        loadFontButton: "加载字体",
        noFontsLoaded: "尚未加载字体",
        textEditorTitle: "文本编辑",
        fontLabel: "选择字体：",
        selectFontOption: "请选择字体",
        sizeLabel: "字级：",
        weightLabel: "字重：",
        textLabel: "输入文本：",
        textPlaceholder: "请输入预览文字……",
        addBlockButton: "新增文本区块",
        fontPreviewTitle: "字体预览",
        previewAreaPlaceholder: "预览内容将显示于此",
        deleteBlock: "删除区块",
        deleteFont: "删除",
        statusLoading: "正在加载……",
        statusProcessingComplete: "文件处理完成！",
        statusLoadFailed: "加载失败：",
        statusZipComplete: "ZIP 文件处理完成！",
        statusFontLoaded: "字体加载成功！",
        statusOpening7z: "正在开启 7z……",
        statusReading7z: "正在读取 7z 目录……",
        statusExtracting: "正在解压缩：",
        statusDownloading: "下载中：",
        statusReceived: "下载中：已接收 ",
        errorZipExceeds: "ZIP 文件超过 100 MB",
        errorNoFontInZip: "ZIP 中找不到支持的字型文件",
        errorUncompressedExceeds: "解压缩后的字体总大小超过 500 MB",
        errorLoadFailedExists: "字体加载失败或已存在：",
        error7zExceeds: "7z 文件超过 100 MB",
        errorNoFontIn7z: "7z 中找不到支持的字型文件",
        errorUnsupportedURL: "不支持的网址格式",
        errorEnterUrlFirst: "请先输入字体下载地址",
        errorFontLoadFailed: "字体加载失败或已经存在"
    },
    "zh-Hant": {
        headerSubtitle: "字型預覽器",
        languageLabel: "語言：",
        fontManagerTitle: "字型管理",
        urlPlaceholder: "請輸入字型下載地址……",
        loadFontButton: "載入字型",
        noFontsLoaded: "尚未載入字型",
        textEditorTitle: "文本編輯",
        fontLabel: "選擇字型：",
        selectFontOption: "請選擇字型",
        sizeLabel: "字級：",
        weightLabel: "字重：",
        textLabel: "輸入文本：",
        textPlaceholder: "請輸入預覽文字……",
        addBlockButton: "新增文本區塊",
        fontPreviewTitle: "字型預覽",
        previewAreaPlaceholder: "預覽內容將顯示於此",
        deleteBlock: "刪除區塊",
        deleteFont: "刪除",
        statusLoading: "正在載入……",
        statusProcessingComplete: "檔案處理完成！",
        statusLoadFailed: "載入失敗：",
        statusZipComplete: "ZIP 檔案處理完成！",
        statusFontLoaded: "字型載入成功！",
        statusOpening7z: "正在開啟 7z……",
        statusReading7z: "正在讀取 7z 目錄……",
        statusExtracting: "正在解壓縮：",
        statusDownloading: "下載中：",
        statusReceived: "下載中：已接收 ",
        errorZipExceeds: "ZIP 檔案超過 100 MB",
        errorNoFontInZip: "ZIP 中找不到支援的字型檔案",
        errorUncompressedExceeds: "解壓縮後的字型總大小超過 500 MB",
        errorLoadFailedExists: "字型載入失敗或已存在：",
        error7zExceeds: "7z 檔案超過 100 MB",
        errorNoFontIn7z: "7z 中找不到支援的字型檔案",
        errorUnsupportedURL: "不支援的網址格式",
        errorEnterUrlFirst: "請先輸入字型下載地址",
        errorFontLoadFailed: "字型載入失敗或已經存在"
    }
};

let currentLang = "en";

// Function to apply translations with persistence
function setLanguage(lang) {
    currentLang = lang;
    
    // Define a clear mapping for HTML lang attributes (BCP47 standard)
    const langMap = {
        "zh-Hans": "zh-CN",
        "zh-Hant": "zh-TW",
        "ko": "ko-KR",
        "ru": "ru-RU",
        "de": "de-DE",
        "en": "en-US"
    };

    // Set the html lang attribute based on the map, defaulting to en-US if not found
    document.documentElement.lang = langMap[lang] || "en-US";

    // Update static text content
    document.querySelectorAll("[data-i18n]").forEach(element => {
        const key = element.getAttribute("data-i18n");
        if (translations[lang][key]) {
            element.textContent = translations[lang][key];
        }
    });

    // Update placeholders
    document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
        const key = element.getAttribute("data-i18n-placeholder");
        if (translations[lang][key]) {
            element.placeholder = translations[lang][key];
        }
    });

    // Update ALL dynamic elements: Font List AND Delete Buttons
    updateFontList();       
    updateDeleteButtons();  

    // Save preference to localStorage
    try {
        localStorage.setItem("nodals-font-previewer-language", lang);
    } catch (error) {
        console.warn("Could not save language preference:", error);
    }
}

    // Update static text content
    document.querySelectorAll("[data-i18n]").forEach(element => {
        const key = element.getAttribute("data-i18n");
        if (translations[lang][key]) {
            element.textContent = translations[lang][key];
        }
    });

    // Update placeholders
    document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
        const key = element.getAttribute("data-i18n-placeholder");
        if (translations[lang][key]) {
            element.placeholder = translations[lang][key];
        }
    });

    // Update ALL dynamic elements: Font List AND Delete Buttons
    updateFontList();
    updateDeleteButtons();
}

// Language selector event listener
languageSelector.addEventListener("change", (event) => {
    setLanguage(event.target.value);
});

// ==========================================
// 3. Core Functions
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
// 4. Event Listeners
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
            "github.com", "www.github.com", "raw.githubusercontent.com",
            "codeload.github.com", "gist.githubusercontent.com",
            "objects.githubusercontent.com", "release-assets.githubusercontent.com"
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
// 5. UI Updates and Interactions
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

        // If button doesn't exist, create it
        if (!deleteButton) {
            deleteButton = document.createElement("button");
            deleteButton.className = "delete-block";
            block.appendChild(deleteButton);
        }

        // ALWAYS update the text content, regardless of whether we just created it or not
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
    // 1. Try saved preference
    try {
        const saved = localStorage.getItem("nodals-font-previewer-language");
        if (saved && translations[saved]) {
            return saved;
        }
    } catch (error) {
        console.warn("Could not read language preference:", error);
    }

    // 2. Detect from browser language
    const browserLang = navigator.language.toLowerCase();

    // Simplified Chinese detection
    if (browserLang.startsWith("zh")) {
        // Traditional Chinese regions: Taiwan, Hong Kong, Macau
        if (
            browserLang.includes("tw") ||
            browserLang.includes("hk") ||
            browserLang.includes("mo") ||
            browserLang.includes("hant")
        ) {
            return "zh-Hant";
        }
        // Default to Simplified for other zh variants (e.g., CN, SG)
        return "zh-Hans";
    }

    // Russian
    if (browserLang.startsWith("ru")) return "ru";

    // German
    if (browserLang.startsWith("de")) return "de";

    // Korean
    if (browserLang.startsWith("ko")) return "ko";

    // Fallback to English
    return "en";
}

// Initialize on load
const initialLang = getInitialLanguage();
languageSelector.value = initialLang; // Sync dropdown UI
setLanguage(initialLang);             // Apply translations
