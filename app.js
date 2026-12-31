
const audio = document.getElementById("audioPlayer");
const fileInput = document.getElementById("fileInput");
const musicGrid = document.getElementById("musicGrid");

const searchInput = document.getElementById("searchInput");
const playButton = document.getElementById("playButton");
const progressBar = document.getElementById("progressBar");

let tracks = [];
let currentIndex = -1;
let currentFilter = "all";
let shuffleEnabled = false;
let repeatEnabled = false;
let toastTimer;

let favorites = new Set();

try {
  favorites = new Set(
    JSON.parse(localStorage.getItem("echora-favorites") || "[]")
  );
} catch {
  favorites = new Set();
}

// ==========================================
// ECHORA MEDIA SESSION
// ==========================================

function updateMediaSession() {
  if (!("mediaSession" in navigator)) return;

  const track = getCurrentTrack();

  if (!track) {
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = "none";
    return;
  }

  navigator.mediaSession.metadata = new MediaMetadata({
    title: "ECHORA",
    artist: track.name,
    album: "ECHORA"
  });

  updateMediaPosition();
}

function updateMediaPosition() {
  if (
    !("mediaSession" in navigator) ||
    typeof navigator.mediaSession.setPositionState !== "function"
  ) return;

  if (
    Number.isFinite(audio.duration) &&
    audio.duration > 0
  ) {
    try {
      navigator.mediaSession.setPositionState({
        duration: audio.duration,
        playbackRate: audio.playbackRate || 1,
        position: Math.min(audio.currentTime, audio.duration)
      });
    } catch {}
  }
}

// ==========================================
// GENERAL FUNCTIONS
// ==========================================

function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

function saveFavorites() {
  try {
    localStorage.setItem(
      "echora-favorites",
      JSON.stringify([...favorites])
    );
  } catch {
    showToast("Your browser couldn't save favourites.");
  }
}

function getCurrentTrack() {
  return tracks[currentIndex] || null;
}

function openFilePicker() {
  fileInput.click();
}

// ==========================================
// NAVIGATION
// ==========================================

document.getElementById("uploadNav").addEventListener("click", openFilePicker);
document.getElementById("headerUpload").addEventListener("click", openFilePicker);
document.getElementById("emptyUpload").addEventListener("click", openFilePicker);
document.getElementById("mobileUpload").addEventListener("click", openFilePicker);

document.getElementById("exploreButton").addEventListener("click", () => {
  document.getElementById("library").scrollIntoView({
    behavior: "smooth"
  });
});

document.getElementById("viewAllButton").addEventListener("click", () => {
  currentFilter = "all";
  updateFilters();
  renderTracks();

  document.getElementById("library").scrollIntoView({
    behavior: "smooth"
  });
});

document.getElementById("favoritesNav").addEventListener("click", () => {
  currentFilter = "favorites";
  updateFilters();
  renderTracks();

  document.getElementById("library").scrollIntoView({
    behavior: "smooth"
  });
});

searchInput.addEventListener("input", renderTracks);

// ==========================================
// KEYBOARD CONTROLS
// ==========================================

document.addEventListener("keydown", event => {
  const target = event.target;

  const typing = target instanceof HTMLElement &&
    (
      target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
    );

  if (event.key === "/" && !typing) {
    event.preventDefault();
    searchInput.focus();
  }

  if (event.code === "Space" && !typing) {
    event.preventDefault();
    togglePlayback();
  }

  if (event.key === "Escape" && document.activeElement === searchInput) {
    searchInput.value = "";
    searchInput.blur();
    renderTracks();
  }
});

// ==========================================
// FILTERS
// ==========================================

document.querySelectorAll(".filter-chip").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    updateFilters();
    renderTracks();
  });
});

function updateFilters() {
  document.querySelectorAll(".filter-chip").forEach(button => {
    const selected = button.dataset.filter === currentFilter;

    button.classList.toggle("selected", selected);

    button.setAttribute(
      "aria-pressed",
      String(selected)
    );
  });
}

// ==========================================
// UPLOAD MUSIC
// ==========================================

fileInput.addEventListener("change", event => {
  const files = [...event.target.files].filter(file =>
    file.type.startsWith("audio/")
  );

  if (!files.length) {
    if (event.target.files.length) {
      showToast("Please choose supported audio files.");
    }
    return;
  }

  let added = 0;

  for (const file of files) {
    const duplicate = tracks.some(track =>
      track.name === file.name &&
      track.fileSize === file.size &&
      track.lastModified === file.lastModified
    );

    if (duplicate) continue;

    const track = {
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,

      name: file.name.replace(/\.[^/.]+$/, ""),
      artist: "Your device",
      file,
      fileSize: file.size,
      lastModified: file.lastModified,
      url: URL.createObjectURL(file)
    };

    tracks.push(track);
    added++;
  }

  renderTracks();

  if (added) {
    showToast(
      `${added} song${added === 1 ? "" : "s"} added to ECHORA.`
    );

    if (currentIndex === -1) {
      loadTrack(0, false);
    }
  } else {
    showToast("Those songs are already in your library.");
  }

  fileInput.value = "";
});

