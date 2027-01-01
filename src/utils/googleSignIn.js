// src/utils/googleSignIn.js — "Continue with Google" helper (Google Identity Services)
// Client ID backend se aata hai (/api/auth/config) — Vercel par kuch set nahi karna.

var API_BASE = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL)
  ? import.meta.env.VITE_API_URL.replace(/\/$/, "")
  : "https://ayurthon-backend.onrender.com";

var GIS_SRC = "https://accounts.google.com/gsi/client";
var scriptPromise = null;
var configPromise = null;
var currentCallback = null;
var initializedFor = "";

function loadScript() {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise(function(resolve, reject) {
    if (window.google && window.google.accounts && window.google.accounts.id) { resolve(); return; }
    var s = document.createElement("script");
    s.src = GIS_SRC; s.async = true; s.defer = true;
    s.onload = function() { resolve(); };
    s.onerror = function() { scriptPromise = null; reject(new Error("Google script load nahi hua")); };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

function getGoogleClientId() {
  if (configPromise) return configPromise;
  configPromise = fetch(API_BASE + "/api/auth/config")
    .then(function(res) { return res.ok ? res.json() : {}; })
    .then(function(data) { return (data && data.google_client_id) || ""; })
    .catch(function() { configPromise = null; return ""; });
  return configPromise;
}

// Renders the Google button inside `el`. onCredential(idToken) runs after the
// student picks their Google account. Resolves true if the button was shown.
function renderGoogleButton(el, onCredential, options) {
  currentCallback = onCredential;
  return getGoogleClientId().then(function(clientId) {
    if (!clientId || !el) return false;
    return loadScript().then(function() {
      if (initializedFor !== clientId) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: function(resp) { if (currentCallback && resp && resp.credential) currentCallback(resp.credential); },
          ux_mode: "popup",
          auto_select: false,
          cancel_on_tap_outside: true
        });
        initializedFor = clientId;
      }
      var width = Math.min(400, Math.max(200, Math.floor(el.offsetWidth || 320)));
      el.innerHTML = "";
      window.google.accounts.id.renderButton(el, Object.assign({
        type: "standard", theme: "outline", size: "large",
        text: "continue_with", shape: "rectangular", logo_alignment: "left", width: width
      }, options || {}));
      return true;
    });
  }).catch(function() { return false; });
}

function googleLogin(credential) {
  return fetch(API_BASE + "/api/auth/google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ credential: credential })
  }).then(function(res) {
    return res.json().catch(function() { return {}; }).then(function(data) { return { ok: res.ok, status: res.status, data: data }; });
  }).catch(function() {
    return { ok: false, status: 0, data: { error: "Server se connect nahi ho pa raha. Thodi der baad try karo." } };
  });
}

function linkGoogle(credential, studentToken) {
  return fetch(API_BASE + "/api/auth/google/link", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-student-token": studentToken },
    body: JSON.stringify({ credential: credential })
  }).then(function(res) {
    return res.json().catch(function() { return {}; }).then(function(data) { return { ok: res.ok, status: res.status, data: data }; });
  }).catch(function() {
    return { ok: false, status: 0, data: { error: "Server se connect nahi ho pa raha." } };
  });
}

// Only allow internal redirects like "/test/abc"
function safeNext(next) {
  if (!next || typeof next !== "string") return "";
  if (next.charAt(0) !== "/" || next.charAt(1) === "/" || next.indexOf("\\") !== -1) return "";
  return next;
}

export { renderGoogleButton, getGoogleClientId, googleLogin, linkGoogle, safeNext };
