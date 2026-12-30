/* ECHORA — Premium Smart Maintenance System */

(function () {
  "use strict";

  var SUPABASE_URL = "https://caqhlbidqqlksetyhnnm.supabase.co";
  var SUPABASE_KEY = "sb_publishable_06AKPI3zLCpQL-8rseGJ_A_ntwHbS4H";
  var OWNER_EMAIL = "sameerking91220@gmail.com";

  var path = (window.location.pathname || "").toLowerCase();

  // Never block the homepage.
  if (
    path === "/" ||
    path.endsWith("/") ||
    path.endsWith("/index.html")
  ) {
    return;
  }

  // Never block Owner Studio.
  if (path.endsWith("/owner.html")) return;

  var checkedSuccessfully = false;
  var maintenanceActive = false;
  var checking = false;
  var client = null;

  // Prevent visitors from briefly seeing the page before
  // the initial maintenance check completes.
  var style = document.createElement("style");

  style.textContent = `
    html.echora-maintenance-check body {
      visibility: hidden !important;
    }

    #echora-maintenance-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      overflow-y: auto;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px 22px;
      box-sizing: border-box;
      isolation: isolate;
      color: #f5f5f5;
      background:
        radial-gradient(
          ellipse at 50% 38%,
          rgba(255,255,255,.075) 0%,
          rgba(255,255,255,.018) 32%,
          transparent 68%
        ),
        #080808;
      font-family:
        Inter, -apple-system, BlinkMacSystemFont,
        "Segoe UI", sans-serif;
      text-align: center;
      animation: echora-screen-in .7s ease both;
      -webkit-font-smoothing: antialiased;
    }

    #echora-maintenance-overlay *,
    #echora-maintenance-overlay *::before,
    #echora-maintenance-overlay *::after {
      box-sizing: border-box;
    }

    #echora-maintenance-overlay::before {
      content: "";
      position: absolute;
      inset: 14px;
      border: 1px solid rgba(255,255,255,.075);
      border-radius: 3px;
      pointer-events: none;
    }

    #echora-maintenance-overlay .echora-shell {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 540px;
      margin: auto;
      padding: 24px 0;
    }

    #echora-maintenance-overlay .echora-brand {
      margin-bottom: 49px;
    }

    #echora-maintenance-overlay .echora-logo {
      display: inline-block;
      font-size: 24px;
      line-height: 1;
      font-weight: 800;
      letter-spacing: 9px;
      padding-left: 9px;
    }

    #echora-maintenance-overlay .echora-brand-line {
      width: 32px;
      height: 1px;
      margin: 15px auto 0;
      background: #eee;
      opacity: .65;
    }

    #echora-maintenance-overlay .echora-status {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      padding: 10px 13px;
      border: 1px solid rgba(255,255,255,.13);
      border-radius: 100px;
      background: rgba(255,255,255,.035);
      color: #c7c7c7;
      font-size: 9px;
      line-height: 1;
      letter-spacing: 2.2px;
      font-weight: 600;
    }

    #echora-maintenance-overlay .echora-status-dot {
      width: 6px;
      height: 6px;
      flex: 0 0 6px;
      border-radius: 50%;
      background: #f1f1f1;
      box-shadow: 0 0 12px rgba(255,255,255,.5);
      animation: echora-dot-pulse 2s ease-in-out infinite;
    }

    #echora-maintenance-overlay .echora-wave {
      height: 65px;
      margin: 36px auto 30px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
    }

    #echora-maintenance-overlay .echora-wave span {
      display: block;
      width: 3px;
      height: var(--bar-height);
      max-height: 60px;
      border-radius: 5px;
      background: linear-gradient(
        180deg,
        #fff 0%,
        #8b8b8b 100%
      );
      transform-origin: center;
      opacity: .88;
      animation:
        echora-wave-motion var(--bar-speed) ease-in-out
        infinite alternate;
      animation-delay: var(--bar-delay);
    }

    #echora-maintenance-overlay .echora-eyebrow {
      margin: 0 0 16px;
      color: #888;
      font-size: 10px;
      line-height: 1.7;
      font-weight: 600;
      letter-spacing: 3.5px;
    }

    #echora-maintenance-overlay .echora-heading {
      margin: 0;
      color: #fafafa;
      font-family:
        "Helvetica Neue", Helvetica, Arial, sans-serif;
      font-size: clamp(39px, 8.5vw, 65px);
      font-weight: 600;
      line-height: 1.04;
      letter-spacing: -2.8px;
    }

    #echora-maintenance-overlay .echora-heading span {
      display: block;
      color: #777;
      font-weight: 400;
      margin-top: 5px;
    }

    #echora-maintenance-overlay .echora-description {
      max-width: 390px;
      margin: 24px auto 0;
      color: #a2a2a2;
      font-size: 14px;
      line-height: 1.95;
      font-weight: 400;
    }

    #echora-maintenance-overlay .echora-divider {
      width: 38px;
      height: 1px;
      margin: 32px auto;
      background: #5b5b5b;
    }

    #echora-maintenance-overlay .echora-note {
      margin: 0;
      color: #777;
      font-size: 11px;
      line-height: 1.9;
      letter-spacing: .25px;
    }

    #echora-maintenance-overlay .echora-footer {
      margin-top: 51px;
      padding-top: 20px;
      border-top: 1px solid rgba(255,255,255,.09);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      color: #666;
      font-size: 9px;
      line-height: 1.7;
      letter-spacing: 1.6px;
    }

    #echora-maintenance-overlay .echora-footer-brand {
      color: #b7b7b7;
      font-weight: 700;
      letter-spacing: 2px;
    }

    @keyframes echora-screen-in {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes echora-dot-pulse {
      0%, 100% {
        opacity: .5;
        box-shadow: 0 0 4px rgba(255,255,255,.2);
      }
      50% {
        opacity: 1;
        box-shadow: 0 0 13px rgba(255,255,255,.65);
      }
    }

    @keyframes echora-wave-motion {
      from {
        transform: scaleY(.35);
        opacity: .45;
      }
      to {
        transform: scaleY(1);
        opacity: 1;
      }
    }

    @media (max-width: 480px) {
      #echora-maintenance-overlay {
        padding: 27px 22px;
      }

      #echora-maintenance-overlay::before {
        inset: 10px;
      }

      #echora-maintenance-overlay .echora-shell {
        padding: 20px 0;
      }

      #echora-maintenance-overlay .echora-brand {
        margin-bottom: 39px;
      }

      #echora-maintenance-overlay .echora-logo {
        font-size: 22px;
        letter-spacing: 8px;
        padding-left: 8px;
      }

      #echora-maintenance-overlay .echora-wave {
        margin-top: 30px;
        margin-bottom: 28px;
        gap: 4px;
      }

      #echora-maintenance-overlay .echora-heading {
        font-size: clamp(37px, 10vw, 49px);
        letter-spacing: -1.8px;
      }

      #echora-maintenance-overlay .echora-description {
        max-width: 320px;
        font-size: 13px;
        line-height: 1.9;
      }

      #echora-maintenance-overlay .echora-footer {
        margin-top: 39px;
        font-size: 8px;
        letter-spacing: 1px;
      }
    }

    @media (max-height: 700px) {
      #echora-maintenance-overlay .echora-brand {
        margin-bottom: 24px;
      }

      #echora-maintenance-overlay .echora-wave {
        height: 48px;
        margin-top: 20px;
        margin-bottom: 20px;
      }

      #echora-maintenance-overlay .echora-divider {
        margin: 22px auto;
      }

      #echora-maintenance-overlay .echora-footer {
        margin-top: 30px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      #echora-maintenance-overlay,
      #echora-maintenance-overlay .echora-status-dot,
      #echora-maintenance-overlay .echora-wave span {
        animation: none !important;
      }
    }
  `;

  document.head.appendChild(style);

  document.documentElement.classList.add(
    "echora-maintenance-check"
  );

  function revealSite() {
    document.documentElement.classList.remove(
      "echora-maintenance-check"
    );
  }

  function showMaintenance() {
    function render() {
      if (
        document.getElementById(
          "echora-maintenance-overlay"
        )
      ) {
        return;
      }

      var overlay = document.createElement("div");
      overlay.id = "echora-maintenance-overlay";

      overlay.setAttribute("role", "status");
      overlay.setAttribute("aria-live", "polite");

      var bars = "";
      var heights = [
        12, 20, 32, 18, 39, 25, 48, 31, 18, 42,
        55, 28, 39, 18, 46, 32, 58, 24, 40, 16,
        33, 49, 22, 38, 14
      ];

      for (var i = 0; i < heights.length; i++) {
        bars +=
          '<span style="' +
          "--bar-height:" + heights[i] + "px;" +
          "--bar-speed:" + (0.45 + (i % 5) * 0.13) + "s;" +
          "--bar-delay:-" + (i % 7) * 0.16 + "s;" +
          '"></span>';
      }

      overlay.innerHTML = `
        <main class="echora-shell">

          <header class="echora-brand">
            <div class="echora-logo">ECHORA</div>
            <div class="echora-brand-line"></div>
          </header>

          <div class="echora-status">
            <span class="echora-status-dot"></span>
            <span>SYSTEM UNDER MAINTENANCE</span>
          </div>

          <div
            class="echora-wave"
            aria-hidden="true"
          >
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
            <span class="echora-footer-brand">
              ECHORA
            </span>
            <span>YOUR WORLD. YOUR SOUND.</span>
          </footer>

        </main>
      `;

      document.body.appendChild(overlay);
      document.title = "ECHORA — Back Soon";
    }

    if (document.body) {
      render();
    } else {
      document.addEventListener(
        "DOMContentLoaded",
        render,
        { once: true }
      );
    }
  }

  function hideMaintenance() {
    var overlay = document.getElementById(
      "echora-maintenance-overlay"
    );

    if (overlay) overlay.remove();

    document.title = document.title.replace(
      "ECHORA — Back Soon",
      "ECHORA"
    );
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
      script.onerror = reject;

      document.head.appendChild(script);
    });
  }

  async function checkMaintenance() {
    if (checking) return;

    checking = true;

    try {
      if (!client) {
        await loadSupabaseLibrary();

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

      var sessionResult = await client.auth.getSession();

      var user =
        sessionResult &&
        sessionResult.data &&
        sessionResult.data.session
          ? sessionResult.data.session.user
          : null;

      // Owner can access the website during maintenance.
      if (
        user &&
        String(user.email || "").toLowerCase() ===
          OWNER_EMAIL.toLowerCase()
      ) {
        maintenanceActive = false;
        checkedSuccessfully = true;

        hideMaintenance();
        revealSite();

        return;
      }

      var result = await client
        .from("echora_site_settings")
        .select("maintenance_enabled")
        .eq("id", 1)
        .single();

      if (result.error) throw result.error;

      maintenanceActive =
        result.data &&
        result.data.maintenance_enabled === true;

      checkedSuccessfully = true;

      if (maintenanceActive) {
        showMaintenance();
      } else {
        hideMaintenance();
      }

      revealSite();

    } catch (error) {
      console.warn(
        "ECHORA maintenance check unavailable.",
        error
      );

      // First failed check: keep the website accessible.
      // Later errors preserve the last known state.
      if (!checkedSuccessfully) {
        revealSite();
      }

    } finally {
      checking = false;
    }
  }

  // Initial check.
  checkMaintenance();

  // Check for maintenance ON/OFF changes every four seconds.
  window.setInterval(function () {
    checkMaintenance();
  }, 4000);

})();
