let state = {};
let lastFetch = Date.now();
const $ = (id) => document.getElementById(id);

const fmt = (ms = 0) => {
  const safeMs = Number.isFinite(ms) ? ms : 0;
  const totalSeconds = Math.max(0, Math.floor(safeMs / 1000));
  return `${Math.floor(totalSeconds / 60)}:${(totalSeconds % 60)
    .toString()
    .padStart(2, "0")}`;
};

const describeState = (s) => {
  const parts = [];
  const spot = s.spotify?.data;
  const phone = s.phone;
  const dev = s.device;
  const fit = s.fitbit;

  if (spot?.is_playing) {
    parts.push("Listening to music");
  }

  if (phone?.charging) {
    parts.push("Phone is charging");
  }

  if (dev?.laptop?.connected) {
    parts.push("On laptop");
  }

  const hour = new Date().getHours();
  if (hour >= 21 && phone?.charging) {
    parts.push("Probably in bed");
  }

  if (fit?.heartRateBpm > 100) {
    parts.push("Heart rate is high");
  }

  return parts.join(", ") || "Just chilling...";
};

function setArtwork(url, altText) {
  const art = $("a");
  if (url) {
    art.src = url;
    art.alt = altText;
    art.classList.remove("album__art--empty");
    return;
  }

  art.removeAttribute("src");
  art.alt = "Album artwork unavailable";
  art.classList.add("album__art--empty");
}

function updateProgress(progressMs = 0, durationMs = 0) {
  const safeDuration = Math.max(durationMs || 0, 0);
  const safeProgress = Math.min(Math.max(progressMs || 0, 0), safeDuration || progressMs || 0);
  const pct = safeDuration > 0 ? (safeProgress / safeDuration) * 100 : 0;

  $("p").style.width = `${pct}%`;
  $("curr").innerText = fmt(safeProgress);
  $("dur").innerText = fmt(safeDuration);
}

function render() {
  const s = state;
  const spot = s.spotify?.data;
  const item = spot?.item;

  $("status-text").innerText = describeState(s);
  $("raw-state").innerText = JSON.stringify(s, null, 2);

  if (item) {
    $("n").innerText = item.name;
    $("artist").innerText = item.artists.map((artist) => artist.name).join(", ");
    $("r").innerText = item.album.name;
    $("s").innerText = spot.is_playing ? "PLAYING" : "PAUSED";
    setArtwork(item.album.images?.[0]?.url, `Album art for ${item.album.name}`);
    updateProgress(spot.progress_ms, item.duration_ms);
  } else {
    $("n").innerText = "Nothing playing";
    $("artist").innerText = "Spotify data will show up here.";
    $("r").innerText = "Waiting for album…";
    $("s").innerText = "OFFLINE";
    setArtwork();
    updateProgress(0, 0);
  }
}

async function fetchAll() {
  try {
    const [spotify, fitbit, device, phone] = await Promise.all([
      fetch("https://api.nickesselman.nl/spotify/currently-playing").then((r) => r.json()),
      fetch("https://api.nickesselman.nl/fitbit").then((r) => r.json()),
      fetch("https://api.nickesselman.nl/device-state").then((r) => r.json()),
      fetch("https://api.nickesselman.nl/phone-state").then((r) => r.json()),
    ]);
    spotify.data.item.album.available_markets = 'XX';
    spotify.data.item.available_markets = 'XX';
    state = { spotify, fitbit, device, phone };
    lastFetch = Date.now();
    render();
  } catch (error) {
    console.error("fetch failed", error);
    $("status-text").innerText = "Live data is temporarily unavailable.";
  }
}

setInterval(() => {
  const spot = state.spotify?.data;
  const item = spot?.item;
  if (!item) {
    return;
  }

  const elapsed = spot.is_playing ? Date.now() - lastFetch : 0;
  const now = Math.min((spot.progress_ms || 0) + elapsed, item.duration_ms || 0);
  updateProgress(now, item.duration_ms || 0);
}, 500);

fetchAll();
setInterval(fetchAll, 30000);
