
// @ts-nocheck

/* ==========================================
   NOVA WEB - COMPLETE SCRIPT
   Login First / Protected Website
   Supabase Authentication + OTP
========================================== */

/* 1. SUPABASE CONNECTION */

const SUPABASE_URL = "https://jadrituywnhppjnjmrtl.supabase.co";

const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImphZHJpdHV5d25ocHBqbmptcnRsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MDcxNTcsImV4cCI6MjExMzA4MzE1N30.T8PFuLR9eVrrNIclnt0AqkCQHWPuoDXTabXXNM2yvzA";

const SITE_URL = "https://novaunreleased.netlify.app";

const EDGE_FUNCTION_URL =
  SUPABASE_URL + "/functions/v1/submit-inquiry";

const SIGNUP_CHECK_URL =
  SUPABASE_URL + "/functions/v1/check-signup-email";

let supabaseClient = null;

try {
  if (!window.supabase?.createClient) {
    throw new Error("Supabase library did not load.");
  }

  supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );

  console.log("NOVA WEB: Supabase initialized.");
} catch (error) {
  console.error("Supabase initialization error:", error);
}

/* 2. COMMON HELPERS */

function showMessage(element, message) {
  if (element) element.textContent = message;
}

function setButton(button, disabled, text) {
  if (!button) return;

  button.disabled = disabled;

  if (text !== undefined && text !== null) {
    button.textContent = text;
  }
}

function getSupabaseError(error) {
  if (error?.message && typeof error.message === "string") {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

function requireSupabase() {
  if (!supabaseClient) {
    throw new Error(
      "Supabase connection is unavailable. Please check your internet connection."
    );
  }
}

/*
  Supabase Edge Function headers.
  The legacy anon key is public and is used here
  as the browser's API key and bearer token.
*/

function getEdgeFunctionHeaders() {
  return {
    "Content-Type": "application/json",
    "apikey": SUPABASE_KEY,
    "Authorization": "Bearer " + SUPABASE_KEY
  };
}

async function readJsonResponse(response, errorMessage) {
  try {
    return await response.json();
  } catch {
    throw new Error(errorMessage);
  }
}

/* 3. MAIN ACCOUNT / PROTECTED WEBSITE */

const accountSection = document.getElementById("account");
const protectedSite = document.getElementById("protectedSite");

const accountLoggedOut = document.getElementById("account-logged-out");
const accountLoggedIn = document.getElementById("account-logged-in");
const accountTabs = document.querySelector(".account-tabs");

const accountUserEmail = document.getElementById("accountUserEmail");
const accountUserName = document.getElementById("accountUserName");

const logoutBtn = document.getElementById("logoutBtn");
const siteLogoutBtn = document.getElementById("siteLogoutBtn");

let isPasswordRecoveryFlow = false;
let isSignupCompletionFlow = false;

function renderAccount(user) {
  if (!accountSection || !protectedSite) {
    console.error(
      "NOVA WEB: Account or protected site element is missing."
    );
    return;
  }

  if (user && !isPasswordRecoveryFlow) {
    accountSection.hidden = true;
    protectedSite.hidden = false;

    if (accountLoggedOut) accountLoggedOut.hidden = true;
    if (accountLoggedIn) accountLoggedIn.hidden = false;

    if (accountUserEmail) {
      accountUserEmail.textContent = user.email || "";
    }

    if (accountUserName) {
      accountUserName.textContent =
        user.user_metadata?.full_name || "NOVA WEB Customer";
    }

    if (navLinks) navLinks.classList.remove("active");
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", "false");
    }

    console.log("NOVA WEB: Protected website unlocked.");

  } else {
    protectedSite.hidden = true;
    accountSection.hidden = false;

    if (accountLoggedIn) accountLoggedIn.hidden = true;
    if (accountLoggedOut) accountLoggedOut.hidden = false;

    showAccountTab("login");

    window.scrollTo({
      top: 0,
      behavior: "auto"
    });

    console.log("NOVA WEB: Login required.");
  }
}

/* 4. MOBILE NAVIGATION */

const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");

if (menuBtn && navLinks) {
  menuBtn.addEventListener("click", function () {
    const isOpen = navLinks.classList.toggle("active");

    menuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  document.querySelectorAll(".nav-links a").forEach(function (link) {
    link.addEventListener("click", function () {
      navLinks.classList.remove("active");
      menuBtn.setAttribute("aria-expanded", "false");
    });
  });
}

/* 5. VALIDATION */

function isValidEmail(email = "") {
  if (typeof email !== "string") return false;

  email = email.trim();

  if (email.length > 254) return false;

  const pattern =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/;

  return pattern.test(email);
}

function isValidPasswordLength(password) {
  if (typeof password !== "string") return false;

  const byteLength = new TextEncoder().encode(password).length;

  return password.length >= 8 && byteLength <= 72;
}

/* 6. CONTACT FORM */

const contactForm = document.getElementById("contactForm");
const formMessage = document.getElementById("form-message");

const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const messageInput = document.getElementById("message");

if (
  contactForm &&
  formMessage &&
  nameInput &&
  emailInput &&
  messageInput
) {
  contactForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const message = messageInput.value.trim();

    if (name.length < 2 || name.length > 100) {
      showMessage(
        formMessage,
        "Name must be between 2 and 100 characters."
      );

      nameInput.focus();
      return;
    }

    if (!isValidEmail(email)) {
      showMessage(
        formMessage,
        "Please enter a valid email address."
      );

      emailInput.focus();
      return;
    }

    if (message.length < 10 || message.length > 5000) {
      showMessage(
        formMessage,
        "Message must be between 10 and 5000 characters."
      );

      messageInput.focus();
      return;
    }

    const submitButton = contactForm.querySelector(
      'button[type="submit"], input[type="submit"]'
    );

    const originalButtonText = submitButton
      ? submitButton.textContent
      : "";

    setButton(submitButton, true, "Submitting...");

    showMessage(
      formMessage,
      "Submitting your inquiry..."
    );

    try {
      requireSupabase();

      const response = await fetch(EDGE_FUNCTION_URL, {
        method: "POST",
        headers: getEdgeFunctionHeaders(),
        body: JSON.stringify({
          name,
          email,
          message
        })
      });

      const result = await readJsonResponse(
        response,
        "Inquiry service returned an invalid response."
      );

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Inquiry submission failed."
        );
      }

      showMessage(
        formMessage,
        "Thank you, " + name +
        "! Your inquiry was submitted successfully."
      );

      contactForm.reset();

    } catch (error) {
      console.error("Contact form error:", error);

      showMessage(
        formMessage,
        getSupabaseError(error)
      );

    } finally {
      setButton(
        submitButton,
        false,
        originalButtonText || "Send Inquiry"
      );
    }
  });
}

