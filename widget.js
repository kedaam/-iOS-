// Weather sky: a sky by day, night and weather. The city, a live clock with seconds, the date and ISO week, a large 3D weather picture with the temperature, a row of facts with icons, and the days ahead in columns with 3D icons. Extra large also has the month's calendar with week numbers.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
const weekNumber = day => { const thursday = day - (partsOf(day).weekday + 6) % 7 + 3; return 1 + Math.floor((thursday - dayAt(partsOf(thursday).year, 1, 1)) / 7); };   // ISO 8601
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;                                       // the same chance at each render
// The moon (Meeus, Astronomical Algorithms, chapter 49: right to about 3 minutes). moonPhase(k) is the moment in ms of phase k: whole numbers are new moons, + 0.25 the first quarter, + 0.5 the full moon, + 0.75 the last quarter.
const moonPhase = k => {
  const T = k / 1236.85, E = 1 - 0.002516 * T, r = Math.PI / 180, q = Math.round((k % 1 + 1) % 1 * 4);
  const M = (2.5534 + 29.1053567 * k) * r, A = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * r, F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * r, O = (124.7746 - 1.56375588 * k) * r, s = Math.sin, c = Math.cos;
  const fix = q % 2 === 0
    ? (q ? -0.40614 : -0.4072) * s(A) + (q ? 0.17302 : 0.17241) * E * s(M) + (q ? 0.01614 : 0.01608) * s(2 * A) + (q ? 0.01043 : 0.01039) * s(2 * F) + (q ? 0.00734 : 0.00739) * E * s(A - M) - (q ? 0.00515 : 0.00514) * E * s(A + M) + (q ? 0.00209 : 0.00208) * E * E * s(2 * M)
      - 0.00111 * s(A - 2 * F) - 0.00057 * s(A + 2 * F) + 0.00056 * E * s(2 * A + M) - 0.00042 * s(3 * A) + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F) - 0.00024 * E * s(2 * A - M) - 0.00017 * s(O)
    : -0.62801 * s(A) + 0.17172 * E * s(M) - 0.01183 * E * s(A + M) + 0.00862 * s(2 * A) + 0.00804 * s(2 * F) + 0.00454 * E * s(A - M) + 0.00204 * E * E * s(2 * M) - 0.0018 * s(A - 2 * F) - 0.0007 * s(A + 2 * F) - 0.0004 * s(3 * A)
      - 0.00034 * E * s(2 * A - M) + 0.00032 * E * s(M + 2 * F) + 0.00032 * E * s(M - 2 * F) - 0.00028 * E * E * s(A + 2 * M) + 0.00027 * E * s(2 * A + M) - 0.00017 * s(O)
      + (q === 1 ? 1 : -1) * (0.00306 - 0.00038 * E * c(M) + 0.00026 * c(A));
  return (2451550.09766 + 29.530588861 * k + 0.00015437 * T * T + fix - 2440587.5) * DAY - 70000;   // the tables give Terrestrial Time, which is about 70 s ahead of the clocks
};
const MOON_0 = 10962.76, MOON_MONTH = 29.530588861;   // the new moon of k = 0 (Jan 6 2000), in days since 1970, and the mean month in days: only to find the k near a moment
const MOON_NAMES = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous", "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];
// The next n of the 4 main phases after now: [{ at: ms, name }]. For the date and the count: dayOf(at, zone), daysUntil(at, now, zone).
const nextMoonPhases = (now, n = 4) => { let k = Math.floor((now / DAY - MOON_0) / MOON_MONTH * 4) / 4 - 0.5; while (moonPhase(k) <= now) k += 0.25; return Array.from({ length: n }, (_, i) => ({ at: moonPhase(k + i / 4), name: MOON_NAMES[Math.round(((k + i / 4) % 1 + 1) % 1 * 4) % 4 * 2] })); };
// The moon at a moment. turn: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. lit: the lit share, 0 to 1. waxing: the lit part grows. Seen from the northern half of the Earth it is then on the right. name: the name of a main phase only on the calendar day of that phase, in the zone.
const moonAt = (now, zone) => {
  const next = nextMoonPhases(now, 1)[0], q = MOON_NAMES.indexOf(next.name) / 2, k = Math.round((next.at / DAY - MOON_0) / MOON_MONTH * 4) / 4, before = moonPhase(k - 0.25);
  const turn = (((q - 1 + (now - before) / (next.at - before)) / 4) % 1 + 1) % 1, today = dayOf(now, zone);
  const name = dayOf(next.at, zone) === today ? next.name : dayOf(before, zone) === today ? MOON_NAMES[(q + 3) % 4 * 2] : MOON_NAMES[Math.floor(turn * 4) * 2 + 1];
  return { turn, lit: (1 - Math.cos(turn * 2 * Math.PI)) / 2, waxing: turn < 0.5, name };
};

