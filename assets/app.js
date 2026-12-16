/**
 * Checks whether a product card satisfies the active pet and category filters.
 * @param {{ pet: string, category: string }} product
 * @param {{ selectedPet: string, selectedCategory: string }} state
 * @returns {boolean}
 */
export function matchesProductFilter(product, state) {
  const petMatches =
    state.selectedPet === "todos" ||
    product.pet === state.selectedPet ||
    product.pet === "ambos";
  const categoryMatches =
    state.selectedCategory === "todas" || product.category === state.selectedCategory;
  return petMatches && categoryMatches;
}

function initCatalogFilters() {
  const grid = document.querySelector("[data-product-grid]");
  if (!grid) return;

  const cards = [...grid.querySelectorAll(".product-card")];
  const emptyState = document.querySelector("[data-empty-filter]");
  const petButtons = [...document.querySelectorAll("[data-filter-pet]")];
  const categoryButtons = [...document.querySelectorAll("[data-filter-category]")];
  const resetButton = document.querySelector("[data-reset-filters]");

  const state = { selectedPet: "todos", selectedCategory: "todas" };

  function syncButtonGroup(buttons, activeAttr, activeValue) {
    for (const btn of buttons) {
      const isMatch = btn.getAttribute(activeAttr) === activeValue;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-pressed", String(isMatch));
    }
  }

  function applyFilters() {
    let visibleCount = 0;
    for (const card of cards) {
      const visible = matchesProductFilter(
        {
          pet: card.getAttribute("data-pet") ?? "",
          category: card.getAttribute("data-category") ?? "",
        },
        state
      );
      card.hidden = !visible;
      if (visible) visibleCount += 1;
    }

    if (emptyState) {
      emptyState.hidden = visibleCount > 0;
    }

    syncButtonGroup(petButtons, "data-filter-pet", state.selectedPet);
    syncButtonGroup(categoryButtons, "data-filter-category", state.selectedCategory);
  }

  for (const btn of petButtons) {
    btn.addEventListener("click", () => {
      state.selectedPet = btn.getAttribute("data-filter-pet") ?? "todos";
      applyFilters();
    });
  }

  for (const btn of categoryButtons) {
    btn.addEventListener("click", () => {
      state.selectedCategory = btn.getAttribute("data-filter-category") ?? "todas";
      applyFilters();
    });
  }

  if (resetButton) {
    resetButton.addEventListener("click", () => {
      state.selectedPet = "todos";
      state.selectedCategory = "todas";
      applyFilters();
    });
  }
}

function initAffiliateClickTracking() {
  const links = document.querySelectorAll("[data-affiliate-cta]");
  for (const link of links) {
    link.addEventListener("click", () => {
      const slug = link.getAttribute("data-product-slug") ?? "";
      if (typeof window.gtag === "function") {
        window.gtag("event", "affiliate_click", { product_slug: slug });
      }
      if (typeof window.pintrk === "function") {
        window.pintrk("track", "lead", { lead_type: slug });
      }
    });
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initCatalogFilters();
      initAffiliateClickTracking();
    });
  } else {
    initCatalogFilters();
    initAffiliateClickTracking();
  }
}
