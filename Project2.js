const THEMES = [
    {
        id: 'surrealism',
        name: "Surrealism",
        desc: "Dreamscapes that dissolve reality — where the unconscious speaks louder than reason.",
        query: "surrealism surrealist",
    },
    {
        id: 'impressionism',
        name: "Impressionism",
        desc: "Fleeting light and sensation captured with loose, luminous brushwork.",
        query: "impressionism impressionist"
    },
    {
        id: "popart",
        name: "Pop Art",
        desc: "Bold, graphic imagery drawn from consumer culture and mass media.",
        query: "pop art"
    },
    {
        id: "artdeco",
        name: "Art Deco",
        desc: "Geometric elegance, luxury, and modernity fused in decorative form.",
        query: "art deco"
    },
    {
        id: "abstractexpressionism",
        name: "Abstract Expressionism",
        desc: "Raw emotion translated into gesture, colour, and texture on monumental canvases.",
        query: "abstract expressionism"
    }
];

const API_BASE = "https://api.artic.edu/api/v1";
const IMG_BASE = "https://www.artic.edu/iiif/2";
const PER_PAGE = 15;

const themeList    = document.getElementById("theme-list");
const gallery      = document.getElementById("gallery");
const statusDiv    = document.getElementById("status");
const exhibitTitle = document.getElementById("exhibit-title");
const exhibitCount = document.getElementById("exhibit-count");
const overlay      = document.getElementById("modal-overlay");
const modalClose   = document.getElementById("modal-close");
const modalPrev    = document.getElementById("modal-prev");
const modalNext    = document.getElementById("modal-next");

let currentArtworks = [];
let currentIndex    = 0;

THEMES.forEach(function(theme) {
    const li = document.createElement("li");
    li.className = "theme-item";
    li.dataset.id = theme.id;
    li.innerHTML = `
        <p class="theme-name">${escHtml(theme.name)}</p>
        <p class="theme-desc">${escHtml(theme.desc)}</p>
    `;
    li.addEventListener("click", function() {
        loadTheme(theme);
    });

    themeList.appendChild(li);
});

async function loadTheme(theme) {
    document.querySelectorAll(".theme-item").forEach(function(el) {
        el.classList.remove("active");
    });
    document.querySelector(`.theme-item[data-id="${theme.id}"]`).classList.add("active");
    
    exhibitTitle.textContent = theme.name;
    exhibitCount.textContent = "";

    gallery.style.display   = "none";
    statusDiv.style.display = "flex";
    statusDiv.innerHTML = `
    <div class="spinner"></div>
    <p class="status-message">Curating the exhibit…</p>
    `;

    try {
        const fields = [
          "id",
          "title",
          "artist_display",
          "date_display",
          "medium_display",
          "dimensions",
          "credit_line",
          "department_title",
          "place_of_origin",
          "image_id",
          "short_description",
          "reference_number"
        ].join(",");

        const url =
          `${API_BASE}/artworks/search` +
          `?q=${encodeURIComponent(theme.query)}` +
          `&limit=${PER_PAGE}` +
          `&page=1` +
          `&fields=${fields}` +
          `&query[term][is_public_domain]=true`;

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("API request failed: " + response.status);
        }

        const json = await response.json();

        const artworks = (json.data || []).filter(function(art) {
          return art.image_id;
        });

        if (!artworks.length) {
          statusDiv.innerHTML = `<p class="status-message">No artworks found.</p>`;
          return;
        }

        renderGallery(artworks);
        exhibitCount.textContent =
          `— ${artworks.length} work${artworks.length !== 1 ? "s" : ""}`;

    } 
    
    catch (err) {
    statusDiv.innerHTML =
        `<p class="status-message">Unable to load artworks. Please check your connection.</p>`;
    console.error("AIC API error:", err);
    }
}

