/** Current weather from Open-Meteo (free, no API key). */

export type WeatherKind = "clear" | "partly" | "cloudy" | "fog" | "rain" | "storm" | "snow";

export interface Weather {
  tempF: number;
  kind: WeatherKind;
  label: string;
  night: boolean;
  /** Where the reading is for: "near you" or the fallback city. */
  place: string;
}

/** Fallback when location is denied or unavailable — the race city. */
export const SF = { lat: 37.77, lon: -122.42, place: "San Francisco" };

/** WMO weather code → our 7 drawable kinds + a short label. */
export function describe(code: number, night: boolean): { kind: WeatherKind; label: string } {
  if (code === 0) return { kind: "clear", label: night ? "Clear" : "Sunny" };
  if (code === 1) return { kind: "partly", label: "Mostly clear" };
  if (code === 2) return { kind: "partly", label: "Partly cloudy" };
  if (code === 3) return { kind: "cloudy", label: "Cloudy" };
  if (code === 45 || code === 48) return { kind: "fog", label: "Foggy" };
  if (code >= 51 && code <= 57) return { kind: "rain", label: "Drizzle" };
  if (code >= 61 && code <= 67) return { kind: "rain", label: "Rain" };
  if (code >= 80 && code <= 82) return { kind: "rain", label: "Showers" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { kind: "snow", label: "Snow" };
  if (code >= 95) return { kind: "storm", label: "Thunderstorms" };
  return { kind: "cloudy", label: "Cloudy" };
}

export async function fetchWeather(lat: number, lon: number, place: string): Promise<Weather> {
  // Rounded to ~1 km: enough for weather, no need to send an exact location.
  const q = `latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=temperature_2m,weather_code,is_day&temperature_unit=fahrenheit&timezone=auto`;
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
  if (!r.ok) throw new Error(`Weather service error ${r.status}`);
  const j = await r.json();
  const c = j?.current;
  if (!c || typeof c.temperature_2m !== "number") throw new Error("Unexpected weather response");
  const night = c.is_day === 0;
  return { tempF: Math.round(c.temperature_2m), night, place, ...describe(c.weather_code, night) };
}

/** Device location, or null if denied / unavailable / slow. Never throws. */
export function locate(): Promise<{ lat: number; lon: number } | null> {
  if (!("geolocation" in navigator)) return Promise.resolve(null);
  return new Promise((resolve) =>
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => resolve(null),
      { timeout: 8000, maximumAge: 30 * 60 * 1000, enableHighAccuracy: false },
    ),
  );
}
