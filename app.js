
const state = {
  sourceLang: "auto",
  targetLang: "es",
  detectedLang: null,
  history: [],
  favorites: [],
  theme: "dark",
  uploadedFile: null,
  uploadedFileText: ""
};

let sourceTextarea, targetTextarea;
let sourceTrigger, targetTrigger;
let sourceMenu, targetMenu;
let sourceSearchInput, targetSearchInput;
let clearBtn, pasteBtn, voiceInputBtn, ttsSourceBtn;
let ttsTargetBtn, copyBtn, shareBtn, favoriteBtn;
let charCounter, loaderOverlay;
let swapBtn;


let recognition = null;
let speechUtterance = null;


document.addEventListener("DOMContentLoaded", () => {
  initDOM();
  loadLocalStorage();
  initTheme();
  populateDropdowns();
  setupEventListeners();
  initSpeechRecognition();


  renderHistory();
  renderFavorites();


  if (window.lucide) {
    window.lucide.createIcons();
  }
});


function initDOM() {
  sourceTextarea = document.getElementById("source-text");
  targetTextarea = document.getElementById("target-text");
  sourceTrigger = document.getElementById("source-trigger");
  targetTrigger = document.getElementById("target-trigger");
  sourceMenu = document.getElementById("source-menu");
  targetMenu = document.getElementById("target-menu");
  sourceSearchInput = document.getElementById("source-search-input");
  targetSearchInput = document.getElementById("target-search-input");

  clearBtn = document.getElementById("clear-btn");
  pasteBtn = document.getElementById("paste-btn");
  voiceInputBtn = document.getElementById("voice-input-btn");
  ttsSourceBtn = document.getElementById("tts-source-btn");

  ttsTargetBtn = document.getElementById("tts-target-btn");
  copyBtn = document.getElementById("copy-btn");
  shareBtn = document.getElementById("share-btn");
  favoriteBtn = document.getElementById("favorite-btn");

  charCounter = document.getElementById("char-counter");
  loaderOverlay = document.getElementById("loader-overlay");
  swapBtn = document.getElementById("swap-languages-btn");
}


function loadLocalStorage() {
  const localHistory = localStorage.getItem("translator_history") || localStorage.getItem("lingoflux_history");
  const localFavorites = localStorage.getItem("translator_favorites") || localStorage.getItem("lingoflux_favorites");
  const localTheme = localStorage.getItem("translator_theme") || localStorage.getItem("lingoflux_theme");
  const localSource = localStorage.getItem("translator_source_lang") || localStorage.getItem("lingoflux_source_lang");
  const localTarget = localStorage.getItem("translator_target_lang") || localStorage.getItem("lingoflux_target_lang");

  if (localHistory) state.history = JSON.parse(localHistory);
  if (localFavorites) state.favorites = JSON.parse(localFavorites);
  if (localTheme) state.theme = localTheme;
  if (localSource) state.sourceLang = localSource;
  if (localTarget) state.targetLang = localTarget;


  updateTriggerLabel("source", state.sourceLang);
  updateTriggerLabel("target", state.targetLang);
}


function initTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
}

