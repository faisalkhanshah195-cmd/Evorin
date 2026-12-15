
"use strict";

// ========================================
// 1. HELPER FUNCTION
// ========================================

function wait(milliseconds) {
    return new Promise(function (resolve) {
        setTimeout(resolve, milliseconds);
    });
}


// ========================================
// 2. GLOBAL VARIABLES
// ========================================

let heroSliderStarted = false;
let introAnimationRunning = false;

let selectedProductStock = 0;
let selectedProductSlug = "";

let heroSliderInterval = null;


// ========================================
// 3. SAFE SESSION STORAGE
// ========================================

function getIntroStatus() {
    try {
        return sessionStorage.getItem("evorinIntroPlayed") === "true";
    } catch (error) {
        return false;
    }
}

function saveIntroStatus() {
    try {
        sessionStorage.setItem("evorinIntroPlayed", "true");
    } catch (error) {
        console.warn("Could not save intro status.");
    }
}


// ========================================
// 4. LOADING AND BRAND ANIMATION
// ========================================

function showHomepageImmediately() {
    const loadingScreen = document.querySelector(".loading-screen");
    const homePage = document.querySelector(".home-page");

    document.documentElement.classList.add("skip-loading");

    if (loadingScreen) {
        loadingScreen.remove();
    }

    if (homePage) {
        homePage.classList.add(
            "visible",
            "show-navbar",
            "show-content"
        );
    }

    if (document.body) {
        document.body.classList.add("home-loaded");
    }

    if (!heroSliderStarted) {
        heroSliderStarted = true;
        startHeroSlider();
    }
}


// ========================================
// 5. INITIAL PAGE LOAD
// ========================================

window.addEventListener("load", async function () {
    const loadingScreen = document.querySelector(".loading-screen");
    const homePage = document.querySelector(".home-page");

    if (!loadingScreen || !homePage) return;

    const skipIntro = getIntroStatus();

    console.log("EVORIN INTRO STATUS:", skipIntro);

    if (skipIntro) {
        showHomepageImmediately();
        return;
    }

    if (introAnimationRunning) return;

    introAnimationRunning = true;

    await wait(2000);

    loadingScreen.classList.add("zooming");

    await wait(2000);

    loadingScreen.classList.add("finished");

    homePage.classList.add("visible");

    await wait(1000);

    homePage.classList.add("show-brand");

    await wait(900);

    homePage.classList.add("transform-brand");

    await wait(1000);

    homePage.classList.add("move-feather");

    await wait(400);

    homePage.classList.add("show-navbar");

    await wait(400);

    homePage.classList.add("show-content");

    document.body.classList.add("home-loaded");

    saveIntroStatus();

    introAnimationRunning = false;

    if (!heroSliderStarted) {
        heroSliderStarted = true;
        startHeroSlider();
    }
});


// ========================================
// 6. HANDLE BROWSER BACK/FORWARD
// ========================================

window.addEventListener("pageshow", function () {
    if (getIntroStatus()) {
        const homePage = document.querySelector(".home-page");

        if (homePage && !homePage.classList.contains("visible")) {
            showHomepageImmediately();
        }
    }

    loadNavbarCartCount();
});


// ========================================
// 7. HERO IMAGE SLIDER
// ========================================

function startHeroSlider() {
    const slides = document.querySelectorAll(".hero-slide");
    const indicators = document.querySelectorAll(".indicator");

    if (slides.length === 0) return;

    let currentSlide = 0;

    function showSlide(index) {
        if (index < 0 || index >= slides.length) return;

        slides.forEach(function (slide) {
            slide.classList.remove("active");
        });

        indicators.forEach(function (indicator) {
            indicator.classList.remove("active");
        });

        slides[index].classList.add("active");

        if (indicators[index]) {
            indicators[index].classList.add("active");
        }

        currentSlide = index;
    }

    function startAutoSlider() {
        clearInterval(heroSliderInterval);

        heroSliderInterval = setInterval(function () {
            const nextSlide = (currentSlide + 1) % slides.length;

            showSlide(nextSlide);

        }, 4000);
    }

    indicators.forEach(function (indicator, index) {
        indicator.addEventListener("click", function () {
            showSlide(index);
            startAutoSlider();
        });
    });

    showSlide(0);
    startAutoSlider();

    // Respect reduced motion preference.

    if (window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) {

        clearInterval(heroSliderInterval);
    }
}


// ========================================
// 8. PRODUCT MODAL ELEMENTS
// ========================================

const productCards = document.querySelectorAll(".product-card");

const productModal = document.getElementById("productModal");

const modalImage = document.getElementById("modalImage");
const modalName = document.getElementById("modalName");
const modalDescription = document.getElementById("modalDescription");
const modalNotes = document.getElementById("modalNotes");
const modalPrice = document.getElementById("modalPrice");

const modalClose = document.getElementById("modalClose");
const orderNowBtn = document.getElementById("orderNowBtn");
const addToCartBtn = document.getElementById("addToCartBtn");


