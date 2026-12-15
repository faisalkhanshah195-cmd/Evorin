
const signupForm = document.getElementById("signupForm");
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
// CUSTOMER REGISTRATION
// ========================================

signupForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    const submitButton = signupForm.querySelector(
        'button[type="submit"]'
    );

    try {

        submitButton.disabled = true;
        submitButton.textContent = "CREATING ACCOUNT...";

        message.textContent = "";
        message.className = "form-message";

        const csrfToken = await getCsrfToken();

        const response = await fetch("/api/auth/register", {

            method: "POST",

            credentials: "same-origin",

            headers: {
                "Content-Type": "application/json",
                "X-CSRF-Token": csrfToken
            },

            body: JSON.stringify({
                name,
                email,
                password
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Registration failed."
            );
        }

        message.textContent = "Account created successfully!";
        message.classList.add("success");

        signupForm.reset();

        // Redirect after successful registration
        window.location.href = "/";

    } catch (error) {

        message.textContent = error.message;
        message.classList.add("error");

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "CREATE ACCOUNT";

    }

});


// ========================================
// SOCIAL AUTHENTICATION
// ========================================

document.getElementById("googleSignup").addEventListener("click", () => {
    window.location.href = "/auth/google";
});




// ========================================
// DISPLAY SOCIAL AUTH ERROR
// ========================================

const params = new URLSearchParams(window.location.search);
const socialError = params.get("socialError");

if (socialError) {
    message.textContent = socialError;
    message.classList.add("error");
}