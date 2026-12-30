
/* ECHORA — Central Maintenance Gate */

(function () {
  "use strict";

  var SUPABASE_URL = "https://caqhlbidqqlksetyhnnm.supabase.co";
  var SUPABASE_KEY = "sb_publishable_06AKPI3zLCpQL-8rseGJ_A_ntwHbS4H";
  var OWNER_EMAIL = "sameerking91220@gmail.com";

  var path = (window.location.pathname || "").toLowerCase();

  // Owner Studio is never blocked.
  if (path.endsWith("/owner.html") || path === "owner.html") return;

  var style = document.createElement("style");
  style.textContent =
    "html.echora-maintenance-check body{visibility:hidden!important}";
  document.head.appendChild(style);

  document.documentElement.classList.add("echora-maintenance-check");

  function revealSite() {
    document.documentElement.classList.remove(
      "echora-maintenance-check"
    );
  }

  function showMaintenance() {
    function render() {
      revealSite();
      document.title = "ECHORA — Back Soon";

      document.body.innerHTML = `
        <main style="
          min-height:100vh;
          background:#080808;
          color:#f5f5f5;
          display:flex;
          align-items:center;
          justify-content:center;
          padding:28px;
          font-family:Arial,sans-serif;
          text-align:center;
        ">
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
        </main>
      `;
    }

    if (document.body) {
      render();
    } else {
      document.addEventListener("DOMContentLoaded", render, {
        once: true
      });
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
      script.onerror = reject;

      document.head.appendChild(script);
    });
  }

  async function checkMaintenance() {
    try {
      await loadSupabaseLibrary();

      var client = window.supabase.createClient(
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

      var sessionResult = await client.auth.getSession();

      var user =
        sessionResult &&
        sessionResult.data &&
        sessionResult.data.session
          ? sessionResult.data.session.user
          : null;

      // Owner can access the public website during maintenance.
      if (
        user &&
        String(user.email || "").toLowerCase() ===
          OWNER_EMAIL.toLowerCase()
      ) {
        revealSite();
        return;
      }

      var result = await client
        .from("echora_site_settings")
        .select("maintenance_enabled")
        .eq("id", 1)
        .single();

      if (result.error) throw result.error;

      if (
        result.data &&
        result.data.maintenance_enabled === true
      ) {
        showMaintenance();
      } else {
        revealSite();
      }

      await client.auth.stopAutoRefresh();

    } catch (error) {
      console.warn(
        "ECHORA maintenance check unavailable.",
        error
      );

      // If Supabase is unavailable, keep the website accessible.
      revealSite();
    }
  }

  checkMaintenance();

})();
