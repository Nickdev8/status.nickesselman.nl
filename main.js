let d, last;
const $ = id => document.getElementById(id);
const fmt = ms => {
    let s = Math.floor(ms/1000);
    return `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;
};

async function get() {
    d = await (await fetch('https://api.nickesselman.nl/spotify/currently-playing')).json();
    last = Date.now();
    if (!d.data || !d.data.item) return $('s').innerText = "OFFLINE";
    
    let i = d.data.item;
    $('a').src = i.album.images[0].url;
    $('n').innerText = `${i.name} - ${i.artists[0].name}`;
    $('r').innerText = i.album.name;
    $('dur').innerText = fmt(i.duration_ms);
    $('s').innerText = d.data.is_playing ? ">>> PLAYING" : "|| PAUSED";
}

setInterval(() => {
    if (!d || !d.data || !d.data.is_playing) return;
    let now = d.data.progress_ms + (Date.now() - last);
    let pct = Math.min((now / d.data.item.duration_ms) * 100, 100);
    $('p').style.width = pct + '%';
    $('curr').innerText = fmt(now);
}, 500);

get();
setInterval(get, 15000);