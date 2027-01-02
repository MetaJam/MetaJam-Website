const releaseTrack = document.querySelector("#releaseTrack");
const screenshotsTrack = document.querySelector("#screenshotsTrack");
const galleryDialog = document.querySelector("#galleryDialog");
const dialogImage = document.querySelector("#dialogImage");
const dialogTitle = document.querySelector("#dialogTitle");
const galleryPrevious = document.querySelector("[data-gallery-previous]");
const galleryNext = document.querySelector("[data-gallery-next]");
const citationDialog = document.querySelector("#citationDialog");
const citationOpen = document.querySelector("[data-citation-open]");
const citationClose = document.querySelector("[data-citation-close]");
const citationText = document.querySelector("[data-citation-text]");
const citationCopy = document.querySelector("[data-citation-copy]");
const citationDownload = document.querySelector("[data-citation-download]");
const navLinks = document.querySelectorAll(".nav-links a[href^='#']");
const themeToggle = document.querySelector("[data-theme-toggle]");
const themeColorMeta = document.querySelector("meta[name='theme-color']");
let galleryItems = [];
let currentGalleryIndex = -1;
const themeStorageKey = "metajam-theme";

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function renderState(track, className, message) {
  if (!track) return;
  track.replaceChildren(createElement("div", className, message));
}

function getSystemTheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getStoredTheme() {
  try {
    return localStorage.getItem(themeStorageKey);
  } catch {
    return null;
  }
}

function storeTheme(theme) {
  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
}

function applyTheme(theme, shouldStore = false) {
  const normalizedTheme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = normalizedTheme;
  themeColorMeta?.setAttribute(
    "content",
    normalizedTheme === "dark" ? "#0b1118" : "#f6f8fb",
  );
  if (themeToggle) {
    const nextTheme = normalizedTheme === "dark" ? "light" : "dark";
    themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} mode`);
    themeToggle.setAttribute(
      "aria-pressed",
      normalizedTheme === "dark" ? "true" : "false",
    );
  }
  if (shouldStore) storeTheme(normalizedTheme);
}

function initThemeToggle() {
  applyTheme(
    getStoredTheme() ||
      document.documentElement.dataset.theme ||
      getSystemTheme(),
  );
  themeToggle?.addEventListener("click", () => {
    const currentTheme =
      document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    applyTheme(currentTheme === "dark" ? "light" : "dark", true);
  });
}

async function loadJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load ${url}`);
  }
  return response.json();
}

const initialVisibleReleases = 5;

function createReleaseItem(release, index) {
  const item = createElement("details", "release-item");
  if (index === 0) item.open = true;

  const summary = createElement("summary", "release-summary");
  const titleGroup = createElement("span", "release-summary-title");
  titleGroup.append(createElement("span", "release-version", release.title));
  if (index === 0) {
    titleGroup.append(createElement("span", "release-badge", "Latest"));
  }
  summary.append(titleGroup);

  const content = createElement("div", "release-body");
  content.innerHTML = release.html || "<p>No details yet.</p>";
  item.append(summary, content);
  return item;
}

function renderReleases(releases) {
  if (!releaseTrack) return;
  if (!releases.length) {
    renderState(
      releaseTrack,
      "empty-state",
      "No release notes were found in NEWS.md.",
    );
    return;
  }

  const visible = releases.slice(0, initialVisibleReleases);
  const older = releases.slice(initialVisibleReleases);
  const nodes = visible.map((release, index) =>
    createReleaseItem(release, index),
  );

  if (older.length) {
    const showMore = createElement(
      "button",
      "button secondary release-more",
      `Show older releases (${older.length})`,
    );
    showMore.type = "button";
    showMore.addEventListener("click", () => {
      const olderNodes = older.map((release, offset) =>
        createReleaseItem(release, initialVisibleReleases + offset),
      );
      showMore.replaceWith(...olderNodes);
    });
    nodes.push(showMore);
  }

  releaseTrack.replaceChildren(...nodes);
}

function showGalleryItem(index) {
  if (!galleryDialog || !dialogImage || !dialogTitle) return;
  if (!galleryItems.length) return;
  currentGalleryIndex = (index + galleryItems.length) % galleryItems.length;
  const item = galleryItems[currentGalleryIndex];
  dialogImage.src = item.src;
  dialogImage.alt = item.alt;
  dialogTitle.textContent = `${item.title} (${currentGalleryIndex + 1} of ${galleryItems.length})`;
}

function openGallery(index) {
  if (!galleryDialog || !galleryItems.length) return;
  showGalleryItem(index);
  if (typeof galleryDialog.showModal === "function") {
    galleryDialog.showModal();
    document.querySelector("[data-dialog-close]")?.focus();
  } else {
    window.open(galleryItems[currentGalleryIndex].src, "_blank", "noopener");
  }
}