function populateDropdowns() {
  const sourceAllList = document.getElementById("source-all-list");
  const sourcePopularGrid = document.getElementById("source-popular-grid");
  const targetAllList = document.getElementById("target-all-list");
  const targetPopularGrid = document.getElementById("target-popular-grid");


  sourceAllList.innerHTML = "";
  sourcePopularGrid.innerHTML = "";
  targetAllList.innerHTML = "";
  targetPopularGrid.innerHTML = "";


  for (const [code, name] of Object.entries(LANGUAGES)) {

    const item = document.createElement("div");
    item.className = `lang-item ${code === state.sourceLang ? "selected" : ""}`;
    item.dataset.code = code;
    item.innerHTML = `<span>${name}</span>`;
    item.addEventListener("click", () => selectLanguage("source", code));
    sourceAllList.appendChild(item);


    if (POPULAR_LANGUAGES.includes(code)) {
      const popItem = document.createElement("div");
      popItem.className = `popular-item ${code === state.sourceLang ? "selected" : ""}`;
      popItem.dataset.code = code;
      popItem.textContent = name;
      popItem.addEventListener("click", () => selectLanguage("source", code));
      sourcePopularGrid.appendChild(popItem);
    }
  }


  for (const [code, name] of Object.entries(LANGUAGES)) {
    if (code === "auto") continue;


    const item = document.createElement("div");
    item.className = `lang-item ${code === state.targetLang ? "selected" : ""}`;
    item.dataset.code = code;
    item.innerHTML = `<span>${name}</span>`;
    item.addEventListener("click", () => selectLanguage("target", code));
    targetAllList.appendChild(item);


    if (POPULAR_LANGUAGES.includes(code)) {
      const popItem = document.createElement("div");
      popItem.className = `popular-item ${code === state.targetLang ? "selected" : ""}`;
      popItem.dataset.code = code;
      popItem.textContent = name;
      popItem.addEventListener("click", () => selectLanguage("target", code));
      targetPopularGrid.appendChild(popItem);
    }
  }
}


function selectLanguage(type, code) {
  if (type === "source") {
    state.sourceLang = code;
    state.detectedLang = null;
    localStorage.setItem("translator_source_lang", code);
    updateTriggerLabel("source", code);
    updateDropdownSelectionHighlight("source", code);
    updateQuickPillsUI("source", code);
    sourceMenu.classList.remove("open");
  } else {
    state.targetLang = code;
    localStorage.setItem("translator_target_lang", code);
    updateTriggerLabel("target", code);
    updateDropdownSelectionHighlight("target", code);
    updateQuickPillsUI("target", code);
    targetMenu.classList.remove("open");
  }


  if (sourceTextarea.value.trim()) {
    performTranslation();
  }
}


function updateTriggerLabel(type, code) {
  const triggerText = document.getElementById(`${type}-selected-text`);
  if (triggerText) {
    triggerText.textContent = LANGUAGES[code] || code;
  }
}


function updateDropdownSelectionHighlight(type, code) {
  const menu = document.getElementById(`${type}-menu`);
  if (!menu) return;


  const items = menu.querySelectorAll(".lang-item");
  items.forEach(item => {
    if (item.dataset.code === code) {
      item.classList.add("selected");
    } else {
      item.classList.remove("selected");
    }
  });


  const populars = menu.querySelectorAll(".popular-item");
  populars.forEach(pop => {
    if (pop.dataset.code === code) {
      pop.classList.add("selected");
    } else {
      pop.classList.remove("selected");
    }
  });
}


function updateQuickPillsUI(type, code) {
  const pillsContainer = document.getElementById(`${type}-quick-pills`);
  if (!pillsContainer) return;

  const pills = pillsContainer.querySelectorAll(".pill");
  pills.forEach(pill => {
    if (pill.dataset.lang === code) {
      pill.classList.add("active");
    } else {
      pill.classList.remove("active");
    }
  });
}