/* 7. ACCOUNT ELEMENTS */

const showLoginBtn = document.getElementById("showLogin");
const showSignupBtn = document.getElementById("showSignup");

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const recoveryForm = document.getElementById("recoveryForm");

const loginMessage = document.getElementById("loginMessage");
const signupMessage = document.getElementById("signupMessage");
const logoutMessage = document.getElementById("logoutMessage");
const recoveryMessage = document.getElementById("recoveryMessage");

/* 8. SIGNUP ELEMENTS */

const signupName = document.getElementById("signupName");
const signupEmail = document.getElementById("signupEmail");
const signupOtp = document.getElementById("signupOtp");

const signupPassword = document.getElementById("signupPassword");
const confirmPassword = document.getElementById("confirmPassword");

const signupDetailsStep = document.getElementById("signupDetailsStep");
const signupOtpStep = document.getElementById("signupOtpStep");
const signupPasswordStep = document.getElementById("signupPasswordStep");

const sendSignupOtpBtn = document.getElementById("sendSignupOtpBtn");
const verifySignupOtpBtn = document.getElementById("verifySignupOtpBtn");
const resendSignupOtpBtn = document.getElementById("resendSignupOtpBtn");
const signupOtpTimer = document.getElementById("signupOtpTimer");

const backToSignupDetailsBtn =
  document.getElementById("backToSignupDetailsBtn");

const finishSignupBtn = document.getElementById("finishSignupBtn");

let signupPendingEmail = "";
let signupPendingName = "";

let signupCountdownInterval = null;
let signupCountdownEnd = 0;

/* 9. EMAIL EXISTENCE CHECK */

async function checkSignupEmail(email) {
  requireSupabase();

  const response = await fetch(SIGNUP_CHECK_URL, {
    method: "POST",
    headers: getEdgeFunctionHeaders(),
    body: JSON.stringify({ email })
  });

  const result = await readJsonResponse(
    response,
    "Email verification service returned an invalid response."
  );

  if (!response.ok) {
    throw new Error(
      result.error ||
      "Unable to check this email. Please try again."
    );
  }

  if (typeof result.exists !== "boolean") {
    throw new Error(
      "Email verification service returned an unexpected response."
    );
  }

  return result.exists;
}

/* 10. SIGNUP COUNTDOWN */

function formatCountdown(seconds) {
  const safeSeconds = Math.max(0, Math.ceil(seconds));

  const minutes = Math.floor(safeSeconds / 60);
  const remaining = safeSeconds % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(remaining).padStart(2, "0")
  );
}