// ========================================
// 9. OPEN PRODUCT MODAL
// ========================================

productCards.forEach(function (card) {

    card.addEventListener("click", function () {

        if (!productModal) return;

        const name = card.dataset.name || "";
        const price = Number(card.dataset.price) || 0;
        const image = card.dataset.image || "";
        const description = card.dataset.description || "";
        const notes = card.dataset.notes || "";

        selectedProductStock = Number(card.dataset.stock || 0);
        selectedProductSlug = card.dataset.slug || "";

        if (modalName) {
            modalName.textContent = name;
        }

        if (modalPrice) {
            modalPrice.textContent =
                "Rs. " + price.toLocaleString("en-PK");
        }

        if (modalDescription) {
            modalDescription.textContent = description;
        }

        if (modalNotes) {
            modalNotes.textContent = notes;
        }

        if (modalImage && image) {
            modalImage.src = image;
            modalImage.alt = name + " EVORIN perfume bottle";
        }

        if (orderNowBtn) {
            orderNowBtn.disabled = selectedProductStock <= 0;

            orderNowBtn.innerHTML = selectedProductStock <= 0
                ? "OUT OF STOCK"
                : 'ORDER NOW <i class="fa-solid fa-arrow-right"></i>';
        }

        if (addToCartBtn) {
            addToCartBtn.disabled = selectedProductStock <= 0;

            addToCartBtn.textContent = selectedProductStock <= 0
                ? "OUT OF STOCK"
                : "ADD TO CART";
        }

        productModal.classList.add("active");

        document.body.classList.add("modal-open");

    });

});


// ========================================
// 10. CLOSE PRODUCT MODAL
// ========================================

function closeProductModal() {
    if (!productModal) return;

    productModal.classList.remove("active");

    document.body.classList.remove("modal-open");
}

if (modalClose) {
    modalClose.addEventListener("click", closeProductModal);
}

if (productModal) {

    productModal.addEventListener("click", function (event) {

        if (event.target === productModal) {
            closeProductModal();
        }

    });

}


// ========================================
// 11. ORDER NOW BUTTON
// ========================================

if (orderNowBtn) {

    orderNowBtn.addEventListener("click", function () {

        if (selectedProductStock <= 0) return;

        if (!selectedProductSlug) return;

        window.location.href =
            "/order.html?product=" +
            encodeURIComponent(selectedProductSlug);

    });

}


// ========================================
// 12. CSRF TOKEN HELPER
// ========================================

async function getCsrfToken() {

    const response = await fetch("/api/csrf-token", {
        credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok || !data.csrfToken) {
        throw new Error(
            "Could not get security token. Please try again."
        );
    }

    return data.csrfToken;
}


// ========================================
// 13. ADD PRODUCT TO CART
// ========================================

if (addToCartBtn) {

    addToCartBtn.addEventListener("click", async function () {

        if (!selectedProductSlug || selectedProductStock <= 0) {
            return;
        }

        try {

            addToCartBtn.disabled = true;

            addToCartBtn.textContent = "ADDING...";

            const csrfToken = await getCsrfToken();

            const response = await fetch("/api/cart", {

                method: "POST",

                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },

                body: JSON.stringify({
                    productId: selectedProductSlug,
                    quantity: 1
                })

            });

            const data = await response.json();

            if (response.status === 401) {

                window.location.href =
                    "/login.html?returnTo=" +
                    encodeURIComponent("/cart.html");

                return;
            }

            if (!response.ok || !data.success) {

                throw new Error(
                    data.message || "Could not add product."
                );

            }

            addToCartBtn.textContent = "ADDED TO CART";

            await loadNavbarCartCount();

            setTimeout(function () {

                if (addToCartBtn) {

                    addToCartBtn.textContent = "ADD TO CART";

                    addToCartBtn.disabled = false;

                }

            }, 1200);

        } catch (error) {

            console.error("Add to cart error:", error);

            alert(error.message || "Something went wrong.");

            addToCartBtn.textContent = "ADD TO CART";

            addToCartBtn.disabled = false;

        }

    });

}


// ========================================
// 14. NAVBAR CART COUNT
// ========================================

async function loadNavbarCartCount() {

    const cartCount = document.getElementById("cartCount");

    if (!cartCount) return;

    try {

        const response = await fetch("/api/cart", {

            method: "GET",

            credentials: "same-origin"

        });

        if (response.status === 401) {

            cartCount.textContent = "0";

            cartCount.hidden = true;

            return;
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Could not load cart count.");
        }

        let totalQuantity = 0;

        if (data.cart && Array.isArray(data.cart.items)) {

            data.cart.items.forEach(function (item) {

                totalQuantity += Number(item.quantity) || 0;

            });

        }

        cartCount.textContent = String(totalQuantity);

        cartCount.hidden = totalQuantity === 0;

    } catch (error) {

        console.error("Cart count error:", error);

    }

}


// ========================================
// 15. RESPONSIVE HAMBURGER MENU
// ========================================

const hamburger = document.getElementById("hamburger");

