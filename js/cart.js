
"use strict";

document.addEventListener("DOMContentLoaded", function () {

    const cartItemsContainer = document.getElementById("cartItems");
    const clearCartBtn = document.getElementById("clearCartBtn");
    const checkoutBtn = document.getElementById("checkoutBtn");
    const cartMessage = document.getElementById("cartMessage");

    const cartItemCount = document.getElementById("cartItemCount");
    const cartSubtotal = document.getElementById("cartSubtotal");
    const cartTotal = document.getElementById("cartTotal");

    const navbarCartCount = document.getElementById("cartCount");

    let currentCart = { items: [] };
    let busy = false;


    // ------------------------------------
    // MESSAGE
    // ------------------------------------

    function showMessage(message, isError) {

        if (!cartMessage) return;

        cartMessage.textContent = message;

        cartMessage.classList.toggle("error", Boolean(isError));
        cartMessage.classList.toggle("success", !isError);
    }


    // ------------------------------------
    // CSRF TOKEN
    // ------------------------------------

    async function getCsrfToken() {

        const response = await fetch("/api/csrf-token", {
            credentials: "same-origin"
        });

        const data = await response.json();

        if (!response.ok || !data.csrfToken) {
            throw new Error("Could not get security token.");
        }

        return data.csrfToken;
    }


    // ------------------------------------
    // NAVBAR CART COUNT
    // ------------------------------------

    function updateNavbarCount(items) {

        if (!navbarCartCount) return;

        let count = 0;

        items.forEach(function (item) {
            count += Number(item.quantity) || 0;
        });

        navbarCartCount.textContent = String(count);
        navbarCartCount.hidden = count === 0;
    }


    // ------------------------------------
    // CART SUMMARY
    // ------------------------------------

    function updateSummary(items) {

        let count = 0;
        let subtotal = 0;

        items.forEach(function (item) {

            if (!item.product) return;

            const quantity = Number(item.quantity) || 0;
            const price = Number(item.product.price) || 0;

            count += quantity;
            subtotal += price * quantity;
        });

        if (cartItemCount) {
            cartItemCount.textContent = String(count);
        }

        if (cartSubtotal) {
            cartSubtotal.textContent =
                "Rs. " + subtotal.toLocaleString("en-PK");
        }

        if (cartTotal) {
            cartTotal.textContent =
                "Rs. " + subtotal.toLocaleString("en-PK");
        }

        updateNavbarCount(items);
    }


    // ------------------------------------
    // EMPTY CART
    // ------------------------------------

    function renderEmptyCart() {

        if (cartItemsContainer) {

            cartItemsContainer.innerHTML =
                '<div class="empty-cart">' +
                "<h2>Your cart is empty</h2>" +
                "<p>Add your favourite fragrances to continue.</p>" +
                '<a href="/#menu" class="continue-shopping">' +
                "CONTINUE SHOPPING</a>" +
                "</div>";
        }

        if (clearCartBtn) {
            clearCartBtn.disabled = true;
        }

        if (checkoutBtn) {
            checkoutBtn.disabled = true;
        }

        updateSummary([]);
    }


    // ------------------------------------
    // RENDER CART
    // ------------------------------------

    function renderCart() {

        if (!cartItemsContainer) return;

        const items = currentCart &&
            Array.isArray(currentCart.items)
            ? currentCart.items
            : [];

        if (items.length === 0) {
            renderEmptyCart();
            return;
        }

        cartItemsContainer.innerHTML = "";

        items.forEach(function (item) {

            const product = item.product;

            if (!product) return;

            const quantity = Number(item.quantity) || 1;
            const price = Number(product.price) || 0;
            const stock = Number(product.stock) || 0;

            const itemTotal = quantity * price;

            const card = document.createElement("div");
            card.className = "cart-item";


            // IMAGE

            const image = document.createElement("img");

            image.className = "cart-item-image";
            image.src = product.image || "/images/Logo.png";
            image.alt = product.name || "Product";

            image.onerror = function () {
                this.src = "/images/Logo.png";
            };


            // DETAILS

            const details = document.createElement("div");
            details.className = "cart-item-details";

            const name = document.createElement("h3");
            name.textContent = product.name || "Fragrance";

            const unitPrice = document.createElement("p");

            unitPrice.textContent =
                "Rs. " + price.toLocaleString("en-PK");

            const itemPrice = document.createElement("p");

            itemPrice.className = "cart-item-total";

            itemPrice.textContent =
                "Total: Rs. " + itemTotal.toLocaleString("en-PK");


            // QUANTITY CONTROLS

            const controls = document.createElement("div");
            controls.className = "cart-item-controls";

            const quantityLabel = document.createElement("label");
            quantityLabel.textContent = "Quantity: ";

            const quantityInput = document.createElement("input");

            quantityInput.type = "number";
            quantityInput.min = "1";
            quantityInput.max = String(Math.max(1, Math.min(4, stock)));
            quantityInput.value = String(quantity);
            quantityInput.className = "cart-quantity";
            quantityInput.disabled = busy;

            quantityLabel.appendChild(quantityInput);


            // UPDATE BUTTON

            const updateBtn = document.createElement("button");

            updateBtn.type = "button";
            updateBtn.textContent = "UPDATE";
            updateBtn.disabled = busy || stock < 1;

            updateBtn.addEventListener("click", function () {

                updateQuantity(item._id, quantityInput.value);
            });


            // REMOVE BUTTON

            const removeBtn = document.createElement("button");

            removeBtn.type = "button";
            removeBtn.textContent = "REMOVE";
            removeBtn.disabled = busy;

            removeBtn.addEventListener("click", function () {

                removeItem(item._id);
            });


            controls.appendChild(quantityLabel);
            controls.appendChild(updateBtn);
            controls.appendChild(removeBtn);

            if (stock < 1) {

                const stockMessage = document.createElement("p");

                stockMessage.textContent = "Currently out of stock.";
                stockMessage.className = "error";

                details.appendChild(stockMessage);
            }

            details.appendChild(name);
            details.appendChild(unitPrice);
            details.appendChild(itemPrice);
            details.appendChild(controls);

            card.appendChild(image);
            card.appendChild(details);

            cartItemsContainer.appendChild(card);
        });

        if (clearCartBtn) {
            clearCartBtn.disabled = busy;
        }

        if (checkoutBtn) {
            checkoutBtn.disabled = busy || items.length === 0;
        }

        updateSummary(items);
    }


    // ------------------------------------
    // LOAD CART
    // ------------------------------------

    async function loadCart() {

        try {

            const response = await fetch("/api/cart", {
                credentials: "same-origin"
            });

            const data = await response.json();

            if (!response.ok || !data.success) {

                throw new Error(
                    data.message || "Could not load cart."
                );
            }

            currentCart = data.cart || { items: [] };

            renderCart();

        } catch (error) {

            console.error("Cart loading error:", error);

            showMessage(error.message, true);
        }
    }


    // ------------------------------------
    // UPDATE QUANTITY
    // ------------------------------------

    async function updateQuantity(itemId, value) {

        const quantity = Number(value);

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 4
        ) {

            showMessage(
                "Quantity must be between 1 and 4.",
                true
            );

            return;
        }

        if (busy) return;

        busy = true;
        renderCart();

        try {

            const csrfToken = await getCsrfToken();

            const response = await fetch(
                "/api/cart/" + encodeURIComponent(itemId),
                {
                    method: "PATCH",
                    credentials: "same-origin",

                    headers: {
                        "Content-Type": "application/json",
                        "X-CSRF-Token": csrfToken
                    },

                    body: JSON.stringify({
                        quantity: quantity
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {

                throw new Error(
                    data.message || "Could not update quantity."
                );
            }

            if (data.cart) {
                currentCart = data.cart;
            }

            showMessage("Cart updated successfully.", false);

        } catch (error) {

            showMessage(error.message, true);

        } finally {

            busy = false;
            await loadCart();
        }
    }


    // ------------------------------------
    // REMOVE ITEM
    // ------------------------------------

    async function removeItem(itemId) {

        if (busy) return;

        busy = true;
        renderCart();

        try {

            const csrfToken = await getCsrfToken();

            const response = await fetch(
                "/api/cart/" + encodeURIComponent(itemId),
                {
                    method: "DELETE",
                    credentials: "same-origin",

                    headers: {
                        "X-CSRF-Token": csrfToken
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {

                throw new Error(
                    data.message || "Could not remove product."
                );
            }

            showMessage("Product removed from cart.", false);

        } catch (error) {

            showMessage(error.message, true);

        } finally {

            busy = false;
            await loadCart();
        }
    }


    // ------------------------------------
    // CLEAR CART
    // ------------------------------------

    if (clearCartBtn) {

        clearCartBtn.addEventListener("click", async function () {

            if (busy) return;

            const confirmed = window.confirm(
                "Are you sure you want to clear your cart?"
            );

            if (!confirmed) return;

            busy = true;
            renderCart();

            try {

                const csrfToken = await getCsrfToken();

                const response = await fetch("/api/cart", {
                    method: "DELETE",
                    credentials: "same-origin",

                    headers: {
                        "X-CSRF-Token": csrfToken
                    }
                });

                const data = await response.json();

                if (!response.ok || !data.success) {

                    throw new Error(
                        data.message || "Could not clear cart."
                    );
                }

                currentCart = { items: [] };

                showMessage(
                    "Your cart has been cleared.",
                    false
                );

            } catch (error) {

                showMessage(error.message, true);

            } finally {

                busy = false;
                renderCart();
            }
        });
    }


    // ------------------------------------
    // CHECKOUT
    // ------------------------------------

    if (checkoutBtn) {

        checkoutBtn.addEventListener("click", function () {

            const items = currentCart &&
                Array.isArray(currentCart.items)
                ? currentCart.items
                : [];

            if (items.length === 0 || busy) return;

            window.location.href = "/order.html?cart=1";
        });
    }


    // ------------------------------------
    // START CART
    // ------------------------------------

    loadCart();

});