function renderScreenshots(items) {
  if (!screenshotsTrack) return;
  galleryItems = items;
  if (!items.length) {
    renderState(screenshotsTrack, "empty-state", "Coming soon.");
    return;
  }

  screenshotsTrack.replaceChildren(
    ...items.map((item, index) => {
      const card = createElement("article", "screenshot-card");
      const button = createElement("button", "screenshot-button");
      button.type = "button";
      button.addEventListener("click", () => openGallery(index));
      const image = document.createElement("img");
      image.src = item.src;
      image.alt = item.alt;
      image.loading = "lazy";
      const title = createElement("span", "", item.title);
      button.append(image, title);
      card.append(button);
      return card;
    }),
  );
}

function initDialog() {
  document
    .querySelector("[data-dialog-close]")
    ?.addEventListener("click", () => {
      galleryDialog?.close();
    });
  galleryPrevious?.addEventListener("click", () =>
    showGalleryItem(currentGalleryIndex - 1),
  );
  galleryNext?.addEventListener("click", () =>
    showGalleryItem(currentGalleryIndex + 1),
  );
  galleryDialog?.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const protectedTarget = target?.closest(
      ".gallery-frame img, .dialog-close, .gallery-nav",
    );
    if (!protectedTarget) galleryDialog.close();
  });
  galleryDialog?.addEventListener("close", () => {
    currentGalleryIndex = -1;
  });
  document.addEventListener("keydown", (event) => {
    if (!galleryDialog?.open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      galleryDialog.close();
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showGalleryItem(currentGalleryIndex - 1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      showGalleryItem(currentGalleryIndex + 1);
    }
  });
}

let formattedCitation = "";
let citationCopyResetTimer = 0;

function renderCitation(citation) {
  if (!citationText) return;
  formattedCitation = citation.formatted?.trim() || "";
  citationText.textContent =
    formattedCitation || "Citation details could not be compiled.";
  if (citationCopy) {
    citationCopy.disabled = !formattedCitation;
  }
  if (citationDownload && citation.download) {
    citationDownload.href = citation.download;
  }
}

function initCitationDialog() {
  citationOpen?.addEventListener("click", () => {
    if (typeof citationDialog?.showModal === "function") {
      citationDialog.showModal();
      citationClose?.focus();
    }
  });
  citationClose?.addEventListener("click", () => citationDialog?.close());
  citationCopy?.addEventListener("click", async () => {
    if (!formattedCitation) return;
    try {
      await navigator.clipboard.writeText(formattedCitation);
      citationCopy.textContent = "Copied";
      clearTimeout(citationCopyResetTimer);
      citationCopyResetTimer = window.setTimeout(() => {
        citationCopy.textContent = "Copy citation";
      }, 2000);
    } catch {
      // Clipboard API can be unavailable in restricted contexts.
    }
  });
  citationDialog?.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const protectedTarget = target?.closest(".citation-dialog-panel");
    if (!protectedTarget) citationDialog.close();
  });
}

function setActiveNavigation(id) {
  navLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === `#${id}`;
    link.classList.toggle("is-active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function initActiveNavigation() {
  if (!navLinks.length) return;
  const sections = [...navLinks]
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!sections.length) return;

  let frameId = 0;

  function updateActiveSection() {
    frameId = 0;
    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 24;
    if (atBottom) {
      setActiveNavigation(sections.at(-1).id);
      return;
    }

    const triggerLine = window.innerHeight * 0.4;
    let activeId = sections[0].id;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= triggerLine) {
        activeId = section.id;
      }
    }
    setActiveNavigation(activeId);
  }

  function scheduleUpdate() {
    if (!frameId) {
      frameId = window.requestAnimationFrame(updateActiveSection);
    }
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  updateActiveSection();
}

async function hydrateGeneratedContent() {
  try {
    const releases = await loadJson("./assets/generated/releases.json");
    renderReleases(releases);
  } catch {
    renderState(
      releaseTrack,
      "error-state",
      "Release notes could not be loaded.",
    );
  }

  try {
    const screenshots = await loadJson("./assets/generated/screenshots.json");
    renderScreenshots(screenshots);
  } catch {
    renderState(
      screenshotsTrack,
      "error-state",
      "Screenshots could not be loaded.",
    );
  }

  try {
    const citation = await loadJson("./assets/generated/citation.json");
    renderCitation(citation);
  } catch {
    formattedCitation = "";
    if (citationCopy) citationCopy.disabled = true;
    if (citationText)
      citationText.textContent = "Citation details could not be loaded.";
  }
}

initThemeToggle();
initActiveNavigation();
initDialog();
initCitationDialog();
hydrateGeneratedContent();
