const $ = id => document.getElementById(id);
const CODES = {
  0:["Clear sky","☀️"],1:["Mostly clear","🌤️"],2:["Partly cloudy","⛅"],3:["Overcast","☁️"],
  45:["Fog","🌫️"],48:["Fog","🌫️"],51:["Light drizzle","🌦️"],53:["Drizzle","🌦️"],55:["Heavy drizzle","🌧️"],
  61:["Light rain","🌦️"],63:["Rain","🌧️"],65:["Heavy rain","🌧️"],71:["Light snow","🌨️"],73:["Snow","❄️"],75:["Heavy snow","❄️"],
  80:["Rain showers","🌦️"],81:["Rain showers","🌧️"],82:["Violent showers","⛈️"],95:["Thunderstorm","⛈️"],96:["Thunderstorm, hail","⛈️"],99:["Thunderstorm, hail","⛈️"]
};
const info = c => CODES[c] || ["Unknown","❔"];

function setStatus(msg, isError=false){
  const s = $("status");
  s.textContent = msg; s.className = "status" + (isError ? " error" : "");
  s.hidden = !msg;
}

async function getJSON(url){
  const r = await fetch(url);
  if(!r.ok) throw new Error("Request failed");
  return r.json();
}

async function searchCity(name){
  const d = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1`);
  if(!d.results || !d.results.length) throw new Error("City not found. Check the spelling and try again.");
  const c = d.results[0];
  return { lat:c.latitude, lon:c.longitude, label:[c.name,c.admin1,c.country].filter(Boolean).join(", ") };
}

async function loadWeather({lat, lon, label}){
  setStatus("Loading weather...");
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
    + `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code`
    + `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max`
    + `&timezone=auto&forecast_days=5`;
  const d = await getJSON(url);
  const c = d.current, [desc] = info(c.weather_code);
  $("place").textContent = label;
  $("temp").textContent = Math.round(c.temperature_2m) + "°C";
  $("desc").textContent = info(c.weather_code)[1] + " " + desc;
  $("feels").textContent = Math.round(c.apparent_temperature) + "°C";
  $("humidity").textContent = c.relative_humidity_2m + "%";
  $("wind").textContent = Math.round(c.wind_speed_10m) + " km/h";
  $("rain").textContent = (d.daily.precipitation_probability_max[0] ?? 0) + "%";

  $("forecast").innerHTML = d.daily.time.map((t,i)=>{
    const day = i===0 ? "Today" : new Date(t).toLocaleDateString("en-IN",{weekday:"short"});
    return `<div class="day"><div class="name">${day}</div><div class="ico">${info(d.daily.weather_code[i])[1]}</div>`
      + `<div class="hi">${Math.round(d.daily.temperature_2m_max[i])}°</div><div class="lo">${Math.round(d.daily.temperature_2m_min[i])}°</div></div>`;
  }).join("");

  $("current").hidden = false; $("forecast").hidden = false; setStatus("");
}

async function run(fn){
  try { await fn(); }
  catch(e){ $("current").hidden = true; $("forecast").hidden = true; setStatus(e.message || "Something went wrong. Check your internet and try again.", true); }
}

$("search").addEventListener("submit", e=>{
  e.preventDefault();
  const q = $("city").value.trim();
  if(q) run(async()=> loadWeather(await searchCity(q)));
});

$("locate").addEventListener("click", ()=>{
  if(!navigator.geolocation) return setStatus("Your browser doesn't support location.", true);
  setStatus("Finding your location...");
  navigator.geolocation.getCurrentPosition(
    p => run(()=> loadWeather({lat:p.coords.latitude, lon:p.coords.longitude, label:"Your location"})),
    () => setStatus("Location blocked. Allow location access or search a city.", true)
  );
});

// Default city on first load
run(async()=> loadWeather(await searchCity("Coimbatore")));