function setupEventListeners() {

  document.getElementById("theme-toggle").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    localStorage.setItem("translator_theme", state.theme);
    initTheme();
  });


  sourceTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    targetMenu.classList.remove("open");
    sourceMenu.classList.toggle("open");
    if (sourceMenu.classList.contains("open")) {
      sourceSearchInput.value = "";
      filterLanguages("source", "");
      sourceSearchInput.focus();
    }
  });

  targetTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    sourceMenu.classList.remove("open");
    targetMenu.classList.toggle("open");
    if (targetMenu.classList.contains("open")) {
      targetSearchInput.value = "";
      filterLanguages("target", "");
      targetSearchInput.focus();
    }
  });


  sourceMenu.addEventListener("click", (e) => e.stopPropagation());
  targetMenu.addEventListener("click", (e) => e.stopPropagation());


  document.addEventListener("click", () => {
    sourceMenu.classList.remove("open");
    targetMenu.classList.remove("open");
  });


  sourceSearchInput.addEventListener("input", (e) => {
    filterLanguages("source", e.target.value);
  });

  targetSearchInput.addEventListener("input", (e) => {
    filterLanguages("target", e.target.value);
  });


  document.querySelectorAll("#source-quick-pills .pill").forEach(pill => {
    pill.addEventListener("click", () => {
      selectLanguage("source", pill.dataset.lang);
    });
  });

  document.querySelectorAll("#target-quick-pills .pill").forEach(pill => {
    pill.addEventListener("click", () => {
      selectLanguage("target", pill.dataset.lang);
    });
  });


  let debounceTimer;
  sourceTextarea.addEventListener("input", () => {
    const text = sourceTextarea.value;
    charCounter.textContent = `${text.length} / 5000`;
    clearBtn.style.display = text ? "flex" : "none";

    clearTimeout(debounceTimer);

    if (!text.trim()) {
      targetTextarea.value = "";
      updateFavoriteButtonState();
      return;
    }

    debounceTimer = setTimeout(() => {
      performTranslation();
    }, 600);
  });

  clearBtn.addEventListener("click", () => {
    sourceTextarea.value = "";
    targetTextarea.value = "";
    charCounter.textContent = "0 / 5000";
    clearBtn.style.display = "none";
    updateFavoriteButtonState();
    sourceTextarea.focus();
  });


  pasteBtn.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        sourceTextarea.value = text;
        sourceTextarea.dispatchEvent(new Event("input"));
        showToast("Text pasted from clipboard", "info");
      }
    } catch (err) {
      showToast("Could not access clipboard. Please paste manually.", "error");
    }
  });


  copyBtn.addEventListener("click", () => {
    const text = targetTextarea.value.trim();
    if (!text) return;

    navigator.clipboard.writeText(text)
      .then(() => {
        showToast("Translation copied to clipboard", "success");
      })
      .catch(() => {
        showToast("Failed to copy text", "error");
      });
  });


  shareBtn.addEventListener("click", () => {
    const sourceText = sourceTextarea.value.trim();
    const targetText = targetTextarea.value.trim();
    if (!sourceText) return;


    const origin = window.location.origin + window.location.pathname;
    const shareUrl = `${origin}?sl=${state.sourceLang}&tl=${state.targetLang}&text=${encodeURIComponent(sourceText)}`;

    if (navigator.share) {
      navigator.share({
        title: "Translator Translation",
        text: `Translate: "${sourceText}" to "${targetText}"`,
        url: shareUrl
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(shareUrl)
        .then(() => {
          showToast("Shareable link copied to clipboard!", "success");
        });
    }
  });


  favoriteBtn.addEventListener("click", toggleFavoriteCurrent);


  swapBtn.addEventListener("click", swapLanguages);


  ttsSourceBtn.addEventListener("click", () => {
    const text = sourceTextarea.value.trim();
    const lang = state.sourceLang === "auto" ? (state.detectedLang || "en") : state.sourceLang;
    speakText(text, lang);
  });

  ttsTargetBtn.addEventListener("click", () => {
    const text = targetTextarea.value.trim();
    speakText(text, state.targetLang);
  });


  voiceInputBtn.addEventListener("click", toggleVoiceTyping);

  document.querySelectorAll(".tab-nav-item").forEach(tabBtn => {
    tabBtn.addEventListener("click", () => {
      document.querySelectorAll(".tab-nav-item").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));

      tabBtn.classList.add("active");
      const panelId = `${tabBtn.dataset.tab}-panel`;
      document.getElementById(panelId).classList.add("active");
    });
  });


  document.getElementById("clear-history-btn").addEventListener("click", () => {
    state.history = [];
    localStorage.setItem("translator_history", JSON.stringify(state.history));
    renderHistory();
    showToast("History cleared", "info");
  });

  document.getElementById("clear-favorites-btn").addEventListener("click", () => {
    state.favorites = [];
    localStorage.setItem("translator_favorites", JSON.stringify(state.favorites));
    renderFavorites();
    updateFavoriteButtonState();
    showToast("Saved translations cleared", "info");
  });


  const dropZone = document.getElementById("file-drop-zone");
  const fileInput = document.getElementById("file-input");
  const removeFileBtn = document.getElementById("remove-file-btn");
  const translateFileBtn = document.getElementById("translate-file-btn");


  ["dragenter", "dragover"].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.add("dragover");
    });
  });

  ["dragleave", "drop"].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.remove("dragover");
    });
  });

  dropZone.addEventListener("drop", (e) => {
    const dt = e.dataTransfer;
    const file = dt.files[0];
    handleFileSelection(file);
  });

  dropZone.addEventListener("click", () => {
    fileInput.click();
  });

  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    handleFileSelection(file);
  });

  removeFileBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    resetFileUploader();
  });

  translateFileBtn.addEventListener("click", performFileTranslation);

  document.getElementById("copy-file-output-btn").addEventListener("click", () => {
    const text = document.getElementById("file-translated-text").textContent;
    if (text) {
      navigator.clipboard.writeText(text).then(() => {
        showToast("Translated file text copied!", "success");
      });
    }
  });

  document.getElementById("download-file-output-btn").addEventListener("click", () => {
    const text = document.getElementById("file-translated-text").textContent;
    if (text && state.uploadedFile) {
      const origName = state.uploadedFile.name.substring(0, state.uploadedFile.name.lastIndexOf("."));
      const extension = state.uploadedFile.name.substring(state.uploadedFile.name.lastIndexOf("."));
      const newName = `${origName}_translated_${state.targetLang}${extension}`;
      downloadFile(newName, text);
    }
  });


  handleQueryParameters();
}


