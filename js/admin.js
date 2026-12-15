
"use strict";

// ========================================
// 1. ELEMENTS
// ========================================

const ordersContainer = document.getElementById("ordersContainer");
const refreshOrdersButton = document.getElementById("refreshOrders");

const totalOrdersElement = document.getElementById("totalOrders");
const pendingOrdersElement = document.getElementById("pendingOrders");
const deliveredOrdersElement = document.getElementById("deliveredOrders");
const totalRevenueElement = document.getElementById("totalRevenue");

const ORDER_STATUSES = [
    "Pending",
    "Confirmed",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled"
];


// ========================================
// 2. FORMAT HELPERS
// ========================================

function formatPrice(price) {

    return "Rs. " + Number(price || 0).toLocaleString("en-PK");

}


function formatDate(date) {

    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-PK", {
        dateStyle: "medium",
        timeStyle: "short"
    });

}


function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined && text !== null) {
        element.textContent = text;
    }

    return element;

}


// ========================================
// 3. CSRF TOKEN
// ========================================

async function getCsrfToken() {

    const response = await fetch("/api/csrf-token", {
        credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok || !data.csrfToken) {
        throw new Error("Unable to obtain security token.");
    }

    return data.csrfToken;

}


// ========================================
// 4. UPDATE STATISTICS
// ========================================

function updateStatistics(orders) {

    const pending = orders.filter(function (order) {
        return order.orderStatus === "Pending";
    });

    const delivered = orders.filter(function (order) {
        return order.orderStatus === "Delivered";
    });

    const revenue = orders.reduce(function (total, order) {

        if (order.orderStatus === "Cancelled") {
            return total;
        }

        return total + Number(order.totalAmount || 0);

    }, 0);

    totalOrdersElement.textContent = orders.length;

    pendingOrdersElement.textContent = pending.length;

    deliveredOrdersElement.textContent = delivered.length;

    totalRevenueElement.textContent = formatPrice(revenue);

}


// ========================================
// 5. CUSTOMER INFORMATION
// ========================================

function createCustomerSection(order) {

    const section = createElement("div", "detail-section");

    section.appendChild(
        createElement("h3", "", "CUSTOMER INFORMATION")
    );

    const customer = order.customer || {};

    section.appendChild(
        createElement("p", "", "Name: " + (customer.name || "N/A"))
    );

    section.appendChild(
        createElement("p", "", "Phone: " + (customer.phone || "N/A"))
    );

    section.appendChild(
        createElement("p", "", "Email: " + (customer.email || "N/A"))
    );

    section.appendChild(
        createElement("p", "", "City: " + (customer.city || "N/A"))
    );

    section.appendChild(
        createElement("p", "", "Address: " + (customer.address || "N/A"))
    );


    // CHECK POPULATED USER

    const registeredUser =
        order.user &&
        typeof order.user === "object" &&
        order.user._id;


    const customerType = createElement(
        "span",

        "customer-type " + (registeredUser ? "registered" : "guest"),

        registeredUser
            ? "REGISTERED CUSTOMER"
            : "GUEST CUSTOMER"
    );

    section.appendChild(customerType);


    // ACCOUNT DETAILS

    if (registeredUser) {

        const accountDetails = createElement(
            "div",
            "account-details"
        );

        accountDetails.appendChild(
            createElement(
                "p",
                "",
                "ACCOUNT NAME: " + (order.user.name || "N/A")
            )
        );

        accountDetails.appendChild(
            createElement(
                "p",
                "",
                "ACCOUNT EMAIL: " + (order.user.email || "N/A")
            )
        );

        section.appendChild(accountDetails);

    }

    return section;

}


// ========================================
// 6. ORDER ITEMS
// ========================================

function createItemsSection(order) {

    const section = createElement("div", "order-items");

    section.appendChild(
        createElement("h3", "", "ORDERED PRODUCTS")
    );

    const items = Array.isArray(order.items)
        ? order.items
        : [];

    if (items.length === 0) {

        section.appendChild(
            createElement("p", "", "No products found.")
        );

        return section;

    }

    items.forEach(function (item) {

        const itemContainer = createElement("div", "item");

        const image = document.createElement("img");

        image.alt = item.name || "Product image";

        image.src = item.image || "/images/crest.png";

        image.onerror = function () {

            image.onerror = null;

            image.src = "/images/crest.png";

        };

        const information = createElement("div", "item-info");

        information.appendChild(
            createElement("p", "", item.name || "Unknown Product")
        );

        information.appendChild(
            createElement(
                "span",
                "",
                formatPrice(item.price) +
                " × " + Number(item.quantity || 0)
            )
        );

        itemContainer.appendChild(image);

        itemContainer.appendChild(information);

        section.appendChild(itemContainer);

    });

    return section;

}


// ========================================
// 7. ORDER STATUS CONTROLS
// ========================================

function createStatusControls(order) {

    const container = createElement("div", "status-controls");

    const label = createElement("span", "status-label", "Status:");

    const select = document.createElement("select");

    select.className = "status-select";

    select.dataset.orderId = order._id;

    ORDER_STATUSES.forEach(function (status) {

        const option = document.createElement("option");

        option.value = status;

        option.textContent = status;

        option.selected = status === order.orderStatus;

        select.appendChild(option);

    });

    const button = createElement(
        "button",
        "update-btn",
        "Update Status"
    );

    button.type = "button";

    button.addEventListener("click", function () {

        updateOrderStatus(
            order._id,
            select.value,
            button
        );

    });

    container.appendChild(label);

    container.appendChild(select);

    container.appendChild(button);

    return container;

}


// ========================================
// 8. CREATE ORDER CARD
// ========================================

function createOrderCard(order) {

    const card = createElement("article", "order-card");

    // TOP SECTION

    const top = createElement("div", "order-top");

    const orderInformation = document.createElement("div");

    orderInformation.appendChild(
        createElement("p", "order-id", "ORDER ID: " + order._id)
    );

    orderInformation.appendChild(
        createElement("p", "order-date", formatDate(order.createdAt))
    );

    orderInformation.appendChild(
        createElement(
            "span",
            "customer-type",
            "STATUS: " + (order.orderStatus || "Pending")
        )
    );

    top.appendChild(orderInformation);

    card.appendChild(top);


    // CUSTOMER AND PAYMENT

    const details = createElement("div", "order-details");

    details.appendChild(createCustomerSection(order));

    const paymentSection = createElement(
        "div",
        "detail-section"
    );

    paymentSection.appendChild(
        createElement("h3", "", "PAYMENT INFORMATION")
    );

    paymentSection.appendChild(
        createElement(
            "p",
            "",
            "Method: " + (order.paymentMethod || "N/A")
        )
    );

    paymentSection.appendChild(
        createElement(
            "p",
            "",
            "Payment status: " + (order.paymentStatus || "N/A")
        )
    );

    details.appendChild(paymentSection);

    card.appendChild(details);


    // PRODUCTS

    card.appendChild(createItemsSection(order));


    // TOTAL AND STATUS

    const bottom = createElement("div", "order-bottom");

    const totalSection = createElement("div", "order-total");

    totalSection.appendChild(
        createElement("p", "", "TOTAL ORDER AMOUNT")
    );

    totalSection.appendChild(
        createElement("strong", "", formatPrice(order.totalAmount))
    );

    totalSection.appendChild(
        createElement(
            "p",
            "payment-info",
            "Payment: " + (order.paymentStatus || "Pending")
        )
    );

    bottom.appendChild(totalSection);

    bottom.appendChild(createStatusControls(order));

    card.appendChild(bottom);

    return card;

}


// ========================================
// 9. DISPLAY ORDERS
// ========================================

function displayOrders(orders) {

    ordersContainer.replaceChildren();

    if (!orders.length) {

        ordersContainer.appendChild(
            createElement(
                "p",
                "message",
                "No orders have been placed yet."
            )
        );

        return;

    }

    orders.forEach(function (order) {

        ordersContainer.appendChild(
            createOrderCard(order)
        );

    });

}


// ========================================
// 10. LOAD ORDERS
// ========================================

async function loadOrders() {

    refreshOrdersButton.disabled = true;

    ordersContainer.replaceChildren();

    ordersContainer.appendChild(
        createElement("p", "message", "Loading orders...")
    );

    try {

        const response = await fetch("/api/admin/orders", {
            credentials: "same-origin"
        });

        const data = await response.json();

        if (response.status === 401) {

            window.location.href = "/login.html";

            return;

        }

        if (response.status === 403) {

            window.location.href = "/";

            return;

        }

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Unable to load orders."
            );

        }

        const orders = Array.isArray(data.orders)
            ? data.orders
            : [];


        // DEBUGGING

        console.log("Orders received:", orders);

        if (orders.length > 0) {

            console.log(
                "First order registered user:",
                orders[0].user
            );

        }


        updateStatistics(orders);

        displayOrders(orders);

    } catch (error) {

        console.error("Admin orders error:", error);

        ordersContainer.replaceChildren();

        ordersContainer.appendChild(
            createElement("p", "message error", error.message)
        );

    } finally {

        refreshOrdersButton.disabled = false;

    }

}