function stopSignupCountdown() {
  if (signupCountdownInterval !== null) {
    clearInterval(signupCountdownInterval);
    signupCountdownInterval = null;
  }

  signupCountdownEnd = 0;
}

function updateSignupCountdownDisplay() {
  if (!resendSignupOtpBtn || !signupOtpTimer) return;

  const remaining = Math.max(
    0,
    Math.ceil((signupCountdownEnd - Date.now()) / 1000)
  );

  if (remaining <= 0) {
    stopSignupCountdown();

    resendSignupOtpBtn.disabled = false;
    resendSignupOtpBtn.textContent = "Resend OTP";

    signupOtpTimer.textContent =
      "You can request another verification code now.";

    return;
  }

  const formatted = formatCountdown(remaining);

  resendSignupOtpBtn.disabled = true;

  resendSignupOtpBtn.textContent =
    "Resend OTP (" + formatted + ")";

  signupOtpTimer.textContent =
    "You can request another code in " + formatted + ".";
}

function startSignupCountdown(seconds) {
  stopSignupCountdown();

  if (!resendSignupOtpBtn || !signupOtpTimer) return;

  signupCountdownEnd =
    Date.now() + Math.max(0, seconds) * 1000;

  updateSignupCountdownDisplay();

  if (signupCountdownEnd > Date.now()) {
    signupCountdownInterval = setInterval(
      updateSignupCountdownDisplay,
      1000
    );
  }
}

/* 11. PASSWORD RECOVERY ELEMENTS */

const forgotPasswordBtn =
  document.getElementById("forgotPasswordBtn");

const recoveryEmailStep =
  document.getElementById("recoveryEmailStep");

const recoveryOtpStep =
  document.getElementById("recoveryOtpStep");

const recoveryPasswordStep =
  document.getElementById("recoveryPasswordStep");

const recoveryEmail =
  document.getElementById("recoveryEmail");

const recoveryOtp =
  document.getElementById("recoveryOtp");

const recoveryNewPassword =
  document.getElementById("recoveryNewPassword");

const recoveryConfirmPassword =
  document.getElementById("recoveryConfirmPassword");

const sendRecoveryOtpBtn =
  document.getElementById("sendRecoveryOtpBtn");

const verifyRecoveryOtpBtn =
  document.getElementById("verifyRecoveryOtpBtn");

const resendRecoveryOtpBtn =
  document.getElementById("resendRecoveryOtpBtn");

const updateRecoveryPasswordBtn =
  document.getElementById("updateRecoveryPasswordBtn");

const backToLoginBtn =
  document.getElementById("backToLoginBtn");

let recoveryVerified = false;
let recoveryEmailValue = "";

if (signupOtp) {
  signupOtp.maxLength = 6;
  signupOtp.inputMode = "numeric";
  signupOtp.autocomplete = "one-time-code";
}

if (recoveryOtp) {
  recoveryOtp.maxLength = 6;
  recoveryOtp.minLength = 6;
  recoveryOtp.inputMode = "numeric";
  recoveryOtp.autocomplete = "one-time-code";
}

/* 12. PASSWORD SHOW / HIDE */

const eyeOpenSVG = `
<svg viewBox="0 0 24 24" fill="none"
stroke="currentColor" stroke-width="2"
stroke-linecap="round" stroke-linejoin="round"
aria-hidden="true">
<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"></path>
<circle cx="12" cy="12" r="3"></circle>
</svg>`;

const eyeClosedSVG = `
<svg viewBox="0 0 24 24" fill="none"
stroke="currentColor" stroke-width="2"
stroke-linecap="round" stroke-linejoin="round"
aria-hidden="true">
<path d="M3 3l18 18"></path>
<path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"></path>
<path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a15 15 0 0 1-3.1 3.8"></path>
<path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1.2 0 2.3-.2 3.3-.6"></path>
</svg>`;

function updatePasswordToggle(button, input, visible) {
  input.type = visible ? "text" : "password";

  button.innerHTML = visible
    ? eyeClosedSVG
    : eyeOpenSVG;

  button.setAttribute(
    "aria-pressed",
    String(visible)
  );

  button.setAttribute(
    "aria-label",
    visible ? "Hide password" : "Show password"
  );

  button.setAttribute(
    "title",
    visible ? "Hide password" : "Show password"
  );
}

function resetPasswordVisibility(container) {
  if (!container) return;

  container.querySelectorAll(
    ".password-toggle[data-password-target]"
  ).forEach(function (button) {
    const targetId =
      button.getAttribute("data-password-target");

    const input = document.getElementById(targetId || "");

    if (
      input instanceof HTMLInputElement &&
      button instanceof HTMLButtonElement
    ) {
      updatePasswordToggle(button, input, false);
    }
  });
}

