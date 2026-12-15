
"use strict";

// ========================================
// 1. GET ELEMENTS
// ========================================

const urlParams = new URLSearchParams(window.location.search);

const productSlug = urlParams.get("product");
const isCartCheckout = urlParams.get("cart") === "1";

const productSelect = document.getElementById("productSelect");

const orderImage = document.getElementById("orderImage");
const orderProductName = document.getElementById("orderProductName");
const orderProductPrice = document.getElementById("orderProductPrice");

const orderQuantity = document.getElementById("orderQuantity");
const orderTotal = document.getElementById("orderTotal");

const orderForm = document.getElementById("orderForm");
const formMessage = document.getElementById("formMessage");

const whatsappOrder = document.getElementById("whatsappOrder");

const submitButton = orderForm
    ? orderForm.querySelector('button[type="submit"]')
    : null;

const cartOrderSummary = document.getElementById("cartOrderSummary");
const cartOrderItems = document.getElementById("cartOrderItems");
const cartOrderTotal = document.getElementById("cartOrderTotal");

let products = [];
let selectedProduct = null;

let cartItems = [];
let cartTotalAmount = 0;

let isSubmitting = false;


// ========================================
// 2. CSRF TOKEN
// ========================================

async function getCsrfToken() {

    const response = await fetch("/api/csrf-token", {
        credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok || !data.csrfToken) {
        throw new Error("Unable to get CSRF token.");
    }

    return data.csrfToken;
}


// ========================================
// 3. FORMAT PRICE
// ========================================

function formatPrice(price) {
    return "Rs. " + Number(price).toLocaleString("en-PK");
}


// ========================================
// 4. SHOW MESSAGE
// ========================================

function showMessage(message, type) {

    if (!formMessage) return;

    formMessage.textContent = message;
    formMessage.classList.add("visible");

    formMessage.classList.remove("success", "error");

    if (type) {
        formMessage.classList.add(type);
    }
}


// ========================================
// 5. LOAD PRODUCTS
// ========================================

async function loadProducts() {

    const response = await fetch("/api/products", {
        credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load products.");
    }

    products = data.products.filter(function (product) {
        return product.slug && product.isActive !== false;
    });

    if (!productSelect) return;

    productSelect.innerHTML =
        '<option value="">Choose a fragrance</option>';

    if (products.length === 0) {
        throw new Error("No fragrances are currently available.");
    }

    products.forEach(function (product) {

        const option = document.createElement("option");

        option.value = product.slug;

        option.textContent =
            product.name + " — " + formatPrice(product.price);

        productSelect.appendChild(option);
    });

    productSelect.disabled = false;

    if (productSlug) {

        const matchingProduct = products.find(function (product) {
            return product.slug === productSlug;
        });

        if (matchingProduct) {
            productSelect.value = matchingProduct.slug;
            updateSelectedProduct();
        } else {
            showMessage("The requested product is unavailable.", "error");
        }
    }
}


// ========================================
// 6. UPDATE SELECTED PRODUCT
// ========================================

function updateSelectedProduct() {

    if (!productSelect) return;

    const selectedSlug = productSelect.value;

    selectedProduct = products.find(function (product) {
        return product.slug === selectedSlug;
    }) || null;

    if (!selectedProduct) {

        if (orderProductName) {
            orderProductName.textContent = "SELECT A FRAGRANCE";
        }

        if (orderProductPrice) {
            orderProductPrice.textContent = "Rs. 0";
        }

        if (orderTotal) {
            orderTotal.textContent = "Rs. 0";
        }

        if (orderImage) {
            orderImage.src = "/images/crest.png";
        }

        if (submitButton) {
            submitButton.disabled = true;
        }

        return;
    }

    if (orderProductName) {
        orderProductName.textContent = selectedProduct.name;
    }

    if (orderProductPrice) {
        orderProductPrice.textContent =
            formatPrice(selectedProduct.price);
    }

    if (orderImage) {
        orderImage.src = selectedProduct.image || "/images/crest.png";
    }

    if (orderQuantity) {
        orderQuantity.max = String(
            Math.min(4, Number(selectedProduct.stock))
        );
    }

    if (submitButton) {
        submitButton.disabled = Number(selectedProduct.stock) < 1;
    }

    updateTotal();
}


// ========================================
// 7. UPDATE TOTAL
// ========================================

function updateTotal() {

    if (!selectedProduct || !orderQuantity || !orderTotal) {
        return;
    }

    const quantity = Number(orderQuantity.value);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 4) {
        orderTotal.textContent = "Invalid quantity";
        return;
    }

    orderTotal.textContent =
        formatPrice(selectedProduct.price * quantity);
}


// ========================================
// 8. PRODUCT AND QUANTITY EVENTS
// ========================================

if (productSelect) {

    productSelect.addEventListener("change", function () {
        updateSelectedProduct();
    });
}

if (orderQuantity) {

    orderQuantity.addEventListener("change", updateTotal);
    orderQuantity.addEventListener("input", updateTotal);
}


// ========================================
// 9. LOAD CUSTOMER INFORMATION
// ========================================

async function loadCustomerInformation() {

    try {

        const response = await fetch("/api/auth/me", {
            credentials: "same-origin"
        });

        if (!response.ok) return;

        const data = await response.json();

        if (!data.success || !data.user) return;

        const customerName = document.getElementById("customerName");
        const customerEmail = document.getElementById("customerEmail");

        if (customerName) {
            customerName.value = data.user.name || "";
        }

        if (customerEmail) {
            customerEmail.value = data.user.email || "";
        }

    } catch (error) {

        console.error(
            "Unable to load customer information:",
            error
        );
    }
}



async function loadCartCheckout() {

    const response = await fetch("/api/cart", {
        credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load your cart.");
    }

    cartItems = data.cart && Array.isArray(data.cart.items)
        ? data.cart.items
        : [];

    if (cartItems.length === 0) {
        throw new Error("Your cart is empty.");
    }

    cartTotalAmount = 0;

    cartItems.forEach(function (item) {

        if (!item.product) {
            throw new Error("A product in your cart is unavailable.");
        }

        const product = item.product;
        const quantity = Number(item.quantity);
        const stock = Number(product.stock);

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 4
        ) {
            throw new Error("Invalid quantity in your cart.");
        }

        if (product.isActive === false) {
            throw new Error(product.name + " is no longer available.");
        }

        if (stock < quantity) {
            throw new Error(
                "Insufficient stock for " + product.name + "."
            );
        }

        cartTotalAmount += Number(product.price) * quantity;
    });

    // Render cart products.
    renderCartCheckout();

    // Disable the hidden single-product dropdown.
    // This is the main fix for the upward scrolling problem.
    if (productSelect) {

        productSelect.required = false;
        productSelect.disabled = true;

        const productGroup = productSelect.closest(".form-group");

        if (productGroup) {
            productGroup.hidden = true;
        }
    }

    // Disable the single-product quantity dropdown.
    if (orderQuantity) {

        orderQuantity.required = false;
        orderQuantity.disabled = true;

        const quantityGroup = orderQuantity.closest(".form-group");

        if (quantityGroup) {
            quantityGroup.hidden = true;
        }
    }

    // Hide single-product information.
    const singleProductImage = document.querySelector(".product-image");
    const singleProductInfo = document.querySelector(".product-information");

    if (singleProductImage) {
        singleProductImage.hidden = true;
    }

    if (singleProductInfo) {
        singleProductInfo.hidden = true;
    }

    // Show cart summary.
    if (!cartOrderSummary) {
        throw new Error("Cart checkout summary is missing from order.html.");
    }

    cartOrderSummary.hidden = false;

    // Show the correct cart total on the right side.
    if (orderTotal) {
        orderTotal.textContent = formatPrice(cartTotalAmount);
    }

    // Show the cart total on the left side.
    if (cartOrderTotal) {
        cartOrderTotal.textContent = formatPrice(cartTotalAmount);
    }

    // Hide WhatsApp ordering for cart checkout.
    if (whatsappOrder) {

        const whatsappSection = whatsappOrder.closest(".order-social");

        if (whatsappSection) {
            whatsappSection.hidden = true;
        } else {
            whatsappOrder.hidden = true;
        }
    }

    // Enable Place Order.
    if (submitButton) {
        submitButton.disabled = false;
    }
}


// ========================================
// 11. RENDER CART CHECKOUT
// ========================================

function renderCartCheckout() {

    if (!cartOrderItems || !cartOrderSummary) return;

    cartOrderItems.innerHTML = "";

    cartItems.forEach(function (item) {

        const product = item.product;
        const quantity = Number(item.quantity);

        const itemTotal = Number(product.price) * quantity;

        const itemElement = document.createElement("div");

        itemElement.className = "cart-checkout-item";

        const image = document.createElement("img");

        image.src = product.image || "/images/Logo.png";
        image.alt = product.name || "Product";

        image.onerror = function () {
            this.src = "/images/Logo.png";
        };

        const details = document.createElement("div");

        details.className = "cart-checkout-details";

        const name = document.createElement("h3");
        name.textContent = product.name;

        const quantityText = document.createElement("p");
        quantityText.textContent = "Quantity: " + quantity;

        const priceText = document.createElement("p");
        priceText.textContent = formatPrice(itemTotal);

        details.appendChild(name);
        details.appendChild(quantityText);
        details.appendChild(priceText);

        itemElement.appendChild(image);
        itemElement.appendChild(details);

        cartOrderItems.appendChild(itemElement);
    });

    if (cartOrderTotal) {
        cartOrderTotal.textContent = formatPrice(cartTotalAmount);
    }
}


// ========================================
// 12. SUBMIT ORDER
// ========================================

if (orderForm) {

    orderForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (isSubmitting) return;

        if (!orderForm.checkValidity()) {
            orderForm.reportValidity();
            return;
        }

        const customerName = document.getElementById("customerName");
        const customerPhone = document.getElementById("customerPhone");
        const customerEmail = document.getElementById("customerEmail");
        const customerCity = document.getElementById("customerCity");
        const customerAddress = document.getElementById("customerAddress");

        if (
            !customerName ||
            !customerPhone ||
            !customerEmail ||
            !customerCity ||
            !customerAddress
        ) {
            showMessage("Customer form fields are missing.", "error");
            return;
        }

        const orderData = {

            customerName: customerName.value.trim(),

            customerPhone: customerPhone.value.trim(),

            customerEmail: customerEmail.value.trim(),

            customerCity: customerCity.value.trim(),

            customerAddress: customerAddress.value.trim()
        };


        // BUY NOW CHECKOUT

        if (!isCartCheckout) {

            if (!selectedProduct) {
                showMessage("Please select a fragrance first.", "error");
                return;
            }

            const quantity = Number(orderQuantity.value);

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > 4
            ) {
                showMessage("Quantity must be between 1 and 4.", "error");
                return;
            }

            if (quantity > Number(selectedProduct.stock)) {
                showMessage("Insufficient stock available.", "error");
                return;
            }

            orderData.productId = selectedProduct.slug;
            orderData.quantity = quantity;
        }


        isSubmitting = true;

        if (submitButton) {
            submitButton.disabled = true;
        }

        showMessage("Submitting your order...", "");

        try {

            const csrfToken = await getCsrfToken();

            const response = await fetch("/api/orders", {

                method: "POST",

                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },

                // For cart checkout, the backend reads the cart
                // from the session or the logged-in user's DB cart.
                body: JSON.stringify(orderData)
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Order submission failed."
                );
            }

            const orderId = data.order
                ? (data.order.id || data.order._id)
                : "Confirmed";

            showMessage(
                "Order placed successfully! Your Order ID: " + orderId,
                "success"
            );


            // Prevent accidental duplicate submission.
            if (submitButton) {
                submitButton.disabled = true;
            }

            if (isCartCheckout) {

                cartItems = [];
                cartTotalAmount = 0;

                if (cartOrderItems) {
                    cartOrderItems.innerHTML = "";
                }

                if (cartOrderTotal) {
                    cartOrderTotal.textContent = formatPrice(0);
                }

            } else {

                if (orderQuantity) {
                    orderQuantity.value = "1";
                }

                updateTotal();
            }

        } catch (error) {

            showMessage(error.message, "error");

            if (submitButton) {
                submitButton.disabled = false;
            }

        } finally {

            isSubmitting = false;
        }
    });
}