const navLinks = document.getElementById("navLinks");

if (hamburger && navLinks) {

    const hamburgerIcon = hamburger.querySelector("i");

    hamburger.addEventListener("click", function () {

        navLinks.classList.toggle("active");

        const isOpen = navLinks.classList.contains("active");

        hamburger.setAttribute("aria-expanded", String(isOpen));

        if (hamburgerIcon) {

            hamburgerIcon.classList.toggle("fa-bars", !isOpen);

            hamburgerIcon.classList.toggle("fa-xmark", isOpen);

        }

    });

    navLinks.querySelectorAll("a").forEach(function (link) {

        link.addEventListener("click", function () {

            navLinks.classList.remove("active");

            hamburger.setAttribute("aria-expanded", "false");

            if (hamburgerIcon) {

                hamburgerIcon.classList.add("fa-bars");

                hamburgerIcon.classList.remove("fa-xmark");

            }

        });

    });

}


// ========================================
// 16. SEARCH FUNCTIONALITY
// ========================================

const searchBtn = document.getElementById("searchBtn");

const searchOverlay = document.getElementById("searchOverlay");

const closeSearch = document.getElementById("closeSearch");

const searchInput = document.getElementById("searchInput");

const searchResults = document.getElementById("searchResults");


if (searchBtn && searchOverlay) {

    searchBtn.addEventListener("click", function () {

        searchOverlay.classList.add("active");

        if (searchInput) {
            searchInput.focus();
        }

    });

}


if (closeSearch && searchOverlay) {

    closeSearch.addEventListener("click", function () {

        searchOverlay.classList.remove("active");

        if (searchInput) {
            searchInput.value = "";
        }

        if (searchResults) {
            searchResults.innerHTML = "";
        }

    });

}


if (searchInput && searchResults) {

    searchInput.addEventListener("input", function () {

        const searchValue = searchInput.value.toLowerCase().trim();

        searchResults.innerHTML = "";

        if (searchValue === "") return;

        let found = 0;

        productCards.forEach(function (product) {

            const name = product.dataset.name || "";

            const slug = product.dataset.slug || "";

            const notes = product.dataset.notes || "";

            const searchableText =
                (name + " " + slug + " " + notes).toLowerCase();

            if (searchableText.includes(searchValue)) {

                const result = document.createElement("div");

                result.classList.add("search-result");

                result.textContent = name;

                result.setAttribute("role", "button");

                result.setAttribute("tabindex", "0");

                result.addEventListener("click", function () {

                    searchOverlay.classList.remove("active");

                    product.click();

                });

                result.addEventListener("keydown", function (event) {

                    if (event.key === "Enter" || event.key === " ") {

                        event.preventDefault();

                        result.click();

                    }

                });

                searchResults.appendChild(result);

                found++;

            }

        });

        if (found === 0) {

            const message = document.createElement("p");

            message.classList.add("no-results");

            message.textContent = "No fragrances found.";

            searchResults.appendChild(message);

        }

    });

}


// ========================================
// 17. ESCAPE KEY
// ========================================

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeProductModal();

        if (searchOverlay) {
            searchOverlay.classList.remove("active");
        }

    }

});


// ========================================
// 18. ADMIN ACCESS
// ========================================

async function checkAdminAccess() {

    const adminLink = document.getElementById("adminNavLink");

    if (!adminLink) return;

    try {

        const response = await fetch("/api/auth/me", {

            credentials: "same-origin"

        });

        if (!response.ok) return;

        const data = await response.json();

        if (data.success && data.user && data.user.role === "admin") {

            adminLink.hidden = false;

        }

    } catch (error) {

        console.error("Admin check failed:", error);

    }

}

checkAdminAccess();


// ========================================
// 19. LIVE PRODUCT STOCK
// ========================================

async function loadProductStock() {

    try {

        const response = await fetch("/api/products", {

            credentials: "same-origin"

        });

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error("Could not load product stock.");

        }

        if (!Array.isArray(data.products)) return;

        data.products.forEach(function (product) {

            const card = document.querySelector(
                '.product-card[data-slug="' +
                CSS.escape(product.slug) +
                '"]'
            );

            if (!card) return;

            const stock = Math.max(0, Number(product.stock) || 0);

            card.dataset.stock = String(stock);

            const inner = card.querySelector(".product-card-inner");

            if (!inner) return;

            let stockLabel = inner.querySelector(".stock-badge");

            if (!stockLabel) {

                stockLabel = document.createElement("span");

                stockLabel.classList.add("stock-badge");

                inner.appendChild(stockLabel);

            }

            if (stock <= 0) {

                stockLabel.textContent = "OUT OF STOCK";

                stockLabel.classList.add("out-of-stock");

            } else {

                stockLabel.textContent = "IN STOCK";

                stockLabel.classList.remove("out-of-stock");

            }

        });

    } catch (error) {

        console.error("Product stock loading failed:", error);

    }

}


// ========================================
// 20. START CART AND STOCK
// ========================================

loadProductStock();

loadNavbarCartCount();