document.querySelectorAll(
  ".password-toggle[data-password-target]"
).forEach(function (button) {
  const targetId =
    button.getAttribute("data-password-target");

  const input = document.getElementById(targetId || "");

  if (
    !(button instanceof HTMLButtonElement) ||
    !(input instanceof HTMLInputElement)
  ) {
    return;
  }

  button.type = "button";

  updatePasswordToggle(button, input, false);

  button.addEventListener("click", function () {
    updatePasswordToggle(
      button,
      input,
      input.type !== "text"
    );
  });
});

[loginForm, signupForm, recoveryForm].forEach(
  function (form) {
    if (form) {
      form.addEventListener("reset", function () {
        resetPasswordVisibility(form);
      });
    }
  }
);

/* 13. LOGIN / SIGNUP TABS */

function showAccountTab(tab) {
  if (!loginForm || !signupForm) return;

  if (recoveryForm) {
    recoveryForm.hidden = true;
  }

  if (accountTabs) {
    accountTabs.hidden = false;
    accountTabs.style.display = "";
  }

  if (tab === "signup") {
    loginForm.hidden = true;
    signupForm.hidden = false;

    if (showLoginBtn) {
      showLoginBtn.classList.remove("active");
    }

    if (showSignupBtn) {
      showSignupBtn.classList.add("active");
    }

  } else {
    signupForm.hidden = true;
    loginForm.hidden = false;

    if (showSignupBtn) {
      showSignupBtn.classList.remove("active");
    }

    if (showLoginBtn) {
      showLoginBtn.classList.add("active");
    }
  }

  showMessage(loginMessage, "");
  showMessage(signupMessage, "");
}

if (showLoginBtn) {
  showLoginBtn.addEventListener("click", function () {
    showAccountTab("login");
  });
}

if (showSignupBtn) {
  showSignupBtn.addEventListener("click", function () {
    showAccountTab("signup");
  });
}

/* 14. REQUEST SIGNUP OTP */

async function requestSignupOtp(email, name) {
  requireSupabase();

  const emailExists = await checkSignupEmail(email);

  if (emailExists) {
    throw new Error(
      "Account already exists. Please login."
    );
  }

  const { error } =
    await supabaseClient.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        data: {
          full_name: name
        }
      }
    });

  if (error) throw error;
}

if (sendSignupOtpBtn) {
  sendSignupOtpBtn.addEventListener(
    "click",
    async function () {
      if (
        !signupName ||
        !signupEmail ||
        !signupMessage
      ) {
        return;
      }

      const name = signupName.value.trim();

      const email =
        signupEmail.value.trim().toLowerCase();

      if (name.length < 2 || name.length > 100) {
        showMessage(
          signupMessage,
          "Name must be between 2 and 100 characters."
        );

        signupName.focus();
        return;
      }

      if (!isValidEmail(email)) {
        showMessage(
          signupMessage,
          "Please enter a valid email address."
        );

        signupEmail.focus();
        return;
      }

      setButton(
        sendSignupOtpBtn,
        true,
        "Checking Email..."
      );

      showMessage(
        signupMessage,
        "Checking whether this email is already registered..."
      );

      try {
        await requestSignupOtp(email, name);

        signupPendingName = name;
        signupPendingEmail = email;

        if (signupOtp) {
          signupOtp.value = "";
        }

        if (signupDetailsStep) {
          signupDetailsStep.hidden = true;
        }

        if (signupOtpStep) {
          signupOtpStep.hidden = false;
        }

        if (signupPasswordStep) {
          signupPasswordStep.hidden = true;
        }

        startSignupCountdown(60);

        showMessage(
          signupMessage,
          "Verification code sent. Please check your email."
        );

        if (signupOtp) signupOtp.focus();

      } catch (error) {
        console.error("Signup OTP error:", error);

        showMessage(
          signupMessage,
          getSupabaseError(error)
        );

      } finally {
        setButton(
          sendSignupOtpBtn,
          false,
          "Continue & Send OTP →"
        );
      }
    }
  );
}

/* 15. RESEND SIGNUP OTP */

if (resendSignupOtpBtn) {
  resendSignupOtpBtn.addEventListener(
    "click",
    async function () {
      if (!signupPendingEmail || !signupPendingName) {
        showMessage(
          signupMessage,
          "Please enter your name and email and request an OTP first."
        );

        return;
      }

      if (resendSignupOtpBtn.disabled) return;

      setButton(
        resendSignupOtpBtn,
        true,
        "Checking Email..."
      );

      try {
        await requestSignupOtp(
          signupPendingEmail,
          signupPendingName
        );

        if (signupOtp) {
          signupOtp.value = "";
        }

        startSignupCountdown(60);

        showMessage(
          signupMessage,
          "A new verification code has been sent."
        );

      } catch (error) {
        console.error("Signup resend error:", error);

        showMessage(
          signupMessage,
          getSupabaseError(error)
        );

        setButton(
          resendSignupOtpBtn,
          false,
          "Resend OTP"
        );
      }
    }
  );
}

