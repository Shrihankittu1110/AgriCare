import axios from 'axios';
import { config } from '../../config/env.js';

export const getOpenWeather = async (latitude, longitude, locationName = 'Selected Farm') => {
  if (!config.weatherApiKey) {
    throw new Error('OpenWeather API key not configured.');
  }

  try {
    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);

    const url = 'https://api.openweathermap.org/data/2.5/forecast';
    const params = {
      lat,
      lon,
      appid: config.weatherApiKey,
      units: 'metric',
    };

    const res = await axios.get(url, { params, timeout: 8000 });
    const data = res.data;

    const first = data.list[0];
    const current = {
      temperature: Math.round(first.main.temp),
      feelsLike: Math.round(first.main.feels_like),
      humidity: first.main.humidity,
      precipitation: first.rain ? (first.rain['3h'] || 0) : 0,
      windSpeed: Math.round(first.wind.speed * 3.6), // convert m/s to km/h
      weatherCode: first.weather[0].id,
      description: first.weather[0].description,
      icon: 'cloud-sun',
      timestamp: first.dt_txt,
    };

    // Aggregate by day for 5-day forecast (accurate max rain prob, total mm, max wind, representative condition)
    const dailyMap = new Map();
    data.list.forEach((item) => {
      const day = item.dt_txt.split(' ')[0];
      const rain3h = item.rain?.['3h'] || 0;
      const windKmh = Math.round((item.wind?.speed || 0) * 3.6);
      const popPct = item.pop ? Math.round(item.pop * 100) : 0;
      const desc = item.weather?.[0]?.description || 'Clear sky';
      const code = item.weather?.[0]?.id || 800;

      if (!dailyMap.has(day)) {
        dailyMap.set(day, {
          date: day,
          temps: [item.main.temp],
          descriptions: [desc],
          rainProb: popPct,
          precipitationSum: rain3h,
          windSpeedMax: windKmh,
          weatherCode: code,
        });
      } else {
        const existing = dailyMap.get(day);
        existing.temps.push(item.main.temp);
        existing.rainProb = Math.max(existing.rainProb, popPct);
        existing.precipitationSum += rain3h;
        existing.windSpeedMax = Math.max(existing.windSpeedMax, windKmh);
        // Prefer midday/rainy condition over plain clear sky if significant
        if (code < 800 && existing.weatherCode >= 800) {
          existing.weatherCode = code;
          existing.descriptions[0] = desc;
        }
      }
    });

    const forecast = Array.from(dailyMap.values()).slice(0, 7).map((d) => ({
      date: d.date,
      tempMax: Math.round(Math.max(...d.temps)),
      tempMin: Math.round(Math.min(...d.temps)),
      precipitationProbability: d.rainProb,
      precipitationSum: Math.round(d.precipitationSum * 10) / 10,
      windSpeedMax: d.windSpeedMax,
      weatherCode: d.weatherCode,
      description: d.descriptions[0] || 'Clear sky',
      icon: d.weatherCode < 600 ? 'rain' : d.weatherCode < 800 ? 'cloud' : 'sun',
    }));

    return {
      provider: 'OpenWeatherMap API',
      location: {
        name: locationName || data.city.name,
        latitude: lat,
        longitude: lon,
      },
      current,
      forecast,
    };
  } catch (err) {
    console.error('[OpenWeather] API request failed:', err.message);
    throw new Error(`OpenWeather API error: ${err.message}`);
  }
};