function filterLanguages(type, query) {
  const menu = document.getElementById(`${type}-menu`);
  const list = document.getElementById(`${type}-all-list`);
  const popularSection = document.getElementById(`${type}-popular-section`);

  const items = list.querySelectorAll(".lang-item");
  const cleanQuery = query.trim().toLowerCase();

  items.forEach(item => {
    const text = item.textContent.toLowerCase();
    if (text.includes(cleanQuery)) {
      item.style.display = "flex";
    } else {
      item.style.display = "none";
    }
  });


  if (popularSection) {
    popularSection.style.display = cleanQuery ? "none" : "block";
  }
}


function swapLanguages() {
  const sourceText = sourceTextarea.value.trim();
  const targetText = targetTextarea.value.trim();


  const currentTarget = state.targetLang;

  let nextSource = currentTarget;
  let nextTarget = currentSource === "auto" ? (state.detectedLang || "en") : currentSource;

  state.sourceLang = nextSource;
  state.targetLang = nextTarget;
  state.detectedLang = null;

  localStorage.setItem("translator_source_lang", nextSource);
  localStorage.setItem("translator_target_lang", nextTarget);

  updateTriggerLabel("source", nextSource);
  updateTriggerLabel("target", nextTarget);

  updateDropdownSelectionHighlight("source", nextSource);
  updateDropdownSelectionHighlight("target", nextTarget);

  updateQuickPillsUI("source", nextSource);
  updateQuickPillsUI("target", nextTarget);


  sourceTextarea.value = targetText;
  targetTextarea.value = sourceText;

  charCounter.textContent = `${sourceTextarea.value.length} / 5000`;
  clearBtn.style.display = sourceTextarea.value ? "flex" : "none";

  updateFavoriteButtonState();

  if (sourceTextarea.value.trim()) {
    performTranslation();
  }
}

async function performTranslation() {
  const text = sourceTextarea.value.trim();
  const source = state.sourceLang;
  const target = state.targetLang;

  if (!text) {
    targetTextarea.value = "";
    return;
  }

  showLoader(true);

  try {
    const result = await translateAPI(text, source, target);
    targetTextarea.value = result;


    saveToHistoryDebounced(text, result, source, target);
    updateFavoriteButtonState();
  } catch (error) {
    console.error("Translation Engine error:", error);
    showToast("Translation error. Checked connection?", "error");
  } finally {
    showLoader(false);
  }
}