/* 16. MOVE TO PASSWORD STEP */

if (verifySignupOtpBtn) {
  verifySignupOtpBtn.addEventListener(
    "click",
    function () {
      if (!signupOtp || !signupMessage) return;

      const otp = signupOtp.value.trim();

      if (!/^[0-9]{6}$/.test(otp)) {
        showMessage(
          signupMessage,
          "Please enter a valid 6-digit OTP."
        );

        signupOtp.focus();
        return;
      }

      if (signupOtpStep) {
        signupOtpStep.hidden = true;
      }

      if (signupPasswordStep) {
        signupPasswordStep.hidden = false;
      }

      showMessage(
        signupMessage,
        "Create your password to complete verification and signup."
      );

      if (signupPassword) {
        signupPassword.focus();
      }
    }
  );
}

/* 17. BACK TO SIGNUP DETAILS */

if (backToSignupDetailsBtn) {
  backToSignupDetailsBtn.addEventListener(
    "click",
    function () {
      stopSignupCountdown();

      if (signupOtpStep) {
        signupOtpStep.hidden = true;
      }

      if (signupPasswordStep) {
        signupPasswordStep.hidden = true;
      }

      if (signupDetailsStep) {
        signupDetailsStep.hidden = false;
      }

      if (signupOtp) {
        signupOtp.value = "";
      }

      if (resendSignupOtpBtn) {
        setButton(
          resendSignupOtpBtn,
          true,
          "Resend OTP"
        );
      }

      showMessage(signupOtpTimer, "");
      showMessage(signupMessage, "");

      signupPendingEmail = "";
      signupPendingName = "";
    }
  );
}

/* 18. VERIFY OTP & CREATE ACCOUNT */

if (signupForm) {
  signupForm.addEventListener(
    "submit",
    async function (event) {
      event.preventDefault();

      if (
        !signupPendingEmail ||
        !signupPendingName ||
        !signupOtp ||
        !signupPassword ||
        !confirmPassword
      ) {
        showMessage(
          signupMessage,
          "Please request your signup OTP first."
        );

        return;
      }

      const otp = signupOtp.value.trim();

      const password = signupPassword.value;

      const confirm = confirmPassword.value;

      if (!/^[0-9]{6}$/.test(otp)) {
        showMessage(
          signupMessage,
          "Please enter your 6-digit OTP."
        );

        if (signupOtpStep) {
          signupOtpStep.hidden = false;
        }

        if (signupPasswordStep) {
          signupPasswordStep.hidden = true;
        }

        signupOtp.focus();
        return;
      }

      if (!isValidPasswordLength(password)) {
        showMessage(
          signupMessage,
          "Password must contain at least 8 characters and no more than 72 UTF-8 bytes."
        );

        signupPassword.focus();
        return;
      }

      if (password !== confirm) {
        showMessage(
          signupMessage,
          "Passwords do not match."
        );

        confirmPassword.focus();
        return;
      }

      setButton(
        finishSignupBtn,
        true,
        "Creating Account..."
      );

      showMessage(
        signupMessage,
        "Verifying OTP and creating your account..."
      );

      isSignupCompletionFlow = true;

      try {
        requireSupabase();

        const {
          data,
          error
        } = await supabaseClient.auth.verifyOtp({
          email: signupPendingEmail,
          token: otp,
          type: "email"
        });

        if (error) throw error;

        if (!data.session || !data.user) {
          throw new Error(
            "OTP verification did not create a session. Please try again."
          );
        }

        const {
          data: updateData,
          error: passwordError
        } = await supabaseClient.auth.updateUser({
          password,
          data: {
            full_name: signupPendingName
          }
        });

        if (passwordError) {
          throw passwordError;
        }

        stopSignupCountdown();

        signupForm.reset();

        signupPendingEmail = "";
        signupPendingName = "";

        if (signupDetailsStep) {
          signupDetailsStep.hidden = false;
        }

        if (signupOtpStep) {
          signupOtpStep.hidden = true;
        }

        if (signupPasswordStep) {
          signupPasswordStep.hidden = true;
        }

        if (resendSignupOtpBtn) {
          setButton(
            resendSignupOtpBtn,
            true,
            "Resend OTP"
          );
        }

        showMessage(signupOtpTimer, "");

        const createdUser =
          updateData.user || data.user;

        isSignupCompletionFlow = false;

        renderAccount(createdUser);

        console.log(
          "NOVA WEB: Account created successfully."
        );

      } catch (error) {
        console.error(
          "Signup completion error:",
          error
        );

        try {
          if (supabaseClient) {
            await supabaseClient.auth.signOut();
          }
        } catch (signOutError) {
          console.warn(
            "Signup cleanup warning:",
            signOutError
          );
        }

        isSignupCompletionFlow = false;

        renderAccount(null);

        showMessage(
          signupMessage,
          getSupabaseError(error)
        );

      } finally {
        isSignupCompletionFlow = false;

        setButton(
          finishSignupBtn,
          false,
          "Create My Account →"
        );
      }
    }
  );
}

