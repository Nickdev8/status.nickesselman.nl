let state = {};
let lastFetch = Date.now();
const $ = (id) => document.getElementById(id);
const fmt = (ms) => {
  let s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
};

function describeState(s) {
  const parts = [];
  const spot = s.spotify?.data;
  const phone = s.phone;
  const dev = s.device;
  const fit = s.fitbit;

  if (spot?.is_playing) {
    parts.push(`listening music`);
  }

  if (phone?.charging) {
    parts.push("phone is charging");
  }

  if (dev?.laptop.connected) {
    parts.push("on laptop");
  }

  const hour = new Date().getHours();
  if (hour >= 21 && phone?.charging) {
    parts.push("probably in bed");
  }

  if (fit?.heartRateBpm > 100) {
    parts.push("heart rate is high");
  }

  return parts.join(", ") || "Just chilling...";
}

async function fetchAll() {
  try {
    const [spotify, fitbit, device, phone] = await Promise.all([
      fetch("https://api.nickesselman.nl/spotify/currently-playing").then((r) =>r.json()),
      fetch("https://api.nickesselman.nl/fitbit").then((r) => r.json()),
      fetch("https://api.nickesselman.nl/device-state").then((r) => r.json()),
      fetch("https://api.nickesselman.nl/phone-state").then((r) => r.json()),
    ]);
    spotify.data.item.album.available_markets = 'XX';
    spotify.data.item.available_markets = 'XX';
    state = { spotify, fitbit, device, phone };
    lastFetch = Date.now();

    render();
  } catch (e) {
    console.error("fetch failed", e);
  }
}

function render() {
  const s = state;
  $("status-text").innerText = describeState(s);
  $("raw-state").innerText = JSON.stringify(s, null, 2);

  const spot = s.spotify?.data;
  if (spot && spot.item) {
    const i = spot.item;
    $("a").src = i.album.images[0].url;
    $("n").innerText = `${i.name} - ${i.artists[0].name}`;
    $("r").innerText = i.album.name;
    $("dur").innerText = fmt(i.duration_ms);
    $("s").innerText = spot.is_playing ? "PLAYING" : "PAUSED";
  } else {
    $("s").innerText = "NOT LISTENING";
  }
}

setInterval(() => {
  const spot = state.spotify?.data;
  if (!spot || !spot.is_playing) return;
  const baseProgress = spot.progress_ms;
  const elapsed = Date.now() - lastFetch;
  const now = Math.min(baseProgress + elapsed, spot.item.duration_ms);
  const pct = (now / spot.item.duration_ms) * 100;
  $("p").style.width = pct + "%";
  $("curr").innerText = fmt(now);
}, 500);

fetchAll();
setInterval(fetchAll, 30000);
