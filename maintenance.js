/* ECHORA — Safe Premium Maintenance System */

(function () {
  "use strict";

  var SUPABASE_URL =
    "https://caqhlbidqqlksetyhnnm.supabase.co";

  var SUPABASE_KEY =
    "sb_publishable_06AKPI3zLCpQL-8rseGJ_A_ntwHbS4H";

  var OWNER_EMAIL = "sameerking91220@gmail.com";

  var path = (window.location.pathname || "").toLowerCase();

  // Never interfere with the homepage.
  if (
    path === "/" ||
    path.endsWith("/") ||
    path.endsWith("/index.html")
  ) {
    return;
  }

  // Keep Owner Studio accessible.
  if (path.endsWith("/owner.html")) {
    return;
  }

  var client = null;
  var checking = false;
  var checkedSuccessfully = false;
  var lastMaintenanceState = false;

  // IMPORTANT:
  // This version NEVER hides the website body.
  // If Supabase fails, the website remains visible.

  var style = document.createElement("style");

  style.textContent = `
    #echora-maintenance-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      overflow-y: auto;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 28px 22px;
      background:
        radial-gradient(
          ellipse at 50% 35%,
          rgba(255,255,255,.09),
          transparent 65%
        ),
        #080808;
      color: #f5f5f5;
      font-family: Inter, -apple-system,
        BlinkMacSystemFont, "Segoe UI", sans-serif;
      text-align: center;
      box-sizing: border-box;
      animation: echoraFade .6s ease both;
      -webkit-font-smoothing: antialiased;
    }

    #echora-maintenance-overlay * {
      box-sizing: border-box;
    }

    #echora-maintenance-overlay::before {
      content: "";
      position: absolute;
      inset: 12px;
      border: 1px solid rgba(255,255,255,.1);
      pointer-events: none;
    }

    .echora-shell {
      position: relative;
      width: 100%;
      max-width: 540px;
      margin: auto;
      padding: 20px 0;
    }

    .echora-brand {
      margin-bottom: 38px;
    }

    .echora-logo {
      font-size: 24px;
      font-weight: 800;
      letter-spacing: 9px;
      padding-left: 9px;
    }

    .echora-line {
      width: 32px;
      height: 1px;
      margin: 15px auto 0;
      background: #eee;
    }

    .echora-status {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 11px 14px;
      border: 1px solid #333;
      border-radius: 50px;
      color: #bbb;
      font-size: 9px;
      letter-spacing: 2px;
    }

    .echora-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #fff;
      animation: echoraPulse 1.8s infinite;
    }

    .echora-wave {
      height: 62px;
      margin: 30px auto;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
    }

    .echora-wave span {
      width: 3px;
      height: var(--h);
      border-radius: 4px;
      background: linear-gradient(#fff, #777);
      animation: echoraWave var(--speed) ease-in-out
        var(--delay) infinite alternate;
    }

    .echora-eyebrow {
      margin: 0 0 17px;
      color: #888;
      font-size: 10px;
      letter-spacing: 2.5px;
      line-height: 1.8;
    }

    .echora-heading {
      margin: 0;
      font-family: "Helvetica Neue", Arial, sans-serif;
      font-size: clamp(38px, 8vw, 64px);
      font-weight: 600;
      line-height: 1.08;
      letter-spacing: -2px;
    }

    .echora-heading span {
      display: block;
      margin-top: 5px;
      color: #777;
      font-weight: 400;
    }

    .echora-description {
      max-width: 390px;
      margin: 23px auto 0;
      color: #aaa;
      font-size: 14px;
      line-height: 1.9;
    }

    .echora-divider {
      width: 38px;
      height: 1px;
      margin: 28px auto;
      background: #555;
    }

    .echora-note {
      color: #888;
      font-size: 11px;
      line-height: 1.9;
    }

    .echora-footer {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      margin-top: 40px;
      padding-top: 19px;
      border-top: 1px solid #242424;
      color: #666;
      font-size: 9px;
      letter-spacing: 1.5px;
    }

    .echora-footer strong {
      color: #ccc;
      letter-spacing: 2px;
    }

    @keyframes echoraFade {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes echoraPulse {
      0%, 100% { opacity: .4; }
      50% { opacity: 1; }
    }

    @keyframes echoraWave {
      from {
        transform: scaleY(.35);
        opacity: .5;
      }
      to {
        transform: scaleY(1);
        opacity: 1;
      }
    }

    @media (max-width: 480px) {
      .echora-logo {
        font-size: 22px;
        letter-spacing: 8px;
      }

      .echora-heading {
        font-size: clamp(36px, 9.5vw, 48px);
        letter-spacing: -1.5px;
      }

      .echora-description {
        font-size: 13px;
      }

      .echora-footer {
        font-size: 8px;
        letter-spacing: 1px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      #echora-maintenance-overlay,
      .echora-dot,
      .echora-wave span {
        animation: none !important;
      }
    }
  `;

  (document.head || document.documentElement)
    .appendChild(style);

  function showMaintenance() {
    if (!document.body) {
      document.addEventListener(
        "DOMContentLoaded",
        showMaintenance,
        { once: true }
      );
      return;
    }

    if (
      document.getElementById(
        "echora-maintenance-overlay"
      )
    ) {
      return;
    }

    var heights = [
      12, 20, 32, 18, 39, 25, 48, 31, 18, 42,
      55, 28, 39, 18, 46, 32, 58, 24, 40, 16,
      33, 49, 22, 38, 14
    ];

    var bars = "";

    for (var i = 0; i < heights.length; i++) {
      bars +=
        '<span style="' +
        "--h:" + heights[i] + "px;" +
        "--speed:" + (0.5 + (i % 5) * 0.12) + "s;" +
        "--delay:-" + (i % 7) * 0.15 + "s;" +
        '"></span>';
    }

    var overlay = document.createElement("div");

    overlay.id = "echora-maintenance-overlay";

    overlay.innerHTML = `
      <main class="echora-shell">

        <header class="echora-brand">
          <div class="echora-logo">ECHORA</div>
          <div class="echora-line"></div>
        </header>

        <div class="echora-status">
          <span class="echora-dot"></span>
          <span>SYSTEM UNDER MAINTENANCE</span>
        </div>

        <div class="echora-wave" aria-hidden="true">
          ${bars}
        </div>

        <p class="echora-eyebrow">
          A LITTLE PAUSE. A BETTER EXPERIENCE.
        </p>

        <h1 class="echora-heading">
          We'll be back
          <span>in a little while.</span>
        </h1>

        <p class="echora-description">
          We're fine-tuning your world of sound.
          ECHORA is taking a short pause while we
          make things even better.
        </p>

        <div class="echora-divider"></div>

        <p class="echora-note">
          Your music is worth the wait.
          <br>
          Thank you for being part of ECHORA.
        </p>

        <footer class="echora-footer">
          <strong>ECHORA</strong>
          <span>YOUR WORLD. YOUR SOUND.</span>
        </footer>

      </main>
    `;

    document.body.appendChild(overlay);
    document.title = "ECHORA — Back Soon";
  }

  function hideMaintenance() {
    var overlay = document.getElementById(
      "echora-maintenance-overlay"
    );

    if (overlay) {
      overlay.remove();
    }

    if (
      document.title === "ECHORA — Back Soon"
    ) {
      document.title = "ECHORA";
    }
  }

  function loadSupabaseLibrary() {
    return new Promise(function (resolve, reject) {
      if (
        window.supabase &&
        typeof window.supabase.createClient === "function"
      ) {
        resolve();
        return;
      }

      var script = document.createElement("script");

      script.src =
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

      script.onload = resolve;

      script.onerror = function () {
        reject(new Error("Could not load Supabase."));
      };

      document.head.appendChild(script);
    });
  }

  async function checkMaintenance() {
    if (checking) return;

    checking = true;

    try {
      if (!client) {
        // Stop a stalled library download from blocking checks.
        await Promise.race([
          loadSupabaseLibrary(),

          new Promise(function (_, reject) {
            window.setTimeout(function () {
              reject(new Error("Supabase loading timed out."));
            }, 7000);
          })
        ]);

        client = window.supabase.createClient(
          SUPABASE_URL,
          SUPABASE_KEY,
          {
            auth: {
              persistSession: true,
              autoRefreshToken: false,
              detectSessionInUrl: false
            }
          }
        );
      }

      var sessionResult = await Promise.race([
        client.auth.getSession(),

        new Promise(function (_, reject) {
          window.setTimeout(function () {
            reject(new Error("Session check timed out."));
          }, 7000);
        })
      ]);

      var user =
        sessionResult &&
        sessionResult.data &&
        sessionResult.data.session
          ? sessionResult.data.session.user
          : null;

      if (
        user &&
        String(user.email || "").toLowerCase() ===
          OWNER_EMAIL.toLowerCase()
      ) {
        checkedSuccessfully = true;
        lastMaintenanceState = false;
        hideMaintenance();
        return;
      }

      var result = await Promise.race([
        client
          .from("echora_site_settings")
          .select("maintenance_enabled")
          .eq("id", 1)
          .single(),

        new Promise(function (_, reject) {
          window.setTimeout(function () {
            reject(new Error("Maintenance check timed out."));
          }, 7000);
        })
      ]);

      if (result.error) {
        throw result.error;
      }

      lastMaintenanceState =
        !!(
          result.data &&
          result.data.maintenance_enabled === true
        );

      checkedSuccessfully = true;

      if (lastMaintenanceState) {
        showMaintenance();
      } else {
        hideMaintenance();
      }

    } catch (error) {
      console.warn(
        "ECHORA maintenance check failed:",
        error
      );

      // Keep the website visible if the initial check fails.
      // Preserve the last known state after a successful check.
      if (!checkedSuccessfully) {
        hideMaintenance();
      }

    } finally {
      checking = false;
    }
  }

  // Check immediately, then poll every four seconds.
  checkMaintenance();

  window.setInterval(function () {
    checkMaintenance();
  }, 4000);

})();