/* 19. CUSTOMER LOGIN */

if (loginForm) {
  loginForm.addEventListener(
    "submit",
    async function (event) {
      event.preventDefault();

      const loginEmail =
        document.getElementById("loginEmail");

      const loginPassword =
        document.getElementById("loginPassword");

      if (
        !(loginEmail instanceof HTMLInputElement) ||
        !(loginPassword instanceof HTMLInputElement) ||
        !loginMessage
      ) {
        return;
      }

      const email = loginEmail.value.trim();

      const password = loginPassword.value;

      if (!isValidEmail(email)) {
        showMessage(
          loginMessage,
          "Please enter a valid email address."
        );

        loginEmail.focus();
        return;
      }

      if (!password) {
        showMessage(
          loginMessage,
          "Please enter your password."
        );

        loginPassword.focus();
        return;
      }

      const submitButton = loginForm.querySelector(
        'button[type="submit"]'
      );

      setButton(
        submitButton,
        true,
        "Signing In..."
      );

      showMessage(
        loginMessage,
        "Signing in..."
      );

      try {
        requireSupabase();

        const {
          data,
          error
        } = await supabaseClient.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        if (!data.user) {
          throw new Error(
            "Login failed. Please try again."
          );
        }

        loginForm.reset();

        renderAccount(data.user);

        console.log(
          "NOVA WEB: Login successful."
        );

      } catch (error) {
        console.error("Login error:", error);

        showMessage(
          loginMessage,
          getSupabaseError(error)
        );

      } finally {
        setButton(
          submitButton,
          false,
          "Login →"
        );
      }
    }
  );
}

/* 20. OPEN FORGOT PASSWORD */

if (forgotPasswordBtn && recoveryForm) {
  forgotPasswordBtn.addEventListener(
    "click",
    function () {
      if (loginForm) {
        loginForm.hidden = true;
      }

      if (signupForm) {
        signupForm.hidden = true;
      }

      recoveryForm.hidden = false;

      if (accountTabs) {
        accountTabs.hidden = true;
        accountTabs.style.display = "none";
      }

      if (recoveryEmailStep) {
        recoveryEmailStep.hidden = false;
      }

      if (recoveryOtpStep) {
        recoveryOtpStep.hidden = true;
      }

      if (recoveryPasswordStep) {
        recoveryPasswordStep.hidden = true;
      }

      recoveryVerified = false;
      recoveryEmailValue = "";

      recoveryForm.reset();

      showMessage(recoveryMessage, "");

      const loginEmail =
        document.getElementById("loginEmail");

      if (
        loginEmail instanceof HTMLInputElement &&
        recoveryEmail &&
        isValidEmail(loginEmail.value.trim())
      ) {
        recoveryEmail.value =
          loginEmail.value.trim();
      }

      if (recoveryEmail) {
        recoveryEmail.focus();
      }
    }
  );
}

/* 21. SEND PASSWORD RECOVERY OTP */

