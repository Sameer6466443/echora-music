/* =========================================================
   ECHORA — MAINTENANCE MODE
   Premium monochrome, vinyl-inspired design.
   Fix: removes the early checking screen correctly.
   ========================================================= */

(function () {
  "use strict";

  var SUPABASE_URL =
    "https://caqhlbidqqlksetyhnnm.supabase.co";

  var SUPABASE_KEY =
    "sb_publishable_06AKPI3zLCpQL-8rseGJ_A_ntwHbS4H";

  var OWNER_EMAIL = "sameerking91220@gmail.com";

  var SETTINGS_URL =
    SUPABASE_URL +
    "/rest/v1/echora_site_settings?select=maintenance_enabled&id=eq.1";

  var path = (window.location.pathname || "/").toLowerCase();
  var originalTitle = document.title;

  // Homepage and owner dashboard are exempt.
  if (
    path === "/" ||
    path.endsWith("/") ||
    path.endsWith("/index.html") ||
    path.endsWith("/owner.html")
  ) {
    document.documentElement.classList.remove(
      "echora-maintenance-checking"
    );
    return;
  }

  var checking = false;
  var maintenanceConfirmed = false;
  var requestController = null;
  var timerId = null;

  /* ---------- DESIGN ---------- */

  var style = document.createElement("style");

  style.textContent = `
    #echora-maintenance-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow-y: auto;
      padding: 26px;
      background: #080808;
      color: #f5f5f5;
      font-family: "DM Sans", Arial, Helvetica, sans-serif;
      text-align: left;
      box-sizing: border-box;
      animation: echoraMaintenanceIn .35s ease both;
    }

    #echora-maintenance-overlay * {
      box-sizing: border-box;
    }

    #echora-maintenance-overlay .em-wrap {
      width: 100%;
      max-width: 1000px;
      border: 1px solid rgba(255,255,255,.14);
      display: grid;
      grid-template-columns: 1fr 1fr;
      min-height: 420px;
      background: #0b0b0b;
    }

    #echora-maintenance-overlay .em-art {
      min-height: 320px;
      display: grid;
      place-items: center;
      position: relative;
      overflow: hidden;
      background:
        radial-gradient(
          circle at 50% 45%,
          #282828 0,
          #141414 38%,
          #080808 75%
        );
      border-right: 1px solid rgba(255,255,255,.12);
    }

    #echora-maintenance-overlay .em-disc {
      width: clamp(150px, 24vw, 230px);
      aspect-ratio: 1;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background:
        repeating-radial-gradient(
          circle,
          #111 0 4px,
          #252525 5px 6px
        );
      border: 1px solid #555;
      box-shadow: 0 0 70px rgba(255,255,255,.08);
      animation: emSpin 18s linear infinite;
    }

    #echora-maintenance-overlay .em-label {
      width: 29%;
      aspect-ratio: 1;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: #e8e8e8;
      color: #090909;
      font-size: clamp(18px, 3vw, 28px);
      font-weight: 900;
      letter-spacing: -2px;
    }

    #echora-maintenance-overlay .em-copy {
      padding: clamp(28px, 5vw, 58px);
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    #echora-maintenance-overlay .em-brand {
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 5px;
      margin-bottom: 46px;
    }

    #echora-maintenance-overlay .em-eyebrow {
      color: #8b8b8b;
      font-family: "DM Mono", monospace;
      font-size: 10px;
      letter-spacing: 2.5px;
      margin-bottom: 18px;
    }

    #echora-maintenance-overlay h1 {
      margin: 0 0 18px;
      font-size: clamp(32px, 4.3vw, 54px);
      line-height: 1.02;
      letter-spacing: -2.5px;
      font-weight: 800;
    }

    #echora-maintenance-overlay .em-description {
      margin: 0;
      max-width: 360px;
      color: #929292;
      font-size: 14px;
      line-height: 1.85;
    }

    #echora-maintenance-overlay .em-rule {
      height: 1px;
      background: rgba(255,255,255,.14);
      margin: 32px 0 18px;
    }

    #echora-maintenance-overlay .em-status {
      display: flex;
      align-items: center;
      gap: 10px;
      color: #bdbdbd;
      font-family: "DM Mono", monospace;
      font-size: 9px;
      letter-spacing: 2px;
    }

    #echora-maintenance-overlay .em-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #bdbdbd;
      box-shadow: 0 0 12px rgba(255,255,255,.35);
    }

    @keyframes emSpin {
      to { transform: rotate(360deg); }
    }

    @keyframes echoraMaintenanceIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @media (max-width: 680px) {
      #echora-maintenance-overlay {
        padding: 16px;
      }

      #echora-maintenance-overlay .em-wrap {
        grid-template-columns: 1fr;
      }

      #echora-maintenance-overlay .em-art {
        min-height: 210px;
        border-right: 0;
        border-bottom: 1px solid rgba(255,255,255,.12);
      }

      #echora-maintenance-overlay .em-disc {
        width: 140px;
      }

      #echora-maintenance-overlay .em-copy {
        padding: 28px 24px 32px;
      }

      #echora-maintenance-overlay .em-brand {
        margin-bottom: 30px;
      }

      #echora-maintenance-overlay .em-rule {
        margin: 24px 0 16px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      #echora-maintenance-overlay,
      #echora-maintenance-overlay .em-disc {
        animation: none;
      }
    }
  `;

  (document.head || document.documentElement).appendChild(style);

  /* ---------- OWNER DETECTION ---------- */

  function ownerEmailFound(value) {
    if (!value) return false;

    if (typeof value === "string") {
      try {
        return ownerEmailFound(JSON.parse(value));
      } catch (_) {
        return value.toLowerCase() === OWNER_EMAIL.toLowerCase();
      }
    }

    if (Array.isArray(value)) {
      return value.some(ownerEmailFound);
    }

    if (typeof value === "object") {
      if (
        typeof value.email === "string" &&
        value.email.toLowerCase() === OWNER_EMAIL.toLowerCase()
      ) {
        return true;
      }

      return Object.keys(value).some(function (key) {
        return ownerEmailFound(value[key]);
      });
    }

    return false;
  }

  function isOwnerOnThisDevice() {
    try {
      // Check localStorage.
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);

        if (
          key &&
          ownerEmailFound(localStorage.getItem(key))
        ) {
          return true;
        }
      }

      // Also check sessionStorage.
      for (var j = 0; j < sessionStorage.length; j++) {
        var sessionKey = sessionStorage.key(j);

        if (
          sessionKey &&
          ownerEmailFound(sessionStorage.getItem(sessionKey))
        ) {
          return true;
        }
      }
    } catch (_) {}

    return false;
  }

  /* ---------- MAINTENANCE SCREEN ---------- */

  function showMaintenance() {
    // Always remove the temporary checking screen first.
    document.documentElement.classList.remove(
      "echora-maintenance-checking"
    );

    if (
      !document.body ||
      document.getElementById("echora-maintenance-overlay")
    ) {
      return;
    }

    var overlay = document.createElement("div");

    overlay.id = "echora-maintenance-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute(
      "aria-labelledby",
      "echora-maintenance-title"
    );

    overlay.innerHTML = `
      <div class="em-wrap">
        <div class="em-art" aria-hidden="true">
          <div class="em-disc">
            <div class="em-label">E</div>
          </div>
        </div>

        <div class="em-copy">
          <div class="em-brand">ECHORA</div>
          <div class="em-eyebrow">A SHORT INTERMISSION</div>

          <h1 id="echora-maintenance-title">
            Tuning the experience.
          </h1>

          <p class="em-description">
            We're making a few improvements behind the scenes.
            Your world of sound will be back shortly.
            Thank you for giving us a moment.
          </p>

          <div class="em-rule"></div>

          <div class="em-status">
            <span class="em-dot"></span>
            <span>MAINTENANCE IN PROGRESS</span>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    document.title = "ECHORA — A Short Intermission";
  }

  function hideMaintenance() {
    // This fixes the permanently stuck checking screen.
    document.documentElement.classList.remove(
      "echora-maintenance-checking"
    );

    var existing = document.getElementById(
      "echora-maintenance-overlay"
    );

    if (existing) {
      existing.remove();
    }

    if (
      document.title === "ECHORA — A Short Intermission"
    ) {
      document.title = originalTitle;
    }
  }

  /* ---------- CHECK SITE STATUS ---------- */

  async function checkMaintenance() {
    if (checking) return;

    checking = true;

    try {
      // Owners can bypass the visitor maintenance screen
      // when their email is detected in browser storage.
      if (isOwnerOnThisDevice()) {
        maintenanceConfirmed = false;
        hideMaintenance();
        return;
      }

      if (requestController) {
        requestController.abort();
      }

      requestController = new AbortController();

      var localController = requestController;

      timerId = window.setTimeout(function () {
        localController.abort();
      }, 6000);

      var response = await fetch(SETTINGS_URL, {
        method: "GET",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: "Bearer " + SUPABASE_KEY,
          Accept: "application/json"
        },
        cache: "no-store",
        signal: localController.signal
      });

      window.clearTimeout(timerId);
      timerId = null;

      if (!response.ok) {
        throw new Error(
          "Settings request failed: " + response.status
        );
      }

      var rows = await response.json();

      if (!Array.isArray(rows) || !rows.length) {
        throw new Error(
          "Settings row id=1 was not found."
        );
      }

      maintenanceConfirmed =
        rows[0].maintenance_enabled === true;

      if (maintenanceConfirmed) {
        showMaintenance();
      } else {
        hideMaintenance();
      }
    } catch (error) {
      if (timerId) {
        window.clearTimeout(timerId);
        timerId = null;
      }

      console.warn(
        "ECHORA maintenance status could not be checked; page remains available.",
        error
      );

      // Do not leave the temporary checking screen stuck.
      document.documentElement.classList.remove(
        "echora-maintenance-checking"
      );

      if (!maintenanceConfirmed) {
        hideMaintenance();
      }
    } finally {
      checking = false;
    }
  }

  /* ---------- START ---------- */

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      checkMaintenance,
      { once: true }
    );
  } else {
    checkMaintenance();
  }

  // Recheck the maintenance setting every 15 seconds.
  window.setInterval(checkMaintenance, 15000);

})();
