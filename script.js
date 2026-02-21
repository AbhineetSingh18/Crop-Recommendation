/* ===================== THEME ===================== */

function applyTheme(theme) {
    document.body.classList.toggle("dark", theme === "dark");
    document.body.classList.toggle("light", theme === "light");
}

function toggleTheme() {
    const current = localStorage.getItem("theme") || "dark";
    const next = current === "dark" ? "light" : "dark";
    localStorage.setItem("theme", next);
    applyTheme(next);
}

// Apply saved theme on load
(function () {
    const saved = localStorage.getItem("theme") || "dark";
    applyTheme(saved);
})();


/* ===================== SIDEBAR (MOBILE) ===================== */

function openSidebar() {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("overlay").classList.add("active");
}

function closeSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("overlay").classList.remove("active");
}


/* ===================== NAV SECTION SWITCH ===================== */

const SECTIONS = {
    dashboard: ["section-dashboard", "section-results"],
    results: ["section-results"],
    tips: ["section-tips"],
};

const ALL_SECTION_IDS = ["section-dashboard", "section-results", "section-tips"];

document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        // active state
        document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");

        const section = btn.dataset.section;
        const visible = SECTIONS[section] || [];

        ALL_SECTION_IDS.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.classList.toggle("hidden", !visible.includes(id));
        });

        closeSidebar();
    });
});


/* ===================== TOAST ===================== */

let toastTimer = null;

function showToast(msg, duration = 3000) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), duration);
}


/* ===================== INPUT FILL INDICATOR ===================== */

document.querySelectorAll(".input-group input").forEach(input => {
    input.addEventListener("input", () => {
        input.classList.toggle("filled", input.value.trim() !== "");
    });
});


/* ===================== LOCATION + WEATHER ===================== */