async function sendPasswordRecoveryOtp() {
  if (!recoveryEmail || !recoveryMessage) {
    return;
  }

  const email =
    recoveryEmail.value.trim().toLowerCase();

  if (!isValidEmail(email)) {
    showMessage(
      recoveryMessage,
      "Please enter a valid email address."
    );

    recoveryEmail.focus();
    return;
  }

  recoveryEmailValue = email;
  recoveryVerified = false;

  setButton(
    sendRecoveryOtpBtn,
    true,
    "Checking Account..."
  );

  setButton(
    resendRecoveryOtpBtn,
    true,
    "Checking..."
  );

  showMessage(
    recoveryMessage,
    "Checking your account..."
  );

  try {
    requireSupabase();

    const emailExists =
      await checkSignupEmail(email);

    if (!emailExists) {
      showMessage(
        recoveryMessage,
        "No account exists with this email. Please create a new account."
      );

      if (recoveryEmailStep) {
        recoveryEmailStep.hidden = false;
      }

      if (recoveryOtpStep) {
        recoveryOtpStep.hidden = true;
      }

      if (recoveryPasswordStep) {
        recoveryPasswordStep.hidden = true;
      }

      return;
    }

    const {
      error
    } = await supabaseClient.auth.resetPasswordForEmail(
      email,
      {
        redirectTo: SITE_URL + "/"
      }
    );

    if (error) throw error;

    if (recoveryEmailStep) {
      recoveryEmailStep.hidden = true;
    }

    if (recoveryOtpStep) {
      recoveryOtpStep.hidden = false;
    }

    if (recoveryPasswordStep) {
      recoveryPasswordStep.hidden = true;
    }

    if (recoveryOtp) {
      recoveryOtp.value = "";
      recoveryOtp.maxLength = 6;
      recoveryOtp.minLength = 6;
      recoveryOtp.focus();
    }

    showMessage(
      recoveryMessage,
      "Reset code sent. Please check your inbox."
    );

  } catch (error) {
    console.error(
      "Recovery OTP error:",
      error
    );

    showMessage(
      recoveryMessage,
      getSupabaseError(error)
    );

  } finally {
    setButton(
      sendRecoveryOtpBtn,
      false,
      "Send OTP →"
    );

    setButton(
      resendRecoveryOtpBtn,
      false,
      "Resend OTP"
    );
  }
}

if (sendRecoveryOtpBtn) {
  sendRecoveryOtpBtn.addEventListener(
    "click",
    sendPasswordRecoveryOtp
  );
}

if (resendRecoveryOtpBtn) {
  resendRecoveryOtpBtn.addEventListener(
    "click",
    sendPasswordRecoveryOtp
  );
}

/* 22. VERIFY PASSWORD RECOVERY OTP */

if (verifyRecoveryOtpBtn) {
  verifyRecoveryOtpBtn.addEventListener(
    "click",
    async function () {
      if (!recoveryOtp || !recoveryMessage) {
        return;
      }

      const token = recoveryOtp.value.trim();

      if (!/^[0-9]{6}$/.test(token)) {
        showMessage(
          recoveryMessage,
          "Please enter a valid 6-digit OTP."
        );

        recoveryOtp.focus();
        return;
      }

      setButton(
        verifyRecoveryOtpBtn,
        true,
        "Verifying..."
      );

      showMessage(
        recoveryMessage,
        "Verifying your OTP..."
      );

      isPasswordRecoveryFlow = true;

      try {
        requireSupabase();

        const {
          data,
          error
        } = await supabaseClient.auth.verifyOtp({
          email: recoveryEmailValue,
          token,
          type: "recovery"
        });

        if (error) throw error;

        if (!data.session || !data.user) {
          throw new Error(
            "OTP verification failed."
          );
        }

        recoveryVerified = true;

        if (recoveryEmailStep) {
          recoveryEmailStep.hidden = true;
        }

        if (recoveryOtpStep) {
          recoveryOtpStep.hidden = true;
        }

        if (recoveryPasswordStep) {
          recoveryPasswordStep.hidden = false;
        }

        showMessage(
          recoveryMessage,
          "Email verified successfully. Create your new password."
        );

        if (recoveryNewPassword) {
          recoveryNewPassword.focus();
        }

      } catch (error) {
        console.error(
          "Recovery verification error:",
          error
        );

        isPasswordRecoveryFlow = false;

        showMessage(
          recoveryMessage,
          getSupabaseError(error)
        );

      } finally {
        setButton(
          verifyRecoveryOtpBtn,
          false,
          "Verify OTP →"
        );
      }
    }
  );
}

/* 23. UPDATE RECOVERED PASSWORD */

