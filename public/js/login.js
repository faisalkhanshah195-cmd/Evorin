
"use strict";

// ========================================
// EVORIN LOGIN
// ========================================

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");


// ========================================
// GET CSRF TOKEN
// ========================================

async function getCsrfToken() {

    const response = await fetch("/api/csrf-token", {
        method: "GET",
        credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok || !data.csrfToken) {
        throw new Error("Unable to get security token.");
    }

    return data.csrfToken;

}


// ========================================
// SHOW MESSAGE
// ========================================

function showMessage(text, type) {

    message.textContent = text;

    message.className = "";

    if (type) {
        message.classList.add(type);
    }

}


// ========================================
// REDIRECT USER BASED ON ROLE
// ========================================

function redirectUser(user) {

    if (user.role === "admin") {

        window.location.replace("/admin");

    } else {

        window.location.replace("/");

    }

}


// ========================================
// CUSTOMER LOGIN
// ========================================

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;

    const submitButton = loginForm.querySelector(
        'button[type="submit"]'
    );

    try {

        submitButton.disabled = true;

        submitButton.textContent = "LOGGING IN...";

        showMessage("", "");

        const csrfToken = await getCsrfToken();

        const response = await fetch("/api/auth/login", {

            method: "POST",

            credentials: "same-origin",

            headers: {
                "Content-Type": "application/json",
                "X-CSRF-Token": csrfToken
            },

            body: JSON.stringify({
                email,
                password
            })

        });

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Login failed."
            );

        }

        if (!data.user || !data.user.role) {

            throw new Error(
                "User information is missing from the login response."
            );

        }

        showMessage(
            "Login successful! Welcome back.",
            "success"
        );

        redirectUser(data.user);

    } catch (error) {

        showMessage(error.message, "error");

    } finally {

        submitButton.disabled = false;

        submitButton.textContent = "LOGIN";

    }

});


// ========================================
// CHECK EXISTING SESSION
// ========================================

async function checkLoginStatus() {

    try {

        const response = await fetch("/api/auth/me", {
            credentials: "same-origin"
        });

        if (!response.ok) return;

        const data = await response.json();

        if (data.success && data.user) {

            redirectUser(data.user);

        }

    } catch (error) {

        console.error("Session check failed:", error);

    }

}

checkLoginStatus();
