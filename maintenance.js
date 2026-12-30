
/* ECHORA — Smart Maintenance System */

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

  // Hide the page until the first maintenance check completes.
  var style = document.createElement("style");
  style.textContent = `
    html.echora-maintenance-check body {
      visibility: hidden !important;
    }

    #echora-maintenance-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      background: #080808;
      color: #f5f5f5;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 28px;
      box-sizing: border-box;
      font-family: Arial, sans-serif;
      text-align: center;
    }

    #echora-maintenance-overlay * {
      box-sizing: border-box;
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
      if (document.getElementById("echora-maintenance-overlay")) {
        return;
      }

      var overlay = document.createElement("div");
      overlay.id = "echora-maintenance-overlay";

      overlay.innerHTML = `
        <section style="width:100%;max-width:560px;">
          <div style="
            font-size:12px;
            letter-spacing:5px;
            color:#aaa;
            margin-bottom:58px;
          ">ECHORA</div>

          <div style="
            width:64px;
            height:64px;
            border:1px solid #555;
            border-radius:50%;
            margin:0 auto 34px;
            display:flex;
            align-items:center;
            justify-content:center;
            font-size:25px;
          ">✳</div>

          <div style="
            font-size:11px;
            letter-spacing:3px;
            color:#888;
            margin-bottom:18px;
          ">TEMPORARILY UNAVAILABLE</div>

          <h1 style="
            font-size:clamp(36px,8vw,58px);
            margin:0 0 20px;
            font-weight:800;
          ">We'll be back soon.</h1>

          <p style="
            color:#999;
            font-size:15px;
            line-height:1.8;
            max-width:430px;
            margin:auto;
          ">
            ECHORA is currently undergoing scheduled maintenance.
            We're making things better for you.
            Please check back soon.
          </p>

          <div style="
            margin-top:56px;
            font-size:10px;
            letter-spacing:2px;
            color:#666;
          ">YOUR WORLD. YOUR SOUND.</div>
        </section>
      `;

      document.body.appendChild(overlay);
      document.title = "ECHORA — Back Soon";
    }

    if (document.body) {
      render();
    } else {
      document.addEventListener("DOMContentLoaded", render, {
        once: true
      });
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

      // On the first failed check, keep the website accessible.
      // Later temporary errors do not change the last known status.
      if (!checkedSuccessfully) {
        revealSite();
      }

    } finally {
      checking = false;
    }
  }

  // Initial check.
  checkMaintenance();

  // Automatically detect ON/OFF changes without page refresh.
  window.setInterval(function () {
    checkMaintenance();
  }, 4000);

})();