// ========================================
// 11. UPDATE ORDER STATUS
// ========================================

async function updateOrderStatus(orderId, status, button) {

    if (!ORDER_STATUSES.includes(status)) {

        alert("Invalid order status.");

        return;

    }

    button.disabled = true;

    button.textContent = "Updating...";

    try {

        const csrfToken = await getCsrfToken();

        const response = await fetch(
            "/api/admin/orders/" +
            encodeURIComponent(orderId) +
            "/status",
            {
                method: "PATCH",

                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },

                body: JSON.stringify({
                    orderStatus: status
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Status update failed."
            );

        }

        button.textContent = "Updated!";

        await loadOrders();

    } catch (error) {

        console.error("Status update error:", error);

        alert(error.message);

        button.disabled = false;

        button.textContent = "Update Status";

    }

}


// ========================================
// 12. EVENTS
// ========================================

refreshOrdersButton.addEventListener("click", loadOrders);


// ========================================
// 13. START DASHBOARD
// ========================================

loadOrders();

// ========================================
// 14. INVENTORY MANAGEMENT
// ========================================

const inventoryContainer =
    document.getElementById("inventoryContainer");

const refreshInventoryButton =
    document.getElementById("refreshInventory");


// ========================================
// LOAD INVENTORY
// ========================================

async function loadInventory() {

    refreshInventoryButton.disabled = true;

    inventoryContainer.replaceChildren();

    inventoryContainer.appendChild(
        createElement(
            "p",
            "inventory-message",
            "Loading inventory..."
        )
    );

    try {

        const response = await fetch("/api/admin/products", {
            credentials: "same-origin"
        });

        const data = await response.json();

        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        if (response.status === 403) {
            window.location.href = "/";
            return;
        }

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to load inventory."
            );
        }

        displayInventory(data.products || []);

    } catch (error) {

        console.error("Inventory error:", error);

        inventoryContainer.replaceChildren();

        inventoryContainer.appendChild(
            createElement(
                "p",
                "inventory-message error",
                error.message
            )
        );

    } finally {

        refreshInventoryButton.disabled = false;

    }

}