const P = (light, dark) => ({ light, dark });
// The sky in 4 blended tones: top left, top right, bottom left, bottom right. White ink passes on each. In dark mode the day skies are deeper.
const SKY = { clearDay: [P("#2F6FC0", "#123A6E"), P("#1E62B8", "#0E3566"), P("#1A58A8", "#0A2A55"), P("#2A6AB8", "#103260")], cloudyDay: [P("#4A6E96", "#22395A"), P("#3F6288", "#1C3050"), P("#36587F", "#172945"), P("#456A92", "#243D60")],
  wet: [P("#41607F", "#1B2A44"), P("#3A5977", "#17253D"), P("#2F4B68", "#121E33"), P("#3E5C80", "#1D2E4A")], clearNight: ["#141B4D", "#1B2360", "#0F1640", "#1A2258"], cloudyNight: ["#262E47", "#2D3652", "#1F2740", "#2A3350"] };
const INK = "#FFFFFF", SOFT = "#FFFFFFE6", SUN = "#FFD15C";
// The photo behind the words: the person's own 16 pictures of one view, by season and by the time of day, in their repository. The veil over it: its color and its strength.
const photoOf = (season, phase) => "https://raw.githubusercontent.com/kedaam/-iOS-/main/bg/" + season + "_" + phase + ".jpg";
const VEIL = { morning: ["#0B1524", 0.58], day: ["#0B1524", 0.58], evening: ["#0B1524", 0.52], night: ["#060A18", 0.36] };
const LOCALE = "ru-RU", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const deg = v => { const n = Math.round(v); return (n < 0 ? "−" : "") + Math.abs(n) + "°"; };
const snowy = c => (c >= 71 && c <= 77) || c === 85 || c === 86, rainy = c => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
const word = c => (c <= 1 ? "Ясно" : c === 2 ? "Облачно" : c === 3 ? "Пасмурно" : c <= 48 ? "Туман" : c <= 57 ? "Морось" : c <= 67 ? "Дождь" : c <= 77 ? "Снег" : c <= 82 ? "Ливень" : c <= 86 ? "Снегопад" : "Гроза");
const iconOf = (c, day) => (c <= 1 ? (day ? "sun" : "moon") : c === 2 ? (day ? "cloud-sun" : "cloud") : c === 3 ? "cloud" : c <= 48 ? "cloud-fog" : c <= 67 ? "cloud-rain" : c <= 77 ? "cloud-snow" : c <= 82 ? "cloud-rain" : c <= 86 ? "cloud-snow" : "cloud-lightning");
// The weather pictures: the person's own 12 drawings, in their repository. 1 sun, 2 moon, 3 sun and cloud, 4 moon and cloud, 5 cloud, 6 overcast, 7 fog, 8 drizzle, 9 rain, 10 snow, 11 blizzard, 12 thunderstorm.
const ART = "https://raw.githubusercontent.com/kedaam/-iOS-/main/";
const artOf = (c, day, storm) => ART + (c <= 1 ? (day ? 1 : 2) : c === 2 ? (day ? 3 : 4) : c === 3 ? 6 : c <= 48 ? 7 : snowy(c) ? (storm ? 11 : 10) : c >= 95 ? 12 : c <= 57 ? 8 : 9) + ".png";
const pic = (c, day, size, storm) => Image(artOf(c, day, storm), { mode: "fit", width: size, height: size, media: true, label: "Погода" });
const NARROW = { fontWidth: "condensed" };   // the person's choice: a narrow, light face
const T = (str, font, weight, o = {}) => Text(String(str), { font, weight, color: INK, lineLimit: 1, ...NARROW, ...o });
const up = top => ({ padding: { top } });
const r3 = v => Math.round(v * 1000) / 1000, pt = (c, ...v) => [c, ...v.map(r3)];