// ==========================================
// GET VISIBLE TRACKS
// ==========================================

function getVisibleTracks() {
  const query = searchInput.value.trim().toLowerCase();

  return tracks
    .map((track, index) => ({ track, index }))
    .filter(({ track }) => {
      const matchesSearch =
        track.name.toLowerCase().includes(query) ||
        track.artist.toLowerCase().includes(query);

      const matchesFilter =
        currentFilter === "all" ||
        (currentFilter === "local" && track.file) ||
        (currentFilter === "favorites" && favorites.has(track.id));

      return matchesSearch && matchesFilter;
    });
}

// ==========================================
// RENDER MUSIC LIBRARY
// ==========================================

function renderTracks() {
  const visible = getVisibleTracks();
  const query = searchInput.value.trim();

  document.getElementById("searchStatus").textContent =
    query
      ? `${visible.length} result${visible.length === 1 ? "" : "s"}`
      : "";

  if (!visible.length) {
    let title = "Your sound starts here";

    let description =
      "Add audio files from your device to start your ECHORA library.";

    let buttonText = "＋ Add your first song";
    let showButton = true;

    if (query) {
      title = "No matches found";
      description = "Try a different song title or artist name.";
      buttonText = "Clear search";
      showButton = false;
    } else if (currentFilter === "favorites") {
      title = "No liked songs yet";
      description = "Tap the heart on any song to save it here.";
      buttonText = "Explore your music";
      showButton = false;
    }

    musicGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">♫</div>
        <h3>${title}</h3>
        <p>${description}</p>

        ${showButton
          ? '<button class="primary-button" id="emptyUploadAgain">＋ Add your first song</button>'
          : ""}
      </div>
    `;

    document.getElementById("emptyUploadAgain")
      ?.addEventListener("click", openFilePicker);

    if (query || currentFilter === "favorites") {
      const empty = musicGrid.querySelector(".empty-state");

      if (empty) {
        const button = document.createElement("button");

        button.className = "primary-button";
        button.textContent = buttonText;

        button.addEventListener("click", () => {
          if (query) searchInput.value = "";

          currentFilter = "all";
          updateFilters();
          renderTracks();
        });

        empty.appendChild(button);
      }
    }

    return;
  }

  musicGrid.innerHTML = visible.map(({ track, index }) => {
    const liked = favorites.has(track.id);
    const isCurrent = index === currentIndex;

    return `
      <article class="track-card">

        <div class="track-art">
          <span class="art-symbol">♫</span>

          <button class="card-play"
            data-play="${index}"
            aria-label="Play ${escapeHTML(track.name)}">

            ${isCurrent && !audio.paused ? "Ⅱ" : "▶"}

          </button>
        </div>

        <h3 title="${escapeHTML(track.name)}">
          ${escapeHTML(track.name)}
        </h3>

        <p>${escapeHTML(track.artist)}</p>

        <div class="card-actions">

          <button class="small-action ${liked ? "liked" : ""}"
            data-like="${index}"
            aria-label="${liked ? "Unlike" : "Like"} ${escapeHTML(track.name)}">

            ${liked ? "♥" : "♡"}

          </button>

          <button class="small-action"
            data-remove="${index}"
            aria-label="Remove ${escapeHTML(track.name)}"
            title="Remove from this session">

            ×

          </button>

        </div>

      </article>
    `;
  }).join("");

  musicGrid.querySelectorAll("[data-play]").forEach(button => {
    button.addEventListener("click", () => {
      playTrack(Number(button.dataset.play));
    });
  });

  musicGrid.querySelectorAll("[data-like]").forEach(button => {
    button.addEventListener("click", () => {
      toggleFavorite(Number(button.dataset.like));
    });
  });

  musicGrid.querySelectorAll("[data-remove]").forEach(button => {
    button.addEventListener("click", () => {
      removeTrack(Number(button.dataset.remove));
    });
  });
}

// ==========================================
// HTML SECURITY
// ==========================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

// ==========================================
// LOAD TRACK
// ==========================================

function loadTrack(index, autoplay = true) {
  if (index < 0 || index >= tracks.length) return;

  const track = tracks[index];

  currentIndex = index;

  audio.src = track.url;
  audio.load();

  document.getElementById("trackTitle").textContent = track.name;
  document.getElementById("trackArtist").textContent = track.artist;

  document.getElementById("playerCover").innerHTML =
    "<span>♫</span>";

  updatePlayerFavorite();

  progressBar.value = 0;

  document.getElementById("currentTime").textContent = "0:00";
  document.getElementById("duration").textContent = "0:00";

  // Update Android media notification
  updateMediaSession();

  if (autoplay) {
    audio.play().then(() => {
      updatePlayButton();
      renderTracks();
    }).catch(() => {
      updatePlayButton();
      showToast("Tap Play to start this song.");
    });
  } else {
    updatePlayButton();
  }

  renderTracks();
}

// ==========================================
// PLAY SELECTED TRACK
// ==========================================

function playTrack(index) {
  if (index === currentIndex) {
    if (audio.paused) {
      togglePlayback();
    } else {
      audio.pause();
    }

    return;
  }

  loadTrack(index, true);
}

// ==========================================
// PLAY / PAUSE
// ==========================================

function togglePlayback() {
  if (currentIndex === -1) {
    if (tracks.length) {
      playTrack(0);
    } else {
      openFilePicker();
      showToast("Choose a song from your device first.");
    }

    return;
  }

  if (audio.paused) {
    audio.play().catch(() => {
      showToast("Unable to play this file.");
    });
  } else {
    audio.pause();
  }
}

function updatePlayButton() {
  const playing = !audio.paused;

  playButton.textContent = playing ? "Ⅱ" : "▶";

  playButton.setAttribute(
    "aria-label",
    playing ? "Pause" : "Play"
  );

  playButton.title = playing ? "Pause" : "Play";
}

playButton.addEventListener("click", togglePlayback);

// ==========================================
// AUDIO EVENTS
// ==========================================

audio.addEventListener("play", () => {
  updatePlayButton();
  renderTracks();

  if ("mediaSession" in navigator) {
    navigator.mediaSession.playbackState = "playing";
  }
});

audio.addEventListener("pause", () => {
  updatePlayButton();
  renderTracks();

  if ("mediaSession" in navigator) {
    navigator.mediaSession.playbackState = "paused";
  }
});

audio.addEventListener("loadedmetadata", () => {
  document.getElementById("duration").textContent =
    formatTime(audio.duration);

  updateMediaPosition();
});

audio.addEventListener("timeupdate", () => {
  document.getElementById("currentTime").textContent =
    formatTime(audio.currentTime);

  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    progressBar.value = Math.round(
      (audio.currentTime / audio.duration) * 1000
    );
  }

  updateMediaPosition();
});

audio.addEventListener("ended", () => {
  if (repeatEnabled) {
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } else {
    playNext();
  }
});

audio.addEventListener("error", () => {
  if (audio.src) {
    showToast("This audio file could not be played.");
  }
});

// ==========================================
// PROGRESS BAR
// ==========================================

progressBar.addEventListener("input", () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime =
      (Number(progressBar.value) / 1000) * audio.duration;
  }
});

// ==========================================
// VOLUME
// ==========================================

document.getElementById("volumeBar").addEventListener("input", event => {
  audio.volume = Number(event.target.value) / 100;
});

audio.volume = 0.75;

// ==========================================
// NEXT TRACK
// ==========================================

function playNext() {
  if (!tracks.length) return;

  let nextIndex;

  if (shuffleEnabled && tracks.length > 1) {
    do {
      nextIndex = Math.floor(Math.random() * tracks.length);
    } while (nextIndex === currentIndex);
  } else {
    nextIndex = (currentIndex + 1) % tracks.length;
  }

  loadTrack(nextIndex, true);
}

// ==========================================
// PREVIOUS TRACK
// ==========================================

function playPrevious() {
  if (!tracks.length) return;

  // Restart current song if it has played for more than 3 seconds
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }

  const previousIndex =
    (currentIndex - 1 + tracks.length) % tracks.length;

  loadTrack(previousIndex, true);
}

// ==========================================
// WEBSITE PLAYER BUTTONS
// ==========================================

document.getElementById("nextButton")
  .addEventListener("click", playNext);

document.getElementById("previousButton")
  .addEventListener("click", playPrevious);

// ==========================================
// SHUFFLE
// ==========================================

document.getElementById("shuffleButton").addEventListener("click", event => {
  shuffleEnabled = !shuffleEnabled;

  event.currentTarget.classList.toggle("enabled", shuffleEnabled);

  event.currentTarget.setAttribute(
    "aria-pressed",
    String(shuffleEnabled)
  );

  showToast(shuffleEnabled ? "Shuffle on" : "Shuffle off");
});

// ==========================================
// REPEAT
// ==========================================

document.getElementById("repeatButton").addEventListener("click", event => {
  repeatEnabled = !repeatEnabled;

  event.currentTarget.classList.toggle("enabled", repeatEnabled);

  event.currentTarget.setAttribute(
    "aria-pressed",
    String(repeatEnabled)
  );

  showToast(
    repeatEnabled
      ? "Repeat current song on"
      : "Repeat off"
  );
});

// ==========================================
// FAVORITES
// ==========================================

function toggleFavorite(index) {
  const track = tracks[index];

  if (!track) return;

  if (favorites.has(track.id)) {
    favorites.delete(track.id);
    showToast("Removed from Liked Songs");
  } else {
    favorites.add(track.id);
    showToast("Added to Liked Songs ♥");
  }

  saveFavorites();
  updatePlayerFavorite();
  renderTracks();
}

function updatePlayerFavorite() {
  const track = getCurrentTrack();

  const button = document.getElementById("playerFavorite");

  const liked = track && favorites.has(track.id);

  button.textContent = liked ? "♥" : "♡";

  button.classList.toggle("liked", Boolean(liked));

  button.setAttribute(
    "aria-pressed",
    String(Boolean(liked))
  );
}

document.getElementById("playerFavorite").addEventListener("click", () => {
  if (currentIndex >= 0) {
    toggleFavorite(currentIndex);
  } else {
    showToast("Play a song first.");
  }
});

// ==========================================
// REMOVE TRACK
// ==========================================

function removeTrack(index) {
  const track = tracks[index];

  if (!track) return;

  const wasCurrent = index === currentIndex;

  if (wasCurrent) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }

  URL.revokeObjectURL(track.url);

  tracks.splice(index, 1);

  favorites.delete(track.id);

  saveFavorites();

  if (wasCurrent) {
    currentIndex = -1;

    if (tracks.length) {
      loadTrack(
        Math.min(index, tracks.length - 1),
        false
      );
    } else {
      document.getElementById("trackTitle").textContent =
        "Nothing playing yet";

      document.getElementById("trackArtist").textContent =
        "Add a song to begin";

      document.getElementById("playerCover").innerHTML =
        "<span>♫</span>";

      updatePlayerFavorite();
      updatePlayButton();
      updateMediaSession();
    }
  } else if (index < currentIndex) {
    currentIndex--;
    updateMediaSession();
  }

  renderTracks();

  showToast("Song removed from this session.");
}

// ==========================================
// MOBILE NAVIGATION
// ==========================================

document.querySelectorAll(".mobile-nav-link[href]").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".mobile-nav-link").forEach(item => {
      item.classList.toggle("active", item === link);
    });
  });
});

// ==========================================
// ANDROID MEDIA SESSION CONTROLS
// ==========================================

if ("mediaSession" in navigator) {

  // ANDROID PLAY BUTTON
  try {
    navigator.mediaSession.setActionHandler("play", () => {
      if (currentIndex !== -1) {
        audio.play().catch(() => {});
      }
    });
  } catch (error) {
    console.log("Play action unavailable", error);
  }

  // ANDROID PAUSE BUTTON
  try {
    navigator.mediaSession.setActionHandler("pause", () => {
      audio.pause();
    });
  } catch (error) {
    console.log("Pause action unavailable", error);
  }

  // ANDROID PREVIOUS BUTTON
  try {
    navigator.mediaSession.setActionHandler("previoustrack", () => {
      if (tracks.length > 0 && currentIndex !== -1) {
        playPrevious();
      }
    });
  } catch (error) {
    console.log("Previous action unavailable", error);
  }

  // ANDROID NEXT BUTTON
  try {
    navigator.mediaSession.setActionHandler("nexttrack", () => {
      if (tracks.length > 0 && currentIndex !== -1) {
        playNext();
      }
    });
  } catch (error) {
    console.log("Next action unavailable", error);
  }

  // ANDROID SEEK BACKWARD
  try {
    navigator.mediaSession.setActionHandler("seekbackward", details => {
      const offset = details.seekOffset || 10;

      audio.currentTime = Math.max(
        0,
        audio.currentTime - offset
      );
    });
  } catch {}

  // ANDROID SEEK FORWARD
  try {
    navigator.mediaSession.setActionHandler("seekforward", details => {
      if (!Number.isFinite(audio.duration)) return;

      const offset = details.seekOffset || 10;

      audio.currentTime = Math.min(
        audio.duration,
        audio.currentTime + offset
      );
    });
  } catch {}

  // ANDROID SEEK TO POSITION
  try {
    navigator.mediaSession.setActionHandler("seekto", details => {
      if (
        Number.isFinite(audio.duration) &&
        details.seekTime !== undefined
      ) {
        audio.currentTime = Math.max(
          0,
          Math.min(audio.duration, details.seekTime)
        );
      }
    });
  } catch {}

}

// ==========================================
// INITIALIZE ECHORA
// ==========================================

renderTracks();
updatePlayButton();
updateMediaSession();
