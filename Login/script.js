const form = document.getElementById("loginForm");
const email = document.getElementById("email");
const password = document.getElementById("password");
const toggle = document.getElementById("togglePw");
const error = document.getElementById("error");

// Show / hide password
toggle.addEventListener("click", () => {
  const hidden = password.type === "password";
  password.type = hidden ? "text" : "password";
  toggle.textContent = hidden ? "Hide" : "Show";
});

// Login
form.addEventListener("submit", (e) => {
  e.preventDefault();

  if (!email.value.includes("@") || !email.value.includes(".")) {
    error.textContent = "Enter a valid email, like juandelacruz@iskolar.edu.ph.";
    return;
  }
  if (password.value === "") {
    error.textContent = "Enter your password.";
    return;
  }

  error.textContent = "";
  alert("Logged in as " + email.value); // TODO: connect to your backend
});

// X button
document.getElementById("closeBtn").addEventListener("click", () => history.back());

// "Click here" opens the forgot-password card, X goes back to login
const loginCard = document.getElementById("loginCard");
const forgotCard = document.getElementById("forgotCard");

document.getElementById("forgotLink").addEventListener("click", (e) => {
  e.preventDefault();
  loginCard.hidden = true;
  forgotCard.hidden = false;
});

document.getElementById("forgotClose").addEventListener("click", () => {
  forgotCard.hidden = true;
  loginCard.hidden = false;
});