async function translateAPI(text, source, target) {

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${source}&tl=${target}&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Google API error");

    const data = await response.json();


    if (source === "auto" && data[2]) {
      state.detectedLang = data[2];
      const detectedLabel = LANGUAGES[data[2]] || data[2];
      document.getElementById("source-selected-text").textContent = `Auto (Detected: ${detectedLabel})`;
    }

    let translated = "";
    if (data && data[0]) {
      data[0].forEach(part => {
        if (part[0]) translated += part[0];
      });
      return translated;
    }
    throw new Error("Parsing Google payload failed");
  } catch (err) {
    console.warn("Google API failed, attempting MyMemory fallback...", err);


    const memSource = source === "auto" ? "autodetect" : source;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${memSource}|${target}`;

    const response = await fetch(url);
    if (!response.ok) throw new Error("MyMemory translation failed");

    const data = await response.json();
    if (data && data.responseData && data.responseData.translatedText) {
      return data.responseData.translatedText;
    }
    throw new Error("All translation backends exhausted");
  }
}

let historySaveTimer;
function saveToHistoryDebounced(sourceText, translatedText, sourceLang, targetLang) {
  clearTimeout(historySaveTimer);
  historySaveTimer = setTimeout(() => {
    if (!sourceText.trim()) return;


    const topItem = state.history[0];
    if (topItem && topItem.sourceText === sourceText && topItem.targetLang === targetLang) {
      return;
    }

    const item = {
      id: Date.now(),
      sourceText,
      translatedText,
      sourceLang,
      targetLang,
      detectedLang: state.detectedLang,
      timestamp: new Date().toISOString(),
      isFavorite: false
    };

    state.history.unshift(item);
    if (state.history.length > 50) {
      state.history.pop();
    }

    localStorage.setItem("translator_history", JSON.stringify(state.history));
    renderHistory();
  }, 3000);
}


function toggleFavoriteCurrent() {
  const sourceText = sourceTextarea.value.trim();
  const translatedText = targetTextarea.value.trim();
  const sourceLang = state.sourceLang;
  const targetLang = state.targetLang;

  if (!sourceText || !translatedText) return;

  const existingIndex = state.favorites.findIndex(
    f => f.sourceText === sourceText && f.targetLang === targetLang
  );

  const starIcon = document.querySelector("#favorite-btn .favorite-icon");

  if (existingIndex > -1) {
    state.favorites.splice(existingIndex, 1);
    starIcon.classList.remove("active");
    showToast("Removed from Saved Items", "info");
  } else {
    const item = {
      id: Date.now(),
      sourceText,
      translatedText,
      sourceLang,
      targetLang,
      timestamp: new Date().toISOString()
    };
    state.favorites.unshift(item);
    starIcon.classList.add("active");
    showToast("Saved to Favorites", "success");
  }

  localStorage.setItem("translator_favorites", JSON.stringify(state.favorites));
  renderFavorites();
}


function updateFavoriteButtonState() {
  const sourceText = sourceTextarea.value.trim();
  const targetLang = state.targetLang;
  const starIcon = document.querySelector("#favorite-btn .favorite-icon");

  if (!sourceText) {
    starIcon.classList.remove("active");
    return;
  }

  const isFav = state.favorites.some(
    f => f.sourceText === sourceText && f.targetLang === targetLang
  );

  if (isFav) {
    starIcon.classList.add("active");
  } else {
    starIcon.classList.remove("active");
  }
}


function showLoader(visible) {
  if (visible) {
    loaderOverlay.classList.add("active");
  } else {
    loaderOverlay.classList.remove("active");
  }
}


function speakText(text, langCode) {
  if (!("speechSynthesis" in window)) {
    showToast("Speech Synthesis is not supported in this browser.", "error");
    return;
  }

  window.speechSynthesis.cancel();

  if (!text) return;

  speechUtterance = new SpeechSynthesisUtterance(text);

  const voices = window.speechSynthesis.getVoices();
  const searchLang = langCode.toLowerCase();

  let targetVoice = voices.find(v => v.lang.toLowerCase() === searchLang);
  if (!targetVoice) {
    targetVoice = voices.find(v => v.lang.toLowerCase().startsWith(searchLang.split("-")[0]));
  }

  if (targetVoice) {
    speechUtterance.voice = targetVoice;
  }

  speechUtterance.lang = langCode;
  window.speechSynthesis.speak(speechUtterance);
}


function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    voiceInputBtn.classList.add("recording");
    showToast("Listening... Speak now", "info");
  };

  recognition.onend = () => {
    voiceInputBtn.classList.remove("recording");
  };

  recognition.onerror = (e) => {
    console.error("Speech Recognition error:", e);
    voiceInputBtn.classList.remove("recording");
    if (e.error === "not-allowed") {
      showToast("Microphone permission denied", "error");
    } else {
      showToast("Speech recognition issue occurred", "error");
    }
  };

  recognition.onresult = (e) => {
    const transcript = e.results[0][0].transcript;
    if (transcript) {
      const origText = sourceTextarea.value;
      sourceTextarea.value = origText ? `${origText} ${transcript}` : transcript;
      sourceTextarea.dispatchEvent(new Event("input"));
    }
  };
}


function toggleVoiceTyping() {
  if (!recognition) {
    showToast("Voice typing is not supported in this browser. Try Chrome or Edge.", "error");
    return;
  }

  if (voiceInputBtn.classList.contains("recording")) {
    recognition.stop();
  } else {

    const currentLang = state.sourceLang === "auto" ? "en-US" : state.sourceLang;
    recognition.lang = currentLang;
    recognition.start();
  }
}

function renderHistory() {
  const container = document.getElementById("history-list-container");
  if (!container) return;

  if (state.history.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="history" class="empty-icon"></i>
        <p>No translation history available.</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  container.innerHTML = "";

  state.history.forEach(item => {
    const card = document.createElement("div");
    card.className = "list-card-item";


    const srcName = LANGUAGES[item.sourceLang] || item.sourceLang;
    const tgtName = LANGUAGES[item.targetLang] || item.targetLang;

    const isFav = state.favorites.some(
      f => f.sourceText === item.sourceText && f.targetLang === item.targetLang
    );

    card.innerHTML = `
      <div class="list-card-content">
        <div class="list-card-langs">
          <span>${srcName}</span>
          <i data-lucide="arrow-right" class="list-card-arrow"></i>
          <span>${tgtName}</span>
        </div>
        <p class="list-card-source">${escapeHtml(item.sourceText)}</p>
        <p class="list-card-target">${escapeHtml(item.translatedText)}</p>
      </div>
      <div class="list-card-actions">
        <button class="star-item-btn ${isFav ? 'active' : ''}" title="Save translation">
          <i data-lucide="star"></i>
        </button>
        <button class="delete-item-btn" title="Delete record">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    `;


    card.addEventListener("click", () => {
      loadTranslationToMainPanel(item);
    });


    const starBtn = card.querySelector(".star-item-btn");
    starBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavoriteFromList(item, starBtn);
    });

    const deleteBtn = card.querySelector(".delete-item-btn");
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteHistoryItem(item.id);
    });

    container.appendChild(card);
  });

  if (window.lucide) window.lucide.createIcons();
}


function renderFavorites() {
  const container = document.getElementById("favorites-list-container");
  if (!container) return;

  if (state.favorites.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="star" class="empty-icon"></i>
        <p>No saved translations available.</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  container.innerHTML = "";

  state.favorites.forEach(item => {
    const card = document.createElement("div");
    card.className = "list-card-item";

    const srcName = LANGUAGES[item.sourceLang] || item.sourceLang;
    const tgtName = LANGUAGES[item.targetLang] || item.targetLang;

    card.innerHTML = `
      <div class="list-card-content">
        <div class="list-card-langs">
          <span>${srcName}</span>
          <i data-lucide="arrow-right" class="list-card-arrow"></i>
          <span>${tgtName}</span>
        </div>
        <p class="list-card-source">${escapeHtml(item.sourceText)}</p>
        <p class="list-card-target">${escapeHtml(item.translatedText)}</p>
      </div>
      <div class="list-card-actions">
        <button class="star-item-btn active" title="Unsave translation">
          <i data-lucide="star"></i>
        </button>
      </div>
    `;

    card.addEventListener("click", () => {
      loadTranslationToMainPanel(item);
    });

    const starBtn = card.querySelector(".star-item-btn");
    starBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeFavoriteFromFavoritesTab(item.id);
    });

    container.appendChild(card);
  });

  if (window.lucide) window.lucide.createIcons();
}


function loadTranslationToMainPanel(item) {
  state.sourceLang = item.sourceLang;
  state.targetLang = item.targetLang;
  state.detectedLang = item.detectedLang || null;

  updateTriggerLabel("source", item.sourceLang);
  if (item.sourceLang === "auto" && item.detectedLang) {
    const detectedName = LANGUAGES[item.detectedLang] || item.detectedLang;
    document.getElementById("source-selected-text").textContent = `Auto (Detected: ${detectedName})`;
  }
  updateTriggerLabel("target", item.targetLang);

  updateDropdownSelectionHighlight("source", item.sourceLang);
  updateDropdownSelectionHighlight("target", item.targetLang);

  updateQuickPillsUI("source", item.sourceLang);
  updateQuickPillsUI("target", item.targetLang);

  sourceTextarea.value = item.sourceText;
  targetTextarea.value = item.translatedText;

  charCounter.textContent = `${item.sourceText.length} / 5000`;
  clearBtn.style.display = "flex";

  updateFavoriteButtonState();

  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast("Translation loaded", "info");
}


function toggleFavoriteFromList(item, buttonElement) {
  const index = state.favorites.findIndex(
    f => f.sourceText === item.sourceText && f.targetLang === item.targetLang
  );

  if (index > -1) {
    state.favorites.splice(index, 1);
    buttonElement.classList.remove("active");
    showToast("Removed from Saved Items", "info");
  } else {
    state.favorites.unshift({
      id: Date.now(),
      sourceText: item.sourceText,
      translatedText: item.translatedText,
      sourceLang: item.sourceLang,
      targetLang: item.targetLang,
      timestamp: new Date().toISOString()
    });
    buttonElement.classList.add("active");
    showToast("Saved to Favorites", "success");
  }

  localStorage.setItem("translator_favorites", JSON.stringify(state.favorites));
  renderFavorites();
  updateFavoriteButtonState();
}


function removeFavoriteFromFavoritesTab(id) {
  state.favorites = state.favorites.filter(f => f.id !== id);
  localStorage.setItem("translator_favorites", JSON.stringify(state.favorites));
  renderFavorites();
  renderHistory();
  updateFavoriteButtonState();
  showToast("Removed from Saved Items", "info");
}


function deleteHistoryItem(id) {
  state.history = state.history.filter(h => h.id !== id);
  localStorage.setItem("translator_history", JSON.stringify(state.history));
  renderHistory();
  showToast("Item deleted", "info");
}


function handleFileSelection(file) {
  if (!file) return;


  const validExtensions = [".txt", ".md", ".html", ".json"];
  const fileExt = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();

  if (!validExtensions.includes(fileExt)) {
    showToast("Unsupported file type. Please upload a text file.", "error");
    return;
  }

  if (file.size > 100 * 1024) {
    showToast("File size too large. Keep it under 100KB.", "error");
    return;
  }

  state.uploadedFile = file;

  const reader = new FileReader();
  reader.onload = (e) => {
    state.uploadedFileText = e.target.result;


    document.getElementById("file-drop-zone").style.display = "none";
    document.getElementById("file-status-box").style.display = "flex";
    document.getElementById("selected-file-name").textContent = file.name;
    document.getElementById("selected-file-size").textContent = formatBytes(file.size);
    document.getElementById("file-output-box").style.display = "none";
  };

  reader.onerror = () => {
    showToast("Error reading file", "error");
  };

  reader.readAsText(file);
}


function resetFileUploader() {
  state.uploadedFile = null;
  state.uploadedFileText = "";
  document.getElementById("file-input").value = "";
  document.getElementById("file-drop-zone").style.display = "flex";
  document.getElementById("file-status-box").style.display = "none";
  document.getElementById("file-output-box").style.display = "none";
}


async function performFileTranslation() {
  if (!state.uploadedFileText) {
    showToast("No document loaded", "error");
    return;
  }

  const transBtn = document.getElementById("translate-file-btn");
  const origBtnContent = transBtn.innerHTML;

  transBtn.disabled = true;
  transBtn.innerHTML = `<div class="loader-spinner" style="width: 16px; height: 16px; border-width: 2px;"></div> <span>Translating File...</span>`;

  const source = state.sourceLang;
  const target = state.targetLang;

  try {

    const result = await translateParagraphs(state.uploadedFileText, source, target);

    document.getElementById("file-translated-text").textContent = result;
    document.getElementById("file-output-box").style.display = "block";
    showToast("Document translated successfully!", "success");


    saveToHistoryDebounced(`[File: ${state.uploadedFile.name}]`, `[File translated to ${LANGUAGES[target] || target}]`, source, target);
  } catch (err) {
    console.error("File translation failed:", err);
    showToast("Document translation failed.", "error");
  } finally {
    transBtn.disabled = false;
    transBtn.innerHTML = origBtnContent;
  }
}


async function translateParagraphs(text, source, target) {
  const paragraphs = text.split("\n");
  let translatedLines = [];

  for (let paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      translatedLines.push("");
      continue;
    }


    await delay(150);

    try {
      const translated = await translateAPI(trimmed, source, target);
      translatedLines.push(translated);
    } catch (e) {
      console.warn("Failed chunk translation, using original fallback.", e);
      translatedLines.push(paragraph);
    }
  }

  return translatedLines.join("\n");
}


function handleQueryParameters() {
  const params = new URLSearchParams(window.location.search);
  const text = params.get("text");
  const sl = params.get("sl");
  const tl = params.get("tl");

  let triggerTranslation = false;

  if (sl && LANGUAGES[sl]) {
    state.sourceLang = sl;
    updateTriggerLabel("source", sl);
    updateDropdownSelectionHighlight("source", sl);
    updateQuickPillsUI("source", sl);
  }

  if (tl && LANGUAGES[tl] && tl !== "auto") {
    state.targetLang = tl;
    updateTriggerLabel("target", tl);
    updateDropdownSelectionHighlight("target", tl);
    updateQuickPillsUI("target", tl);
  }

  if (text) {
    sourceTextarea.value = decodeURIComponent(text);
    charCounter.textContent = `${sourceTextarea.value.length} / 5000`;
    clearBtn.style.display = "flex";
    triggerTranslation = true;
  }

  if (triggerTranslation) {

    setTimeout(() => {
      performTranslation();
    }, 400);
  }
}


function downloadFile(filename, text) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const element = document.createElement("a");
  element.setAttribute("href", url);
  element.setAttribute("download", filename);
  element.style.display = "none";

  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);

  URL.revokeObjectURL(url);
  showToast(`Downloaded: ${filename}`, "success");
}


function formatBytes(bytes, decimals = 1) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));


function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "toast-error" : ""}`;

  const icon = type === "error" ? "alert-triangle" : "check-circle";

  toast.innerHTML = `
    <i data-lucide="${icon}" class="toast-icon"></i>
    <span class="toast-message">${message}</span>
  `;

  container.appendChild(toast);

  if (window.lucide) {
    window.lucide.createIcons();
  }


  setTimeout(() => {
    toast.remove();
  }, 3000);
}
