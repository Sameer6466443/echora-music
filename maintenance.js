
/* =====================================================
   ECHORA — SAFE MAINTENANCE SYSTEM
   Version: 4
   Does not hide the page while checking Supabase.
   ===================================================== */

(function () {
  "use strict";

  var SUPABASE_URL =
    "https://caqhlbidqqlksetyhnnm.supabase.co";

  var SUPABASE_KEY =
    "sb_publishable_06AKPI3zLCpQL-8rseGJ_A_ntwHbS4H";

  var OWNER_EMAIL = "sameerking91220@gmail.com";
  var SETTINGS_URL =
    SUPABASE_URL +
    "/rest/v1/echora_site_settings" +
    "?select=maintenance_enabled&id=eq.1";

  var path = (window.location.pathname || "/").toLowerCase();

  // Never block the homepage or Owner Studio.
  if (
    path === "/" ||
    path.endsWith("/index.html") ||
    path.endsWith("/owner.html")
  ) {
    return;
  }

  var overlay = null;
  var lastKnownState = false;
  var checking = false;
  var requestController = null;

  // Keep the page visible at all times.
  var style = document.createElement("style");

  style.textContent = `
    #echora-maintenance-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      overflow-y: auto;
      background: #080808;
      color: #f5f5f5;
      font-family: Arial, Helvetica, sans-serif;
      text-align: center;
      box-sizing: border-box;
    }

    #echora-maintenance-overlay * {
      box-sizing: border-box;
    }

    #echora-maintenance-overlay .echora-panel {
      width: 100%;
      max-width: 460px;
      padding: 38px 24px;
      border: 1px solid #303030;
      border-radius: 22px;
      background: #101010;
    }

    #echora-maintenance-overlay .echora-mark {
      margin-bottom: 28px;
      font-size: 13px;
      letter-spacing: 7px;
      font-weight: 700;
    }

    #echora-maintenance-overlay .echora-symbol {
      margin-bottom: 22px;
      color: #b7b7b7;
      font-size: 34px;
    }

    #echora-maintenance-overlay h1 {
      margin: 0 0 14px;
      font-size: clamp(28px, 7vw, 42px);
      line-height: 1.15;
      letter-spacing: -1px;
    }

    #echora-maintenance-overlay p {
      margin: 0 auto;
      max-width: 330px;
      color: #b0b0b0;
      font-size: 15px;
      line-height: 1.8;
    }

    #echora-maintenance-overlay .echora-status {
      margin-top: 28px;
      color: #d6d6d6;
      font-size: 10px;
      letter-spacing: 3px;
    }
  `;

  (document.head || document.documentElement).appendChild(style);

  function isOwnerOnThisDevice() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        var value = localStorage.getItem(key);

        if (!value) continue;

        // Look for an authenticated owner email in saved session data.
        if (
          value.toLowerCase().indexOf(OWNER_EMAIL.toLowerCase()) !== -1
        ) {
          try {
            var parsed = JSON.parse(value);

            if (containsOwnerEmail(parsed)) {
              return true;
            }
          } catch (e) {
            // Ignore plain text or unrelated storage values.
          }
        }
      }
    } catch (e) {
      // Storage can be unavailable in some browser modes.
    }

    return false;
  }

  function containsOwnerEmail(value) {
    if (!value) return false;

    if (typeof value === "string") {
      try {
        return containsOwnerEmail(JSON.parse(value));
      } catch (e) {
        return value.toLowerCase() === OWNER_EMAIL.toLowerCase();
      }
    }

    if (Array.isArray(value)) {
      return value.some(containsOwnerEmail);
    }

    if (typeof value === "object") {
      if (
        typeof value.email === "string" &&
        value.email.toLowerCase() === OWNER_EMAIL.toLowerCase()
      ) {
        return true;
      }

      return Object.keys(value).some(function (key) {
        return containsOwnerEmail(value[key]);
      });
    }

    return false;
  }

  function showMaintenance() {
    if (!document.body) {
      document.addEventListener(
        "DOMContentLoaded",
        showMaintenance,
        { once: true }
      );
      return;
    }

    if (document.getElementById("echora-maintenance-overlay")) {
      return;
    }

    overlay = document.createElement("div");
    overlay.id = "echora-maintenance-overlay";

    overlay.innerHTML = `
      <div class="echora-panel">
        <div class="echora-mark">ECHORA</div>
        <div class="echora-symbol" aria-hidden="true">♪</div>
        <h1>We'll be back soon.</h1>
        <p>
          We're tuning things behind the scenes to make your
          ECHORA experience even better. Your music world
          will be back shortly.
        </p>
        <div class="echora-status">A LITTLE PAUSE. MORE MUSIC SOON.</div>
      </div>
    `;

    document.body.appendChild(overlay);
    document.title = "ECHORA — Back Soon";
  }

  function hideMaintenance() {
    var existing = document.getElementById(
      "echora-maintenance-overlay"
    );

    if (existing) {
      existing.remove();
    }

    overlay = null;
  }

  async function checkMaintenance() {
    if (checking) return;
    checking = true;

    try {
      if (isOwnerOnThisDevice()) {
        lastKnownState = false;
        hideMaintenance();
        return;
      }

      if (requestController) {
        requestController.abort();
      }

      requestController = new AbortController();

      var timeout = window.setTimeout(function () {
        requestController.abort();
      }, 6000);

      try {
        var response = await fetch(SETTINGS_URL, {
          method: "GET",
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: "Bearer " + SUPABASE_KEY,
            Accept: "application/json"
          },
          cache: "no-store",
          signal: requestController.signal
        });

        if (!response.ok) {
          throw new Error(
            "Maintenance settings request failed: " +
            response.status
          );
        }

        var rows = await response.json();

        if (!Array.isArray(rows) || rows.length === 0) {
          throw new Error("Maintenance settings row was not found.");
        }

        lastKnownState =
          rows[0].maintenance_enabled === true;

        if (lastKnownState) {
          showMaintenance();
        } else {
          hideMaintenance();
        }
      } finally {
        window.clearTimeout(timeout);
      }
    } catch (error) {
      // A failed check must never blank the website.
      console.warn(
        "ECHORA maintenance check failed; keeping the page available.",
        error
      );

      // Preserve an already displayed maintenance screen only
      // if maintenance was previously confirmed as enabled.
      if (!lastKnownState) {
        hideMaintenance();
      }
    } finally {
      checking = false;
    }
  }

  // Check immediately and recheck periodically.
  checkMaintenance();

  window.setInterval(checkMaintenance, 15000);
})();
