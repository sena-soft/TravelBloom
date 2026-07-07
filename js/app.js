(function () {
  "use strict";

  /* ── Mobile nav toggle ── */
  const navToggle = document.querySelector(".navbar__toggle");
  const navLinks = document.querySelector(".navbar__links");

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const expanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!expanded));
      navLinks.classList.toggle("navbar__links--open");
    });
  }

  /* ── Contact form ── */
  const contactForm = document.getElementById("contact-form");
  const contactSuccess = document.getElementById("contact-success");

  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      contactForm.reset();
      contactSuccess.hidden = false;
      setTimeout(() => { contactSuccess.hidden = true; }, 5000);
    });
  }

  /* ── Homepage-only features ── */
  if (typeof DESTINATIONS === "undefined") return;

  const searchForm = document.getElementById("search-form");
  const searchInput = document.getElementById("search-input");
  const suggestionsList = document.getElementById("search-suggestions");
  const resultsSection = document.getElementById("results-section");
  const resultsGrid = document.getElementById("results-grid");
  const resultsCount = document.getElementById("results-count");
  const resultsEmpty = document.getElementById("results-empty");
  const resultsHeading = document.getElementById("results-heading");
  const featuredGrid = document.getElementById("featured-grid");
  const bookNowBtn = document.getElementById("book-now-btn");
  const bookingModal = document.getElementById("booking-modal");
  const modalClose = document.getElementById("modal-close");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const bookingForm = document.getElementById("booking-form");
  const bookingDestination = document.getElementById("booking-destination");
  const modalMessage = document.getElementById("modal-message");

  let activeSuggestionIndex = -1;

  function normalize(str) {
    return str.toLowerCase().trim();
  }

  function searchDestinations(query) {
    const q = normalize(query);
    if (!q) return [];

    return DESTINATIONS.filter((dest) => {
      const haystack = [
        dest.name,
        dest.country,
        dest.description,
        ...dest.tags
      ].join(" ").toLowerCase();

      return haystack.includes(q) || dest.tags.some((tag) => tag.includes(q));
    }).sort((a, b) => b.rating - a.rating);
  }

  function getSuggestions(query) {
    const q = normalize(query);
    if (!q) return [];

    const matches = DESTINATIONS.filter((dest) => {
      const text = [dest.name, dest.country, ...dest.tags].join(" ").toLowerCase();
      return text.includes(q);
    });

    const tagMatches = [];
    const seenTags = new Set();
    DESTINATIONS.forEach((dest) => {
      dest.tags.forEach((tag) => {
        if (tag.includes(q) && !seenTags.has(tag)) {
          seenTags.add(tag);
          tagMatches.push({ type: "tag", value: tag });
        }
      });
    });

    const destSuggestions = matches.slice(0, 5).map((d) => ({
      type: "destination",
      value: d.name,
      destination: d
    }));

    return [...destSuggestions, ...tagMatches.slice(0, 3)];
  }

  function createDestinationCard(dest) {
    const card = document.createElement("article");
    card.className = "result-card";
    card.setAttribute("role", "listitem");
    card.innerHTML = `
      <div class="result-card__image">
        <img src="${dest.image}" alt="${dest.name}" loading="lazy">
        <span class="result-card__price">${dest.price}</span>
      </div>
      <div class="result-card__body">
        <div class="result-card__meta">
          <span class="result-card__country">${dest.country}</span>
          <span class="result-card__rating">★ ${dest.rating}</span>
        </div>
        <h3 class="result-card__title">${dest.name}</h3>
        <p class="result-card__desc">${dest.description}</p>
        <div class="result-card__tags">
          ${dest.tags.slice(0, 3).map((t) => `<span class="result-card__tag">${t}</span>`).join("")}
        </div>
        <button class="btn btn--secondary result-card__book" data-destination="${dest.name}">Book Now</button>
      </div>
    `;

    card.querySelector(".result-card__book").addEventListener("click", () => {
      openBookingModal(dest.name);
    });

    return card;
  }

  function renderResults(results, query) {
    resultsGrid.innerHTML = "";
    resultsSection.hidden = false;
    resultsEmpty.hidden = true;

    if (query) {
      resultsHeading.textContent = `Results for "${query}"`;
    } else {
      resultsHeading.textContent = "Recommendations";
    }

    if (results.length === 0) {
      resultsCount.textContent = "";
      resultsEmpty.hidden = false;
      return;
    }

    resultsCount.textContent = `${results.length} destination${results.length !== 1 ? "s" : ""} found`;
    results.forEach((dest) => resultsGrid.appendChild(createDestinationCard(dest)));

    resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderSuggestions(suggestions) {
    suggestionsList.innerHTML = "";
    activeSuggestionIndex = -1;

    if (suggestions.length === 0) {
      suggestionsList.hidden = true;
      return;
    }

    suggestions.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "search-suggestions__item";
      li.setAttribute("role", "option");
      li.dataset.index = index;

      if (item.type === "destination") {
        li.innerHTML = `
          <span class="search-suggestions__type">Destination</span>
          <span>${item.value}</span>
        `;
      } else {
        li.innerHTML = `
          <span class="search-suggestions__type">Keyword</span>
          <span>${item.value}</span>
        `;
      }

      li.addEventListener("click", () => selectSuggestion(item));
      suggestionsList.appendChild(li);
    });

    suggestionsList.hidden = false;
  }

  function selectSuggestion(item) {
    const value = item.type === "destination" ? item.value : item.value;
    searchInput.value = value;
    suggestionsList.hidden = true;
    performSearch(value);
  }

  function performSearch(query) {
    const results = searchDestinations(query);
    renderResults(results, query);
  }

  function renderFeatured() {
    if (!featuredGrid) return;
    const featured = DESTINATIONS.filter((d) => d.featured);
    featured.forEach((dest) => {
      featuredGrid.appendChild(createDestinationCard(dest));
    });
  }

  function openBookingModal(destination) {
    bookingModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (destination) {
      bookingDestination.value = destination;
      modalMessage.textContent = `Ready to explore ${destination}? Our travel experts will help you plan the perfect trip.`;
    }
    bookingDestination.focus();
  }

  function closeBookingModal() {
    bookingModal.hidden = true;
    document.body.style.overflow = "";
  }

  /* Search input events */
  searchInput.addEventListener("input", () => {
    const suggestions = getSuggestions(searchInput.value);
    renderSuggestions(suggestions);
  });

  searchInput.addEventListener("keydown", (e) => {
    const items = suggestionsList.querySelectorAll(".search-suggestions__item");

    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeSuggestionIndex = Math.min(activeSuggestionIndex + 1, items.length - 1);
      updateActiveSuggestion(items);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeSuggestionIndex = Math.max(activeSuggestionIndex - 1, 0);
      updateActiveSuggestion(items);
    } else if (e.key === "Enter" && activeSuggestionIndex >= 0) {
      e.preventDefault();
      const suggestions = getSuggestions(searchInput.value);
      selectSuggestion(suggestions[activeSuggestionIndex]);
    } else if (e.key === "Escape") {
      suggestionsList.hidden = true;
    }
  });

  function updateActiveSuggestion(items) {
    items.forEach((item, i) => {
      item.classList.toggle("search-suggestions__item--active", i === activeSuggestionIndex);
    });
    if (items[activeSuggestionIndex]) {
      searchInput.value = items[activeSuggestionIndex].querySelector("span:last-child").textContent;
    }
  }

  document.addEventListener("click", (e) => {
    if (!searchForm.contains(e.target)) {
      suggestionsList.hidden = true;
    }
  });

  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    suggestionsList.hidden = true;
    performSearch(searchInput.value);
  });

  document.querySelectorAll(".search-tag").forEach((btn) => {
    btn.addEventListener("click", () => {
      const query = btn.dataset.query;
      searchInput.value = query;
      performSearch(query);
    });
  });

  /* Booking modal */
  bookNowBtn.addEventListener("click", () => openBookingModal(""));
  modalClose.addEventListener("click", closeBookingModal);
  modalBackdrop.addEventListener("click", closeBookingModal);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !bookingModal.hidden) {
      closeBookingModal();
    }
  });

  bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const dest = bookingDestination.value;
    modalMessage.textContent = `Booking request received for ${dest}! We'll contact you shortly to confirm your adventure.`;
    bookingForm.reset();
    setTimeout(closeBookingModal, 2500);
  });

  renderFeatured();
})();