// What falls or blows, as a faint layer over the whole sky. It moves on a little with each picture.
const effect = (kind, W, H, minute) => {
  if (!kind) return null;
  const rnd = dice(7919), d = [], n = Math.min(36, Math.round(({ blizzard: 9, snow: 7, rain: 7, stars: 5 }[kind] || 0) * W * H / 26000)), shift = (minute % 60) / 60, lo = 0.07, span = 0.86;
  for (let i = 0; i < n; i++) { const x = lo + rnd() * span, y = lo + (kind === "stars" ? rnd() * 0.45 : (rnd() + shift) % 1 * span);
    d.push(pt("M", x, y), pt("L", kind === "blizzard" ? x - 14 / W : kind === "rain" ? x - 3 / W : x, kind === "blizzard" ? y + 5 / H : kind === "rain" ? y + 9 / H : y + 0.2 / H)); }
  if (kind === "wind" || kind === "fog") for (let i = 0; i < 4; i++) { const y = 0.2 + i * 0.2 + (kind === "wind" ? shift * 0.05 : 0), a = lo + (i % 2) * 0.12, b = a + 0.62, bend = kind === "wind" ? 0.035 : 0;
    d.push(pt("M", a, y), pt("Q", a + (b - a) / 4, y - bend, (a + b) / 2, y), pt("Q", a + (b - a) * 3 / 4, y + bend, b, y)); }
  return Path({ d, stroke: "#FFFFFF1C", lineWidth: kind === "snow" || kind === "stars" ? 3 : kind === "blizzard" ? 2.5 : 1.5, lineCap: "round", width: W, height: H });
};

