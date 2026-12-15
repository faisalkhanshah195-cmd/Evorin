
"use strict";

document.addEventListener("DOMContentLoaded", function () {

    const guestNav = document.getElementById("guestNav");
    const userNav = document.getElementById("userNav");
    const navUserName = document.getElementById("navUserName");
    const logoutBtn = document.getElementById("logoutBtn");

    // Get the current login status
    async function checkUser() {

        try {

            const response = await fetch("/api/auth/me", {
                method: "GET",
                credentials: "same-origin"
            });

            if (!response.ok) {
                showGuestNav();
                return;
            }

            const data = await response.json();

            if (data.success && data.user) {
                showUserNav(data.user);
            } else {
                showGuestNav();
            }

        } catch (error) {

            console.error("Unable to check login status:", error);
            showGuestNav();

        }
    }

    // Show guest navigation
    function showGuestNav() {

        guestNav.hidden = false;
        userNav.hidden = true;

    }

    // Show logged-in user navigation
    function showUserNav(user) {

        guestNav.hidden = true;
        userNav.hidden = false;

        navUserName.textContent = user.name;

    }

    // Logout
    logoutBtn.addEventListener("click", async function () {

        try {

            logoutBtn.disabled = true;
            logoutBtn.textContent = "Logging out...";

            // Get CSRF token
            const csrfResponse = await fetch("/api/csrf-token", {
                credentials: "same-origin"
            });

            const csrfData = await csrfResponse.json();

            if (!csrfResponse.ok || !csrfData.csrfToken) {
                throw new Error("Unable to get security token.");
            }

            // Send logout request
            const response = await fetch("/api/auth/logout", {

                method: "POST",

                credentials: "same-origin",

                headers: {
                    "X-CSRF-Token": csrfData.csrfToken
                }

            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Logout failed.");
            }

            window.location.reload();

        } catch (error) {

            alert(error.message);

            logoutBtn.disabled = false;
            logoutBtn.textContent = "Logout";

        }

    });

    // Run when homepage loads
    checkUser();

});