function renderGallery(artworks) {
    currentArtworks = artworks;
    currentIndex = 0;

    gallery.innerHTML = "";
        artworks.forEach(function(art) {
            const thumbUrl = `${IMG_BASE}/${art.image_id}/full/400,/0/default.jpg`;

            const artistName = art.artist_display
                ? art.artist_display.split("\n")[0]
                : "Unknown Artist";

            const card = document.createElement("div");
            card.className = "art-card";

            card.innerHTML = `
                <div class="card-img-wrap">
                    <img
                    src="${thumbUrl}"
                    alt="${escHtml(art.title)}"
                    loading="lazy"
                />
                </div>
                <div class="card-info">
                    <p class="card-title" title="${escHtml(art.title)}">
                        ${escHtml(art.title)}
                    </p>
                    <p class="card-artist">${escHtml(artistName)}</p>
                    ${art.date_display
                    ? `<p class="card-year">${escHtml(art.date_display)}</p>`
                    : ""
                    }
                </div>
            `;

            card.addEventListener("click", function() {
                openModal(art);
            });

            gallery.appendChild(card);
      });

        statusDiv.style.display = "none";
        gallery.style.display   = "grid";
}

function openModal(art) {
    currentIndex = currentArtworks.indexOf(art);
    updateArrows();

    const largeUrl = `${IMG_BASE}/${art.image_id}/full/843,/0/default.jpg`;

    const modalImg = document.getElementById("modal-img");
    modalImg.src = largeUrl;
    modalImg.alt = art.title || "Artwork";

    const artistName = art.artist_display
        ? art.artist_display.split("\n")[0]
        : "Unknown Artist";

    setText("modal-title",  art.title  || "Untitled");
    setText("modal-artist", artistName);
    setText("modal-date",   art.date_display || "");

    setDetail("row-medium", "modal-medium", art.medium_display);
    setDetail("row-dims",   "modal-dims",   art.dimensions);
    setDetail("row-dept",   "modal-dept",   art.department_title);
    setDetail("row-credit", "modal-credit", art.credit_line);
    setDetail("row-place",  "modal-place",  art.place_of_origin);
    setDetail("row-ref",    "modal-ref",    art.reference_number);

    const descRow = document.getElementById("row-desc");
    const descEl  = document.getElementById("modal-description");
    if (art.short_description) {
    descEl.innerHTML      = art.short_description;
    descRow.style.display = "block";
    } else {
    descRow.style.display = "none";
    }

    document.getElementById("modal-aic-link").href =
    `https://www.artic.edu/artworks/${art.id}`;

    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    overlay.classList.remove("open");
    document.body.style.overflow = "";
}

modalClose.addEventListener("click", closeModal);

overlay.addEventListener("click", function(e) {
    if (e.target === overlay) {
    closeModal();
    }
});

document.addEventListener("keydown", function(e) {
    if (e.key === "Escape")       { closeModal(); }
    if (e.key === "ArrowLeft")    { navigateModal(-1); }
    if (e.key === "ArrowRight")   { navigateModal(1); }
});

modalPrev.addEventListener("click", function() { navigateModal(-1); });
modalNext.addEventListener("click", function() { navigateModal(1); });

function navigateModal(direction) {
    const newIndex = currentIndex + direction;
    if (newIndex < 0 || newIndex >= currentArtworks.length) return;
    currentIndex = newIndex;
    openModal(currentArtworks[currentIndex]);
    updateArrows();
}

function updateArrows() {
    modalPrev.disabled = (currentIndex === 0);
    modalNext.disabled = (currentIndex === currentArtworks.length - 1);
}

function setText(id, val) {
    document.getElementById(id).textContent = val || "";
}

function setDetail(rowId, valId, val) {
    const row = document.getElementById(rowId);
    const el  = document.getElementById(valId);
    if (val) {
    el.textContent    = val;
    row.style.display = "block";
    } else {
    row.style.display = "none";
    }
}

function escHtml(str) {
    if (!str) return "";
    return str
        .replace(/&/g,  "&amp;")
        .replace(/</g,  "&lt;")
        .replace(/>/g,  "&gt;")
        .replace(/"/g,  "&quot;");
}
