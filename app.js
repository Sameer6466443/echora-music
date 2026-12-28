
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

document.getElementById("uploadNav").addEventListener("click", openFilePicker);
document.getElementById("headerUpload").addEventListener("click", openFilePicker);
document.getElementById("emptyUpload").addEventListener("click", openFilePicker);
document.getElementById("mobileUpload").addEventListener("click", openFilePicker);

document.getElementById("exploreButton").addEventListener("click", () => {
  document.getElementById("library").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("viewAllButton").addEventListener("click", () => {
  currentFilter = "all";
  updateFilters();
  renderTracks();
  document.getElementById("library").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("favoritesNav").addEventListener("click", () => {
  currentFilter = "favorites";
  updateFilters();
  renderTracks();
  document.getElementById("library").scrollIntoView({ behavior: "smooth" });
});

searchInput.addEventListener("input", renderTracks);

document.addEventListener("keydown", event => {
  const target = event.target;
  const typing = target instanceof HTMLElement &&
    (target.isContentEditable ||
     ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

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
    button.setAttribute("aria-pressed", String(selected));
  });
}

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
    showToast(`${added} song${added === 1 ? "" : "s"} added to ECHORA.`);
    if (currentIndex === -1) {
      loadTrack(0, false);
    }
  } else {
    showToast("Those songs are already in your library.");
  }

  fileInput.value = "";
});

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

function renderTracks() {
  const visible = getVisibleTracks();
  const query = searchInput.value.trim();

  document.getElementById("searchStatus").textContent =
    query ? `${visible.length} result${visible.length === 1 ? "" : "s"}` : "";

  if (!visible.length) {
    let title = "Your sound starts here";
    let description = "Add audio files from your device to start your ECHORA library.";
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
          <button class="card-play" data-play="${index}"
            aria-label="Play ${escapeHTML(track.name)}">
            ${isCurrent && !audio.paused ? "Ⅱ" : "▶"}
          </button>
        </div>
        <h3 title="${escapeHTML(track.name)}">${escapeHTML(track.name)}</h3>
        <p>${escapeHTML(track.artist)}</p>
        <div class="card-actions">
          <button class="small-action ${liked ? "liked" : ""}"
            data-like="${index}"
            aria-label="${liked ? "Unlike" : "Like"} ${escapeHTML(track.name)}">
            ${liked ? "♥" : "♡"}
          </button>
          <button class="small-action" data-remove="${index}"
            aria-label="Remove ${escapeHTML(track.name)}"
            title="Remove from this session">×</button>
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

// Escape user-provided text before inserting it into HTML.
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function loadTrack(index, autoplay = true) {
  if (index < 0 || index >= tracks.length) return;

  const track = tracks[index];
  currentIndex = index;
  audio.src = track.url;
  audio.load();

  document.getElementById("trackTitle").textContent = track.name;
  document.getElementById("trackArtist").textContent = track.artist;
  document.getElementById("playerCover").innerHTML = "<span>♫</span>";

  updatePlayerFavorite();
  progressBar.value = 0;
  document.getElementById("currentTime").textContent = "0:00";
  document.getElementById("duration").textContent = "0:00";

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

function playTrack(index) {
  if (index === currentIndex) {
    if (audio.paused) togglePlayback();
    else audio.pause();
    return;
  }

  loadTrack(index, true);
}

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
    audio.play().catch(() => showToast("Unable to play this file."));
  } else {
    audio.pause();
  }
}

function updatePlayButton() {
  const playing = !audio.paused;
  playButton.textContent = playing ? "Ⅱ" : "▶";
  playButton.setAttribute("aria-label", playing ? "Pause" : "Play");
  playButton.title = playing ? "Pause" : "Play";
}

playButton.addEventListener("click", togglePlayback);

audio.addEventListener("play", () => {
  updatePlayButton();
  renderTracks();
});

audio.addEventListener("pause", () => {
  updatePlayButton();
  renderTracks();
});

audio.addEventListener("loadedmetadata", () => {
  document.getElementById("duration").textContent =
    formatTime(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  document.getElementById("currentTime").textContent =
    formatTime(audio.currentTime);

  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    progressBar.value = Math.round(
      (audio.currentTime / audio.duration) * 1000
    );
  }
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
  if (audio.src) showToast("This audio file could not be played.");
});

progressBar.addEventListener("input", () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = (Number(progressBar.value) / 1000) * audio.duration;
  }
});

document.getElementById("volumeBar").addEventListener("input", event => {
  audio.volume = Number(event.target.value) / 100;
});

audio.volume = 0.75;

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

function playPrevious() {
  if (!tracks.length) return;

  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }

  loadTrack((currentIndex - 1 + tracks.length) % tracks.length, true);
}

document.getElementById("nextButton").addEventListener("click", playNext);
document.getElementById("previousButton").addEventListener("click", playPrevious);

document.getElementById("shuffleButton").addEventListener("click", event => {
  shuffleEnabled = !shuffleEnabled;
  event.currentTarget.classList.toggle("enabled", shuffleEnabled);
  event.currentTarget.setAttribute("aria-pressed", String(shuffleEnabled));
  showToast(shuffleEnabled ? "Shuffle on" : "Shuffle off");
});

document.getElementById("repeatButton").addEventListener("click", event => {
  repeatEnabled = !repeatEnabled;
  event.currentTarget.classList.toggle("enabled", repeatEnabled);
  event.currentTarget.setAttribute("aria-pressed", String(repeatEnabled));
  showToast(repeatEnabled ? "Repeat current song on" : "Repeat off");
});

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
  button.setAttribute("aria-pressed", String(Boolean(liked)));
}

document.getElementById("playerFavorite").addEventListener("click", () => {
  if (currentIndex >= 0) toggleFavorite(currentIndex);
  else showToast("Play a song first.");
});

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
      loadTrack(Math.min(index, tracks.length - 1), false);
    } else {
      document.getElementById("trackTitle").textContent = "Nothing playing yet";
      document.getElementById("trackArtist").textContent = "Add a song to begin";
      document.getElementById("playerCover").innerHTML = "<span>♫</span>";
      updatePlayerFavorite();
      updatePlayButton();
    }
  } else if (index < currentIndex) {
    currentIndex--;
  }

  renderTracks();
  showToast("Song removed from this session.");
}

document.querySelectorAll(".mobile-nav-link[href]").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".mobile-nav-link").forEach(item => {
      item.classList.toggle("active", item === link);
    });
  });
});

renderTracks();
updatePlayButton();