// All that the pictures say, from ctx alone.
// The moon: the person's own 8 pictures, from the new moon (1) round to the waning crescent (8).
const MOON_RU = ["Новолуние", "Молодая луна", "Первая четверть", "Растущая луна", "Полнолуние", "Убывающая луна", "Последняя четверть", "Старая луна"];
// The public holidays of Kazakhstan with a fixed date. Constitution Day moved from August 30 to March 15 in 2027. Holidays that follow the moon (Kurban Ait) are not here.
const FEAST = "#FFB199";
const FEASTS = { 101: "Новый год", 102: "Новый год", 107: "Рождество", 308: "Женский день", 321: "Наурыз", 322: "Наурыз", 323: "Наурыз", 501: "День единства", 507: "День защитника Отечества", 509: "День Победы", 706: "День столицы", 1025: "День Республики", 1216: "День независимости" };
const holidayOf = d => { const p = partsOf(d), key = p.month * 100 + p.n; return FEASTS[key] || ((p.year >= 2027 ? key === 315 : key === 830) ? "День Конституции" : ""); };
const facts = ctx => {
  const s = ctx.state, w = s.w, zone = ctx.timeZone, today = dayOf(ctx.now, zone);
  const hms = formatOf("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone: zone }).format(new Date(ctx.now)), hour = +hms.slice(0, 2), min = +hms.slice(3, 5), mins = t => +t.slice(0, 2) * 60 + +t.slice(3, 5), nowMin = hour * 60 + min;
  const clock = t => t.replace(/^0/, ""), clean = t => t.replace(/\s*г\.$/, ""), tempOf = v => deg(v).replace("°", " °" + w.unit);
  const sun = w ? w.days.find(x => x.day === today) : null, hasSun = !!(sun && sun.rise && sun.set), rise = hasSun ? mins(sun.rise) : 420, set = hasSun ? mins(sun.set) : 1140;
  const isDay = nowMin >= rise && nowMin < set, code = w ? w.code : 2, none = ctx.loadError || s.err ? "Нет погоды" : "Ищу погоду", ms = w ? (w.wind === "м/с" ? w.windSpeed : w.windSpeed * 0.447) : 0;
  const moonN = Math.round(moonAt(ctx.now, zone).turn * 8) % 8;
  const year = partsOf(today).year, month = (partsOf(today).month + (s.south ? 6 : 0) - 1) % 12 + 1, season = month === 12 || month <= 2 ? "winter" : month <= 5 ? "spring" : month <= 8 ? "summer" : "autumn";
  // Morning from 30 minutes before sunrise to 2 hours after it, evening from 30 minutes before sunset to 2 hours after it.
  const phase = nowMin >= rise - 30 && nowMin < rise + 120 ? "morning" : nowMin >= set - 30 && nowMin < set + 120 ? "evening" : isDay ? "day" : "night";
  return { w, today, code, isDay, minute: nowMin, photo: photoOf(season, phase), veil: [VEIL[phase][0], VEIL[phase][1] + (season === "winter" && phase !== "night" ? 0.04 : 0)],
    // The clock counts by itself from the day's first second. In the first hour iOS shows only minutes and seconds, so the hour is written before it.
    // The hour is a bold text. The minutes and seconds count by themselves from the hour's first second; under 10 minutes iOS shows 1 digit, so a 0 is written before it.
    hh: hms.slice(0, 2), base: Math.floor(ctx.now / 1000) * 1000 - (min * 60 + +hms.slice(6, 8)) * 1000, lead: min < 10 ? ":0" : ":",
    wk: weekNumber(today), weekday: cap(sayDay(today, LOCALE, { weekday: "long" })), weekdayShort: cap(sayDay(today, LOCALE, { weekday: "short" })),
    dateLong: clean(sayDay(today, LOCALE, { day: "numeric", month: "long", year: "numeric" })), dateShort: clean(sayDay(today, LOCALE, { day: "numeric", month: "short", year: "numeric" })),
    sky: rainy(code) || snowy(code) ? "wet" : code >= 3 ? (isDay ? "cloudyDay" : "cloudyNight") : isDay ? "clearDay" : "clearNight", icon: w ? iconOf(code, isDay) : "cloud",
    kind: !w ? null : snowy(code) ? (ms >= 8 ? "blizzard" : "snow") : rainy(code) ? "rain" : code >= 45 && code <= 48 ? "fog" : ms >= 10 ? "wind" : !isDay && code <= 1 ? "stars" : null,
    word: w ? word(code) : none, tempNow: w ? deg(w.temp) : "—", nowShort: w ? tempOf(w.temp) + " " + word(code) : none, place: (w && s.place) || "Погода",
    feels: w ? tempOf(w.feels) : "—", wind: w ? Math.round(w.windSpeed) + " " + w.wind : "—", hum: w ? Math.round(w.hum) + "%" : "—",
    press: w && w.press != null ? (w.unit === "C" ? Math.round(w.press * 0.75006) + " мм" : Math.round(w.press) + " гПа") : "—",
    sunText: hasSun ? "Восход " + clock(sun.rise) + " · закат " + clock(sun.set) : "Восход и закат: нет данных", pop: sun && sun.pop != null ? "осадки " + Math.round(sun.pop) + "%" : "",
    dayLine: (hasSun ? "Световой день " + Math.floor((set - rise) / 60) + " ч " + (set - rise) % 60 + " мин" : "Световой день: нет данных") + (sun && sun.uv != null ? " · УФ " + Math.round(sun.uv) : "") + " · " + MOON_RU[moonN].toLowerCase(), moonN, moonTurn: moonAt(ctx.now, zone).turn, moonName: MOON_RU[moonN], south: !!s.south,
    yearLine: "День " + dayOfYear(today) + " из " + (dayAt(year + 1, 1, 1) - dayAt(year, 1, 1)),
    tomorrow: w ? w.days.find(x => x.day === today + 1) : null, rows: (n, from = 0) => daysFrom(today + from, n).map(day => ({ day, d: w ? w.days.find(x => x.day === day) : null })) };
};

widget = {
  layout: 2,
  initialState: { w: null, place: "", err: "", south: false },
  refreshMinutes: 15,
  async load(ctx) {
    let here;
    try { here = await location.current({ maxAge: 600, place: true }); } catch (e) { if (!ctx.state.w) throw e; ctx.state.w = null; ctx.state.place = ""; ctx.state.err = "location"; return; }
    const us = ctx.units.system !== "metric";
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + here.latitude.toFixed(2) + "&longitude=" + here.longitude.toFixed(2)
      + "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,surface_pressure&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max"
      + "&forecast_days=11&timezone=auto&temperature_unit=" + ctx.units.temperature + "&wind_speed_unit=" + (us ? "mph" : "ms"));
    if (!r.ok) throw new Error("HTTP " + r.status + " for forecast: " + (await r.text()).slice(0, 200));
    const d = await r.json(), c = d.current, dd = d.daily;
    ctx.state.w = { at: ctx.now, unit: ctx.units.temperature === "fahrenheit" ? "F" : "C", wind: us ? "миль/ч" : "м/с", temp: c.temperature_2m, feels: c.apparent_temperature ?? c.temperature_2m, hum: c.relative_humidity_2m ?? 0, code: c.weather_code ?? 3, windSpeed: c.wind_speed_10m ?? 0, press: c.surface_pressure ?? null,
      days: dd.time.map((t, i) => ({ day: dayOf(t), hi: dd.temperature_2m_max[i], lo: dd.temperature_2m_min[i], code: dd.weather_code?.[i] ?? 3, pop: dd.precipitation_probability_max?.[i] ?? null, uv: dd.uv_index_max?.[i] ?? null, rise: String(dd.sunrise?.[i] ?? "").slice(11, 16), set: String(dd.sunset?.[i] ?? "").slice(11, 16) })) };
    ctx.state.place = here.place?.city ?? here.place?.name ?? ""; ctx.state.err = ""; ctx.state.south = here.latitude < 0;   // the seasons turn round south of the equator
  },
  // The seconds run by themselves. A new picture every 5 minutes moves the sky on, and sets the clock's first hour and the new day right.
  // A new picture at each full hour and 10 minutes after it, for the next 5 to 24 hours, as many as the memory of the size allows: the hour's digits are fixed text, and so is the 0 before a single minute.
  // So the clock stays right when iOS does not load the widget anew for hours, as at night. A zone that is 30 or 45 minutes off counts in.
  timeline(ctx) {
    const LATER = { small: 48, medium: 32, large: 28, extraLarge: 10, extraWide: 20 };
    const HOUR = 3600000, local = Number(formatOf("en-GB", { minute: "2-digit", timeZone: ctx.timeZone }).format(new Date(ctx.now))), shift = ((local - new Date(ctx.now).getUTCMinutes() + 60) % 60) * 60000;
    const hour = Math.floor((ctx.now + shift) / HOUR) * HOUR - shift;
    return Array.from({ length: 50 }, (_, i) => hour + Math.floor(i / 2) * HOUR + (i % 2) * 600000).filter(at => at > ctx.now).slice(0, LATER[ctx.family] || 12).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    const f = ctx.family, k = facts(ctx), W = ctx.width, H = ctx.height, xl = f === "extraLarge";
    const veil = k.veil;
    // A photo of the season and the time of day, under a dark veil, so that the white words stay readable.
    const root = (...kids) => ZStack({ fullBleed: true, padding: 0, containerBackground: { mesh: SKY[k.sky] }, tint: SUN, color: INK, ...FULL }, Image(k.photo, { mode: "fill", width: W, height: H }), Rectangle({ fill: { color: veil[0], opacity: veil[1] }, width: W, height: H }), effect(k.kind, W, H, k.minute),
      VStack({ align: "leading", spacing: 0, padding: 20, ...FULL, frameAlign: "topLeading" }, kids));
    const time = (font, o = {}) => HStack({ spacing: 0, ...o }, T(k.hh, font, "bold", { monospacedDigit: true, accentable: true }), T(k.lead, font, "thin", { monospacedDigit: true }), Text({ date: k.base, style: "timer", font, weight: "thin", color: INK, monospacedDigit: true, lineLimit: 1, fixedSize: true, ...NARROW }));
    // The moon is drawn here, not loaded: the person's moon pictures did not load on the phone. A dark disc, and over it the lit part: half the disc and an elliptic edge.
    const litPath = turn => { const c = Math.cos(2 * Math.PI * turn), wax = turn < 0.5, e = r3((wax ? c : -c) * 0.5), K = 0.552, x = v => r3(0.5 + v);
      return wax ? [["M", 0.5, 0], ["A", 0.5, 0.5, 0.5, -90, 90], ["C", x(e * K), 1, x(e), x(0.5 * K), x(e), 0.5], ["C", x(e), x(-0.5 * K), x(e * K), 0, 0.5, 0], ["Z"]]
        : [["M", 0.5, 1], ["A", 0.5, 0.5, 0.5, 90, 270], ["C", x(e * K), 0, x(e), x(-0.5 * K), x(e), 0.5], ["C", x(e), x(0.5 * K), x(e * K), 1, 0.5, 1], ["Z"]]; };
    const moonPic = size => ZStack({ width: size, height: size, label: "Луна", ...(k.south ? { rotation: 180 } : {}) }, Circle({ fill: "#FFFFFF38", width: size, height: size }), Path({ d: litPath(k.moonTurn), fill: "#F2EAD3", width: size, height: size }));
    // The clock with the moon of today at its right, in each size. The moon is as tall as the digits of the clock.
    const clock = (font, o = {}, size = Math.round(font * 0.72)) => HStack({ align: "center", spacing: 0, maxWidth: "infinity", ...o }, time(font, { layoutPriority: 1 }), Spacer({ minLength: 2 }), moonPic(size));
    const glyph = size => (k.w ? pic(k.code, k.isDay, size, k.kind === "blizzard") : Icon("cloud", { font: size * 0.8, color: INK, label: "Погода" }));
    const today = k.rows(1)[0].d, range = today ? deg(today.hi) + " / " + deg(today.lo) : "—";
    const side = size => VStack({ align: "trailing", spacing: 0 }, glyph(size), T(k.tempNow, 28, "light", { contentTransition: "numericText", fixedSize: true }), T(range, 13, "regular", { color: SOFT, fixedSize: true }));
    const fact = (icon, label, value) => HStack({ spacing: 4 }, Icon(icon, { font: 15, color: SOFT, label }), T(value, 13, "regular", { fixedSize: true }));
    const stats = o => HStack({ spacing: 0, maxWidth: "infinity", ...o }, fact("thermometer", "Ощущается", k.feels), Spacer({ minLength: 4 }), fact("wind", "Ветер", k.wind), Spacer({ minLength: 4 }), fact("drop", "Влажность", k.hum), Spacer({ minLength: 4 }), fact("gauge", "Давление", k.press));
    // The day's temperature large and bold, the night's small and light, a step lower at its right.
    const dayNight = (x, font) => (font > 15
      ? VStack({ align: "trailing", spacing: 0 }, T(x.d ? deg(x.d.hi) : "—", font, "bold", { fixedSize: true }), T(x.d ? deg(x.d.lo) : "—", 13, "light", { color: SOFT, fixedSize: true, offset: { x: 6, y: -2 } }))
      : HStack({ align: "bottom", spacing: 2 }, T(x.d ? deg(x.d.hi) : "—", font, "bold", { fixedSize: true }), T(x.d ? deg(x.d.lo) : "—", 13, "light", { color: SOFT, fixedSize: true, offset: { x: 0, y: 3 } })));
    // A day: the weekday at the left of its picture, the day of the month at the right, the high and the low under them.
    const column = (x, h = 34) => VStack({ spacing: 2, maxWidth: "infinity" }, HStack({ spacing: 3 }, T(cap(sayDay(x.day, LOCALE, { weekday: "short" })), 13, "regular", { color: SOFT, fixedSize: true }), ZStack({ width: 24, height: h }, x.d ? pic(x.d.code, true, 24) : null), T(partsOf(x.day).n, 13, "regular", { color: SOFT, fixedSize: true })), dayNight(x, 20));
    const days = (n, o, h) => HStack({ align: "top", spacing: 0, maxWidth: "infinity", ...o }, k.rows(n, 1).map(x => column(x, h)));   // from tomorrow: today stands beside the clock
    // The later days as rows of one height: the date, the weather's icon, its word, the high and the low.
    const table = (n, from, o, pitch = 36) => VStack({ spacing: 0, maxWidth: "infinity", ...o }, k.rows(n, from).map(x => HStack({ spacing: 8, height: pitch, maxWidth: "infinity" },
      T(cap(sayDay(x.day, LOCALE, { weekday: "short", day: "numeric" })), 15, "regular", { width: 60, frameAlign: "leading" }),
      Icon(x.d ? iconOf(x.d.code, true) : "cloud", { font: 17, color: INK, width: 22, hidden: !x.d }),
      T(x.d ? word(x.d.code) : "—", 15, "regular", { color: SOFT, ...LEFT }), T(x.d ? deg(x.d.hi) + " / " + deg(x.d.lo) : "—", 15, "regular", { textAlign: "trailing", width: 96, frameAlign: "trailing" }))));
    if (f === "small") return root(HStack({ spacing: 8, maxWidth: "infinity" }, T(k.place, 13, "medium", { minScale: 0.85, ...LEFT }), glyph(24)), clock(20, up(6)),
      T(k.weekdayShort + ", " + k.dateShort + "\nНеделя " + k.wk, 13, "regular", { lineLimit: 2, lineGap: 3, textAlign: "leading", ...up(10), ...LEFT }), T(k.nowShort, 13, "regular", { color: SOFT, ...up(6), ...LEFT }));
    // Medium in 3 bands that fill the height: the clock with the date beside the weather now, the row of facts, the days.
    if (f === "medium") return root(HStack({ align: "top", spacing: 8, maxWidth: "infinity" },
        VStack({ align: "leading", spacing: 0, ...LEFT }, clock(34), T(k.weekdayShort + ", " + k.dateLong + " · неделя " + k.wk, 13, "regular", { minScale: 0.85, ...LEFT })),
        glyph(40), VStack({ align: "trailing", spacing: 0 }, T(k.tempNow, 28, "light", { contentTransition: "numericText", fixedSize: true }), T(k.word, 13, "regular", { color: SOFT, fixedSize: true }))),
      stats(up(4)),
      HStack({ spacing: 0, maxWidth: "infinity", ...up(5) }, k.rows(5, 1).map(x => VStack({ spacing: 0, maxWidth: "infinity" },
        HStack({ spacing: 3 }, T(cap(sayDay(x.day, LOCALE, { weekday: "short" })), 13, "regular", { color: SOFT, fixedSize: true }), x.d ? pic(x.d.code, true, 18) : null, T(partsOf(x.day).n, 13, "regular", { color: SOFT, fixedSize: true })),
        dayNight(x, 15)))));
    // The clock takes the whole top, as large as the width allows. Under it the place and the date at the left, the weather now at the right.
    const head = VStack({ align: "leading", spacing: 0, maxWidth: "infinity" }, clock(60),
      HStack({ align: "top", spacing: 8, maxWidth: "infinity", ...up(2) }, VStack({ align: "leading", spacing: 0, ...LEFT }, T(k.place, 15, "medium", { minScale: 0.7, ...LEFT }),
        T(k.weekday + ", " + k.dateLong, 15, "regular", { minScale: 0.8, ...LEFT }), T(k.word + " · неделя " + k.wk, 15, "regular", { color: SOFT, ...LEFT })),
        glyph(48), VStack({ align: "trailing", spacing: 0 }, T(k.tempNow, 28, "light", { contentTransition: "numericText", fixedSize: true }), T(range, 13, "regular", { color: SOFT, fixedSize: true }))));
    const dayLine = o => T(k.dayLine, 13, "regular", { color: SOFT, minScale: 0.85, ...o, ...LEFT });
    const sunLine = o => T(k.sunText + (k.pop ? " · " + k.pop : ""), 13, "regular", { color: SOFT, minScale: 0.85, ...o, ...LEFT });
    if (f === "extraWide") return root(HStack({ align: "top", spacing: 32, maxWidth: "infinity" },
      VStack({ align: "leading", spacing: 0, ...LEFT }, head, stats(up(12)), sunLine(up(8)), dayLine(up(6)), T(k.yearLine, 13, "regular", { color: SOFT, ...up(8), ...LEFT })),
      VStack({ spacing: 0, ...LEFT }, days(5, {}), table(5, 6, up(24)))));
    if (!xl) return root(head, stats(up(12)), sunLine(up(8)), dayLine(up(6)), days(5, up(14)));
    // Extra large only: at the bottom the month as a grid, Monday first, with the ISO week numbers in the first column, beside the later days.
    // The lines stand closer than in large, the later days are a table as before, and the month's grid is the last block, at the very bottom, over the whole width.
    // The grid shows only the weeks that the month has, in large digits, and stands at the very bottom. A month of 6 weeks gets a smaller face, so that it fits the same room.
    const p = partsOf(k.today), first = dayAt(p.year, p.month, 1), last = dayAt(p.year, p.month + 1, 1) - 1, start = first - (partsOf(first).weekday + 6) % 7, thisWeek = k.today - (partsOf(k.today).weekday + 6) % 7;
    const weeks = Math.ceil((last - start + 1) / 7), CF = weeks > 5 ? 13 : 15, RH = weeks > 5 ? 15 : 18, WK = 28, DARK = "#0B1524";
    // All 8 phases of the moon that fall in the month, as a small mark at the upper right of their day: a ring for the new moon, a disc for the full one, else the lit part.
    const phases = {}; nextMoonPhases((first - 1) * DAY, 6).forEach(m => { phases[dayOf(m.at, ctx.timeZone)] = MOON_NAMES.indexOf(m.name); });
    daysFrom(first, last - first + 1).forEach(d => { const a = moonAt(d * DAY, ctx.timeZone).turn, b = moonAt((d + 1) * DAY, ctx.timeZone).turn; [1, 3, 5, 7].forEach(j => { if (a < j / 8 && b >= j / 8 && phases[d] == null) phases[d] = j; }); });
    const moonDot = n => ZStack({ width: 8, height: 8, offset: { x: 15, y: -4 }, ...(k.south ? { rotation: 180 } : {}), label: MOON_RU[n] },
      n === 0 ? Circle({ stroke: INK, lineWidth: 1, width: 7, height: 7 }) : n === 4 ? Circle({ fill: INK, width: 8, height: 8 }) : [Circle({ fill: "#FFFFFF40", width: 8, height: 8 }), Path({ d: litPath(n / 8), fill: INK, width: 8, height: 8 })]);
    const cell = (s, weight, o = {}) => T(s, CF, weight, { maxWidth: "infinity", height: RH, textAlign: "center", ...o });
    const mark = (s, weight, o = {}) => T(s, CF, weight, { color: SUN, width: WK, height: RH, textAlign: "leading", frameAlign: "leading", ...o });
    const line = (wk, cells) => HStack({ spacing: 0, height: RH, maxWidth: "infinity" }, wk, cells);
    const week = ws => line(mark(weekNumber(ws), ws === thisWeek ? "bold" : "regular"),
      daysFrom(ws, 7).map(d => (d === k.today ? ZStack({ maxWidth: "infinity", height: RH }, Capsule({ fill: INK, width: RH + 6, height: RH }), T(partsOf(d).n, CF, "bold", { color: DARK }))
        : d < first || d > last ? cell(partsOf(d).n, "regular", { hidden: true })
        : ZStack({ maxWidth: "infinity", height: RH }, T(partsOf(d).n, CF, holidayOf(d) ? "bold" : "regular", { color: holidayOf(d) ? FEAST : INK }), phases[d] == null ? null : moonDot(phases[d])))));
    // Under the grid: the holidays of the month, or the next one.
    const feasts = daysFrom(first, last - first + 1).filter(holidayOf), next = daysFrom(k.today, 366).find(holidayOf);
    const feastLine = feasts.length ? feasts.filter((d, i) => holidayOf(d) !== holidayOf(feasts[i - 1])).map(d => partsOf(d).n + " — " + holidayOf(d)).join(" · ") : next ? "Праздник: " + sayDay(next, LOCALE, { day: "numeric", month: "short" }) + " — " + holidayOf(next) : "";
    const month = VStack({ spacing: 0, maxWidth: "infinity" }, line(mark("№", "regular"), daysFrom(start, 7).map(d => cell(cap(sayDay(d, LOCALE, { weekday: "short" })), "regular", { color: SOFT }))), daysFrom(0, weeks).map(i => week(start + 7 * i)), T(feastLine, 13, "regular", { color: FEAST, height: 16, lineLimit: 1, minScale: 0.8, ...LEFT }));
    return root(VStack({ spacing: 0, maxWidth: "infinity", layoutPriority: 1 }, head), stats(up(4)), HStack({ spacing: 8, maxWidth: "infinity", ...up(4) }, sunLine({}), T(k.yearLine, 13, "regular", { color: SOFT, fixedSize: true })), dayLine(up(3)), Spacer({ minLength: 0 }), days(5, up(4), 24), Spacer({ minLength: 0 }), table(5, 6, up(2), 22), Spacer({ minLength: 0 }), month);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const k = facts(ctx); return VStack({ spacing: 0 }, Icon(k.icon, { font: 17, label: "Погода" }), Text(k.tempNow, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const k = facts(ctx), next = k.tomorrow;
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
        Text(k.weekdayShort + ", " + sayDay(k.today, LOCALE, { day: "numeric", month: "short" }) + " · нед. " + k.wk, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(k.nowShort, { font: 15, lineLimit: 1 }),
        Text(next ? "Завтра " + deg(next.hi) + "/" + deg(next.lo) : "Прогноза пока нет", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => { const k = facts(ctx); return Text("Неделя " + k.wk + (k.w ? " · " + k.nowShort.split(" ").slice(0, 2).join(" ") : "")); },
  },
};