// ========================================
// 13. WHATSAPP ORDER
// ========================================

if (whatsappOrder) {

    whatsappOrder.addEventListener("click", function (event) {

        event.preventDefault();

        if (isCartCheckout) return;

        if (!selectedProduct) {
            showMessage("Please select a fragrance first.", "error");
            return;
        }

        const quantity = Number(orderQuantity.value);

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 4 ||
            quantity > Number(selectedProduct.stock)
        ) {
            showMessage(
                "Please enter a valid available quantity.",
                "error"
            );
            return;
        }

        const total = selectedProduct.price * quantity;

        const message =
            "Hello EVORIN!\n\n" +
            "Product: " + selectedProduct.name + "\n" +
            "Price: " + formatPrice(selectedProduct.price) + "\n" +
            "Quantity: " + quantity + "\n" +
            "Total: " + formatPrice(total);

        const phoneNumber = "923001234567";

        window.open(
            "https://wa.me/" + phoneNumber +
            "?text=" + encodeURIComponent(message),
            "_blank",
            "noopener,noreferrer"
        );
    });
}


// ========================================
// 14. START
// ========================================

async function startOrderPage() {

    try {

        // Product selection is only needed for Buy Now.
        if (!isCartCheckout) {
            await loadProducts();
        }

        await loadCustomerInformation();

        if (isCartCheckout) {
            await loadCartCheckout();
        }

    } catch (error) {

        console.error("Order page error:", error);

        showMessage(error.message, "error");

        if (submitButton) {
            submitButton.disabled = true;
        }
    }
}

startOrderPage();