async function useLocation() {
    const btn = document.querySelector(".location-btn");

    if (!navigator.geolocation) {
        showToast("❌ Geolocation not supported by your browser");
        return;
    }

    btn.disabled = true;
    btn.querySelector("span") && (btn.querySelector("span").textContent = "Fetching…");
    showToast("📡 Detecting your location…", 5000);

    navigator.geolocation.getCurrentPosition(
        async (pos) => {
            const { latitude: lat, longitude: lon } = pos.coords;

            // ⚠️  Replace "YOUR_API_KEY" with your OpenWeatherMap API key
            const API_KEY = "e4deffba85e1556628251f25d354e6a1";

            try {
                const res = await fetch(
                    `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
                );
                const data = await res.json();

                if (data.cod !== 200) throw new Error(data.message);

                // Fill inputs
                const temp = Math.round(data.main.temp);
                const humidity = data.main.humidity;

                // Rainfall fallback
                let rain = 0;
                if (data.rain?.["1h"]) rain = data.rain["1h"];
                else if (data.rain?.["3h"]) rain = parseFloat((data.rain["3h"] / 3).toFixed(1));
                else if (humidity > 90) rain = 12;
                else if (humidity > 80) rain = 5;

                setInputValue("temp", temp);
                setInputValue("humidity", humidity);
                setInputValue("rainfall", rain);

                // Weather bar
                const city = data.name || "Unknown";
                document.getElementById("w-loc").textContent = city;
                document.getElementById("w-temp").textContent = `${temp}°C`;
                document.getElementById("w-hum").textContent = `${humidity}%`;
                document.getElementById("w-rain").textContent = `${rain} mm`;
                document.getElementById("weatherBar").style.display = "flex";

                showToast(`✅ Weather loaded for ${city}`);

            } catch (err) {
                showToast("⚠️ Weather fetch failed — check your API key");
            }

            resetLocationBtn(btn);
        },
        (err) => {
            const msg = err.code === 1
                ? "❌ Location permission denied"
                : "❌ Could not determine location";
            showToast(msg);
            resetLocationBtn(btn);
        }
    );
}

function setInputValue(id, value) {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = value;
    el.classList.add("filled");
}

function resetLocationBtn(btn) {
    btn.disabled = false;
    const span = btn.querySelector("span");
    if (span) span.textContent = "Use My Location";
}


/* ===================== CROP DATA ===================== */

const CROP_DB = [
    {
        name: "Rice",
        emoji: "🌾",
        season: "Kharif (Jun – Nov)",
        waterNeed: "High (1200–2000 mm)",
        soilType: "Clayey / loamy",
        condition: d => d.rainfall > 150 && d.humidity > 70 && d.temp >= 22 && d.temp <= 35,
        advice: "Maintain standing water at 5–10 cm depth during vegetative stage. Apply split nitrogen doses. Watch for blast and brown planthopper.",
        confidence: 91,
    },
    {
        name: "Wheat",
        emoji: "🌿",
        season: "Rabi (Oct – Mar)",
        waterNeed: "Moderate (450–650 mm)",
        soilType: "Loam / clay-loam",
        condition: d => d.temp < 25 && d.temp >= 10 && d.rainfall < 100,
        advice: "Cool season crop — sow between 15 Oct and 15 Nov for best yields. Apply 2–3 irrigations at crown root, tillering, and grain fill stages.",
        confidence: 88,
    },
    {
        name: "Cotton",
        emoji: "🌼",
        season: "Kharif (Apr – Oct)",
        waterNeed: "Moderate (700–1200 mm)",
        soilType: "Black cotton / deep loam",
        condition: d => d.temp > 25 && d.rainfall > 60 && d.ph >= 6.0 && d.ph <= 8.0,
        advice: "Warm-climate crop needing 6–8 months frost-free. Implement IPM for bollworm control. Avoid waterlogging — ensure field drainage.",
        confidence: 85,
    },
    {
        name: "Maize",
        emoji: "🌽",
        season: "Kharif / Spring",
        waterNeed: "Moderate (500–800 mm)",
        soilType: "Well-drained loam",
        condition: d => d.temp >= 18 && d.temp <= 35 && d.rainfall > 50,
        advice: "Well-drained soil is critical. Apply 60–80 kg N/ha in 2 splits. Intercrop with legumes to improve soil fertility. Watch for fall armyworm.",
        confidence: 82,
    },
    {
        name: "Sugarcane",
        emoji: "🎋",
        season: "Year-round (12–18 months)",
        waterNeed: "High (1500–2500 mm)",
        soilType: "Deep loam / clay-loam",
        condition: d => d.temp >= 26 && d.humidity >= 60 && d.rainfall >= 100,
        advice: "Plant sets (setts) 3–5 cm deep. Heavy feeder — requires 300 kg NPK/ha split over the season. Efficient with drip irrigation for water-stressed zones.",
        confidence: 79,
    },
    {
        name: "Groundnut",
        emoji: "🥜",
        season: "Kharif / Rabi",
        waterNeed: "Low-Moderate (500–700 mm)",
        soilType: "Sandy loam / well-drained",
        condition: d => d.temp >= 25 && d.temp <= 35 && d.rainfall >= 40 && d.rainfall < 100 && d.ph < 7.5,
        advice: "Sandy loam soil ensures pod development. Calcium application during pegging boosts yield. Avoid waterlogging — can cause aflatoxin contamination.",
        confidence: 80,
    },
    {
        name: "Millets",
        emoji: "🌱",
        season: "Kharif (Jun – Sep)",
        waterNeed: "Low (300–500 mm)",
        soilType: "Sandy / sandy-loam",
        condition: () => true,   // fallback
        advice: "Hardy crop for dry, marginal soils. Drought-tolerant with minimal inputs. Excellent for food security in low-rainfall regions (< 500 mm). High nutritional value.",
        confidence: 72,
    },
];


/* ===================== RECOMMEND ENGINE ===================== */

function recommend() {

    const raw = {
        N: parseFloat(document.getElementById("N").value) || 0,
        P: parseFloat(document.getElementById("P").value) || 0,
        K: parseFloat(document.getElementById("K").value) || 0,
        ph: parseFloat(document.getElementById("ph").value) || 6.5,
        temp: parseFloat(document.getElementById("temp").value),
        humidity: parseFloat(document.getElementById("humidity").value),
        rainfall: parseFloat(document.getElementById("rainfall").value),
    };

    // Validate required climate fields
    if (isNaN(raw.temp) || isNaN(raw.humidity) || isNaN(raw.rainfall)) {
        showToast("⚠️ Please fill in Temperature, Humidity & Rainfall at minimum");
        document.querySelector(".climate-grid").scrollIntoView({ behavior: "smooth", block: "center" });
        return;
    }

    // Find matching crop (first non-fallback match wins, then fallback)
    const nonFallbacks = CROP_DB.filter(c => c.name !== "Millets");
    const fallback = CROP_DB.find(c => c.name === "Millets");

    let matched = nonFallbacks.find(c => c.condition(raw)) || fallback;

    // Build result HTML
    const html = `
        <div class="result-content">
            <div class="result-header">
                <div class="result-crop-name">
                    <div class="crop-emoji">${matched.emoji}</div>
                    <div>
                        <div class="crop-label">Recommended Crop</div>
                        <div class="crop-name">${matched.name}</div>
                    </div>
                </div>
                <div class="confidence-badge">
                    <span class="confidence-label">Match Score</span>
                    <span class="confidence-val">${matched.confidence}%</span>
                </div>
            </div>

            <div class="result-grid">
                <div class="result-stat">
                    <div class="stat-label">📅 Season</div>
                    <div class="stat-value">${matched.season}</div>
                </div>
                <div class="result-stat">
                    <div class="stat-label">💧 Water Need</div>
                    <div class="stat-value">${matched.waterNeed}</div>
                </div>
                <div class="result-stat">
                    <div class="stat-label">🌡 Your Temp</div>
                    <div class="stat-value">${raw.temp}°C</div>
                </div>
                <div class="result-stat">
                    <div class="stat-label">🌧 Your Rainfall</div>
                    <div class="stat-value">${raw.rainfall} mm</div>
                </div>
                <div class="result-stat">
                    <div class="stat-label">🌱 Ideal Soil</div>
                    <div class="stat-value">${matched.soilType}</div>
                </div>
                <div class="result-stat">
                    <div class="stat-label">⚗️ Soil pH</div>
                    <div class="stat-value">${raw.ph}</div>
                </div>
            </div>

            <div class="result-advice">
                <span class="advice-icon">💡</span>
                <div>
                    <div class="advice-title">Farming Advice</div>
                    <div class="advice-text">${matched.advice}</div>
                </div>
            </div>
        </div>
    `;

    const resultSection = document.getElementById("section-results");
    const resultInner = document.getElementById("result-inner");

    resultSection.classList.remove("hidden");
    resultSection.classList.remove("hidden"); // show results section
    resultInner.innerHTML = html;

    // Switch result card display mode
    resultSection.style.display = "flex";
    resultSection.style.alignItems = "unset";
    resultSection.style.justifyContent = "unset";

    // Scroll to result
    setTimeout(() => {
        resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);

    showToast(`✅ ${matched.name} recommended with ${matched.confidence}% match`);
}