// ========================================
// DISPLAY INVENTORY
// ========================================

function displayInventory(products) {

    inventoryContainer.replaceChildren();

    if (!products.length) {

        inventoryContainer.appendChild(
            createElement(
                "p",
                "inventory-message",
                "No products found."
            )
        );

        return;

    }

    const table = createElement("table", "inventory-table");

    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    [
        "PRODUCT",
        "PRICE",
        "AVAILABLE STOCK",
        "STATUS",
        "ACTIONS"
    ].forEach(function (heading) {

        headerRow.appendChild(
            createElement("th", "", heading)
        );

    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    products.forEach(function (product) {

        const row = document.createElement("tr");

        // PRODUCT INFORMATION

        const productCell = document.createElement("td");

        const productInfo = createElement(
            "div",
            "inventory-product"
        );

        const image = document.createElement("img");

        image.src = product.image || "/images/crest.png";
        image.alt = product.name || "Product";

        image.onerror = function () {
            image.onerror = null;
            image.src = "/images/crest.png";
        };

        const information = document.createElement("div");

        information.appendChild(
            createElement(
                "strong",
                "",
                product.name
            )
        );

        information.appendChild(
            createElement(
                "span",
                "",
                product.slug
            )
        );

        productInfo.appendChild(image);
        productInfo.appendChild(information);

        productCell.appendChild(productInfo);

        row.appendChild(productCell);


        // PRICE

        row.appendChild(
            createElement(
                "td",
                "",
                formatPrice(product.price)
            )
        );


        // STOCK INPUT

        const stockCell = document.createElement("td");

        const stockInput = document.createElement("input");

        stockInput.type = "number";
        stockInput.min = "0";
        stockInput.step = "1";
        stockInput.value = Number(product.stock);
        stockInput.className = "stock-input";
        stockInput.setAttribute("aria-label", "Stock quantity");

        stockCell.appendChild(stockInput);

        row.appendChild(stockCell);


        // STOCK STATUS

        const statusCell = document.createElement("td");

        let statusText;
        let statusClass;

        if (!product.isActive) {

            statusText = "Removed";
            statusClass = "stock-removed";

        } else if (Number(product.stock) === 0) {

            statusText = "Out of Stock";
            statusClass = "stock-out";

        } else if (Number(product.stock) <= 5) {

            statusText = "Low Stock";
            statusClass = "stock-low";

        } else {

            statusText = "In Stock";
            statusClass = "stock-in";

        }

        statusCell.appendChild(
            createElement(
                "span",
                "stock-status " + statusClass,
                statusText
            )
        );

        row.appendChild(statusCell);


        // ACTION BUTTONS

        const actionCell = document.createElement("td");

        const actions = createElement(
            "div",
            "inventory-actions"
        );

        // SAVE STOCK

        const saveButton = createElement(
            "button",
            "inventory-btn primary",
            "Save Stock"
        );

        saveButton.type = "button";

        saveButton.addEventListener("click", async function () {

            const newStock = Number(stockInput.value);

            if (
                !Number.isInteger(newStock) ||
                newStock < 0
            ) {

                alert("Enter a valid stock quantity.");

                return;

            }

            await updateInventoryProduct(
                product._id,
                { stock: newStock },
                saveButton
            );

        });

        actions.appendChild(saveButton);


        // ADD ONE BOTTLE

        const addButton = createElement(
            "button",
            "inventory-btn",
            "+1"
        );

        addButton.type = "button";

        addButton.addEventListener("click", async function () {

            const currentStock = Number(stockInput.value);

            if (
                !Number.isInteger(currentStock) ||
                currentStock < 0
            ) {

                alert("Enter a valid stock quantity first.");

                return;

            }

            await updateInventoryProduct(
                product._id,
                { stock: currentStock + 1 },
                addButton
            );

        });

        actions.appendChild(addButton);


        // REMOVE ONE BOTTLE

        const reduceButton = createElement(
            "button",
            "inventory-btn",
            "-1"
        );

        reduceButton.type = "button";

        reduceButton.addEventListener("click", async function () {

            const currentStock = Number(stockInput.value);

            if (
                !Number.isInteger(currentStock) ||
                currentStock <= 0
            ) {

                alert("Stock cannot be reduced below zero.");

                return;

            }

            await updateInventoryProduct(
                product._id,
                { stock: currentStock - 1 },
                reduceButton
            );

        });

        actions.appendChild(reduceButton);


        // REMOVE OR RESTORE PRODUCT

        const activeButton = createElement(
            "button",
            product.isActive
                ? "inventory-btn remove"
                : "inventory-btn restore",
            product.isActive
                ? "Remove"
                : "Restore"
        );

        activeButton.type = "button";

        activeButton.addEventListener("click", async function () {

            if (product.isActive) {

                const confirmed = confirm(
                    "Remove " + product.name +
                    " from the store?"
                );

                if (!confirmed) return;

                await removeInventoryProduct(
                    product._id,
                    activeButton
                );

            } else {

                const confirmed = confirm(
                    "Restore " + product.name +
                    " to the store?"
                );

                if (!confirmed) return;

                await updateInventoryProduct(
                    product._id,
                    { isActive: true },
                    activeButton
                );

            }

        });

        actions.appendChild(activeButton);

        actionCell.appendChild(actions);

        row.appendChild(actionCell);

        tbody.appendChild(row);

    });

    table.appendChild(tbody);

    inventoryContainer.appendChild(table);

}


// ========================================
// UPDATE STOCK OR PRODUCT
// ========================================

async function updateInventoryProduct(
    productId,
    updates,
    button
) {

    button.disabled = true;

    const originalText = button.textContent;

    button.textContent = "Saving...";

    try {

        const csrfToken = await getCsrfToken();

        const response = await fetch(
            "/api/admin/products/" +
            encodeURIComponent(productId),
            {
                method: "PATCH",

                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },

                body: JSON.stringify(updates)

            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Product update failed."
            );

        }

        await loadInventory();

    } catch (error) {

        console.error("Stock update error:", error);

        alert(error.message);

        button.disabled = false;

        button.textContent = originalText;

    }

}


// ========================================
// REMOVE PRODUCT FROM STOREFRONT
// ========================================

async function removeInventoryProduct(productId, button) {

    button.disabled = true;

    button.textContent = "Removing...";

    try {

        const csrfToken = await getCsrfToken();

        const response = await fetch(
            "/api/admin/products/" +
            encodeURIComponent(productId),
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
                data.message || "Product removal failed."
            );

        }

        await loadInventory();

    } catch (error) {

        console.error("Product removal error:", error);

        alert(error.message);

        button.disabled = false;

        button.textContent = "Remove";

    }

}


// ========================================
// INVENTORY EVENTS
// ========================================

refreshInventoryButton.addEventListener(
    "click",
    loadInventory
);


// ========================================
// START INVENTORY
// ========================================

loadInventory();