if (updateRecoveryPasswordBtn) {
  updateRecoveryPasswordBtn.addEventListener(
    "click",
    async function () {
      if (
        !recoveryNewPassword ||
        !recoveryConfirmPassword
      ) {
        return;
      }

      if (!recoveryVerified) {
        showMessage(
          recoveryMessage,
          "Please verify your email OTP first."
        );

        return;
      }

      const newPassword =
        recoveryNewPassword.value;

      const confirm =
        recoveryConfirmPassword.value;

      if (!isValidPasswordLength(newPassword)) {
        showMessage(
          recoveryMessage,
          "Password must contain at least 8 characters and no more than 72 UTF-8 bytes."
        );

        recoveryNewPassword.focus();
        return;
      }

      if (newPassword !== confirm) {
        showMessage(
          recoveryMessage,
          "Passwords do not match."
        );

        recoveryConfirmPassword.focus();
        return;
      }

      setButton(
        updateRecoveryPasswordBtn,
        true,
        "Updating Password..."
      );

      showMessage(
        recoveryMessage,
        "Updating your password securely..."
      );

      try {
        requireSupabase();

        const {
          error
        } = await supabaseClient.auth.updateUser({
          password: newPassword
        });

        if (error) throw error;

        recoveryVerified = false;
        isPasswordRecoveryFlow = false;

        recoveryForm.reset();
        recoveryForm.hidden = true;

        if (accountTabs) {
          accountTabs.hidden = false;
          accountTabs.style.display = "";
        }

        showAccountTab("login");

        showMessage(
          loginMessage,
          "Your password has been updated successfully. Please log in with your new password."
        );

        await supabaseClient.auth.signOut();

      } catch (error) {
        console.error(
          "Password update error:",
          error
        );

        showMessage(
          recoveryMessage,
          getSupabaseError(error)
        );

      } finally {
        setButton(
          updateRecoveryPasswordBtn,
          false,
          "Update Password →"
        );
      }
    }
  );
}

/* 24. BACK TO LOGIN FROM RECOVERY */

if (backToLoginBtn) {
  backToLoginBtn.addEventListener(
    "click",
    async function () {
      if (recoveryVerified) {
        recoveryVerified = false;
        isPasswordRecoveryFlow = false;

        try {
          requireSupabase();

          await supabaseClient.auth.signOut();

        } catch (error) {
          console.warn(
            "Recovery cancellation warning:",
            error
          );
        }
      }

      recoveryEmailValue = "";

      if (recoveryForm) {
        recoveryForm.reset();
        recoveryForm.hidden = true;
      }

      if (recoveryEmailStep) {
        recoveryEmailStep.hidden = false;
      }

      if (recoveryOtpStep) {
        recoveryOtpStep.hidden = true;
      }

      if (recoveryPasswordStep) {
        recoveryPasswordStep.hidden = true;
      }

      showMessage(recoveryMessage, "");

      showAccountTab("login");
    }
  );
}

/* 25. CUSTOMER LOGOUT - BOTH BUTTONS */

async function logoutCustomer(button) {
  if (!button) return;

  const originalText =
    button.textContent.trim() || "Logout";

  setButton(
    button,
    true,
    "Logging Out..."
  );

  showMessage(logoutMessage, "");

  try {
    requireSupabase();

    const {
      error
    } = await supabaseClient.auth.signOut();

    if (error) throw error;

    renderAccount(null);

    console.log(
      "NOVA WEB: Customer logged out."
    );

  } catch (error) {
    console.error("Logout error:", error);

    showMessage(
      logoutMessage,
      getSupabaseError(error)
    );

  } finally {
    setButton(
      button,
      false,
      originalText
    );
  }
}

if (logoutBtn) {
  logoutBtn.addEventListener(
    "click",
    function () {
      logoutCustomer(logoutBtn);
    }
  );
}

if (siteLogoutBtn) {
  siteLogoutBtn.addEventListener(
    "click",
    function () {
      logoutCustomer(siteLogoutBtn);
    }
  );
}

/* 26. RESTORE EXISTING SESSION */

async function restoreCustomerSession() {
  if (!supabaseClient) {
    renderAccount(null);
    return;
  }

  try {
    const {
      data,
      error
    } = await supabaseClient.auth.getSession();

    if (error) throw error;

    renderAccount(
      data.session?.user || null
    );

  } catch (error) {
    console.error(
      "Session restore error:",
      error
    );

    renderAccount(null);
  }
}

restoreCustomerSession();

/* 27. AUTH STATE LISTENER */

function handleAuthStateChange(event, session) {
  if (
    event === "PASSWORD_RECOVERY" ||
    isPasswordRecoveryFlow ||
    isSignupCompletionFlow
  ) {
    console.log(
      "NOVA WEB: Authentication flow in progress."
    );

    return;
  }

  renderAccount(
    session?.user || null
  );

  console.log(
    "NOVA WEB Auth Event:",
    event
  );
}

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange(
    handleAuthStateChange
  );
}

/* 28. AUTOMATIC FOOTER YEAR */

const year = document.getElementById("year");

if (year) {
  year.textContent = String(
    new Date().getFullYear()
  );
}

/* 29. BACK TO TOP */

const backTop = document.getElementById("backTop");

if (backTop) {
  window.addEventListener(
    "scroll",
    function () {
      backTop.classList.toggle(
        "visible",
        window.scrollY > 400
      );
    }
  );

  backTop.addEventListener(
    "click",
    function () {
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    }
  );
}

console.log(
  "NOVA WEB: All frontend scripts loaded."
);
