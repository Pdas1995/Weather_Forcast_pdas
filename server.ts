import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Shared Gemini Client Lazy Initializer
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required but missing. Please set it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON
  app.use(express.json());

  // 1. Geocoding Proxy Route
  // Converts city name into latitude/longitude using Open-Meteo Geocoding API
  app.get("/api/geocode", async (req, res) => {
    try {
      const q = req.query.q;
      if (!q || typeof q !== "string") {
        return res.status(400).json({ error: "Query parameter 'q' is required" });
      }

      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Open-Meteo Geocoding returned status ${response.status}`);
      }

      const data = await response.json();
      return res.json(data);
    } catch (error: any) {
      console.error("Geocoding error:", error);
      return res.status(500).json({ error: error.message || "Failed to search for city" });
    }
  });

  // 2. Weather Proxy Route
  // Fetches current weather and 7-day forecast data from Open-Meteo Forecast API
  app.get("/api/weather", async (req, res) => {
    try {
      const { latitude, longitude } = req.query;
      if (!latitude || !longitude) {
        return res.status(400).json({ error: "Parameters 'latitude' and 'longitude' are required" });
      }

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum,rain_sum,showers_sum,snowfall_sum,precipitation_probability_max,windspeed_10m_max&timezone=auto`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Open-Meteo Forecast returned status ${response.status}`);
      }

      const data = await response.json();
      return res.json(data);
    } catch (error: any) {
      console.error("Weather fetch error:", error);
      return res.status(500).json({ error: error.message || "Failed to retrieve weather data" });
    }
  });

  // 3. AI Weather Intelligence Endpoint
  // Uses Gemini-3.5-flash to generate highly personalized weather analysis & recommendations
  app.post("/api/intelligence", async (req, res) => {
    try {
      const { weatherData, locationName } = req.body;
      if (!weatherData) {
        return res.status(400).json({ error: "Missing 'weatherData' in request body." });
      }

      // Check if GEMINI_API_KEY is present; if not, use a highly intelligent fallback algorithm
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
        console.warn("GEMINI_API_KEY is not defined. Utilizing algorithmic rule-based fallback weather intelligence.");

        const currentTemp = weatherData.current_weather?.temperature ?? 20;
        const windSpeed = weatherData.current_weather?.windspeed ?? 10;
        const wmoCode = weatherData.current_weather?.weathercode ?? 0;
        
        // Base structures
        let summary = `Expect a moderate day of around ${Math.round(currentTemp)}°C with gentle wind speeds of ${windSpeed} km/h. Favorable high-altitude pressure keeps weather conditions highly stable.`;
        let todayClothing = "Wear comfortable casual layered clothing (e.g. a soft cotton tee paired with a denim jacket or a breathable crewneck sweater).";
        let keyItems = ["Polarized Sunglasses", "Comfortable Sneakers"];
        let activities = [
          { name: "Outdoor Fitness / Running", status: "Highly Recommended", reason: "Excellent moderate temperatures and stable wind profiles are ideal for high-intensity cardio." },
          { name: "Patio Dining & Coffee", status: "Highly Recommended", reason: "The air is calm, making outdoor hospitality comfortable and relaxing today." },
          { name: "Daily Road Travel", status: "Highly Recommended", reason: "High atmospheric visibility is present across all regional transit routes." }
        ];
        let travelHazards: string[] = [];
        let smartTip = "Peak conditions today are concentrated in the early afternoon. Plan any outdoor walks or tasks between 12:00 PM and 3:00 PM.";

        // Cold Weather override
        if (currentTemp < 10) {
          summary = `Expect chilly conditions at around ${Math.round(currentTemp)}°C. Winds are blowing at ${windSpeed} km/h. Layer up to avoid wind chill during outdoor exposure.`;
          todayClothing = "Thick thermal base layer, insulated down coat, soft wool beanie, and protective gloves.";
          keyItems = ["Insulated Gloves", "Warm Scarf", "Lip Balm"];
          activities = [
            { name: "Outdoor Fitness / Running", status: "Possible", reason: "Keep workouts short and maintain high heart-rates, or substitute with indoor stretching." },
            { name: "Patio Dining & Coffee", status: "Not Recommended", reason: "Sub-optimal cold conditions make cozy indoor dining a much warmer choice." },
            { name: "Daily Road Travel", status: "Possible", reason: "Watch out for black ice on elevated bridges and cold tires during early morning hours." }
          ];
          smartTip = "Cold air can drain smart device batteries rapidly. Store your phone in an inner pocket close to your body heat.";
        } 
        // Hot Weather override
        else if (currentTemp > 28) {
          summary = `Expect hot weather peaking at around ${Math.round(currentTemp)}°C. Light winds of ${windSpeed} km/h will offer minimal relief. Stay well hydrated.`;
          todayClothing = "Lightweight, loose-fitting cotton or linen shirts, shorts, and breathable open footwear.";
          keyItems = ["SPF 50+ Sunscreen", "UV Sunglasses", "Insulated Water Flask"];
          activities = [
            { name: "Outdoor Fitness / Running", status: "Not Recommended", reason: "Elevated temperatures present risk of heat exhaustion. Stay in air-conditioned facilities." },
            { name: "Patio Dining & Coffee", status: "Possible", reason: "Pleasant under deep shade with refreshing cool drinks, but avoid direct sun." },
            { name: "Daily Road Travel", status: "Highly Recommended", reason: "Dry asphalt guarantees optimal braking parameters, though cabin AC check is recommended." }
          ];
          smartTip = "Limit strenuous direct sun exposure between 11:00 AM and 3:30 PM when the solar UV index reaches its peak.";
        }

        // Wet Weather override
        const rainCodes = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
        const snowCodes = [71, 73, 75, 77, 85, 86];

        if (rainCodes.includes(wmoCode)) {
          summary = `Active precipitation is currently observed. Ambient temperature is near ${Math.round(currentTemp)}°C with wind gusts up to ${windSpeed} km/h.`;
          todayClothing = "Waterproof windbreaker or heavy rain shell, water-resistant leather boots, and quick-drying pants.";
          keyItems = ["Windproof Umbrella", "Waterproof Backpack Cover"];
          activities = [
            { name: "Outdoor Fitness / Running", status: "Not Recommended", reason: "Slippery wet pavements present physical hazards. Prioritize indoor gym routines." },
            { name: "Patio Dining & Coffee", status: "Not Recommended", reason: "Rainfall makes outdoor tables unusable unless they are fully enclosed." },
            { name: "Daily Road Travel", status: "Possible", reason: "Wet pavement reduces tire traction. Maintain safe braking distances and turn on headlamps." }
          ];
          travelHazards.push("Hydroplaning risk on major highways and low-lying underpasses due to pooling rain.");
          smartTip = "Storm cells tend to fluctuate. Check a live radar feed to time outdoor runs during expected dry breaks.";
        } else if (snowCodes.includes(wmoCode)) {
          summary = `Active winter snowfall is recorded today. Ambient temperature is near freezing at ${Math.round(currentTemp)}°C with wind speeds of ${windSpeed} km/h.`;
          todayClothing = "Thermal layered parka, thick wool socks, and snow boots with rugged deep-tread rubber grips.";
          keyItems = ["Thermal Beanie", "Thick Snow Boots", "Insulated Mug"];
          activities = [
            { name: "Outdoor Fitness / Running", status: "Not Recommended", reason: "Accumulating snow and ice present significant slipping hazards." },
            { name: "Patio Dining & Coffee", status: "Not Recommended", reason: "Outdoor hospitality is suspended due to severe sub-zero winter settings." },
            { name: "Daily Road Travel", status: "Not Recommended", reason: "Snow and slush reduce visibility and traction. Delay non-essential travel if possible." }
          ];
          travelHazards.push("Slush build-up, black ice, and severely reduced visibility. Heavy traffic delays expected.");
          smartTip = "Sprinkle coarse salt or sand over walkways early to prevent soft snow from freezing into a solid ice sheet.";
        }

        // Highlight key activation tip
        summary += " [Note: Set your GEMINI_API_KEY in Settings > Secrets to unlock personalized generative AI insight.]";

        return res.json({
          summary,
          clothing: {
            today: todayClothing,
            keyItems
          },
          activities,
          travelHazards,
          smartTip
        });
      }

      // Initialize Gemini Client Lazily
      const ai = getAiClient();

      const prompt = `
Analyze this weather forecast for "${locationName || "this location"}" and provide intelligent, highly actionable recommendations.

Current Weather:
- Temperature: ${weatherData.current_weather?.temperature}°C
- Windspeed: ${weatherData.current_weather?.windspeed} km/h
- Weather Code (WMO): ${weatherData.current_weather?.weathercode}

Daily 7-Day Forecast:
- Dates: ${weatherData.daily?.time?.join(", ")}
- Max Temps: ${weatherData.daily?.temperature_2m_max?.map((t: number) => t + "°C").join(", ")}
- Min Temps: ${weatherData.daily?.temperature_2m_min?.map((t: number) => t + "°C").join(", ")}
- Max Apparent (Feels Like) Temps: ${weatherData.daily?.apparent_temperature_max?.map((t: number) => t + "°C").join(", ")}
- Max Precip Probabilities: ${weatherData.daily?.precipitation_probability_max?.map((p: number) => p + "%").join(", ")}
- Max Wind speeds: ${weatherData.daily?.windspeed_10m_max?.map((w: number) => w + " km/h").join(", ")}

WMO Weather Code Guide:
- 0: Clear sky
- 1, 2, 3: Mainly clear, partly cloudy, and overcast
- 45, 48: Fog and depositing rime fog
- 51, 53, 55: Drizzle: Light, moderate, and dense intensity
- 56, 57: Freezing Drizzle: Light and dense intensity
- 61, 63, 65: Rain: Slight, moderate and heavy intensity
- 66, 67: Freezing Rain: Light and heavy intensity
- 71, 73, 75: Snow fall: Slight, moderate, and heavy intensity
- 77: Snow grains
- 80, 81, 82: Rain showers: Slight, moderate, and violent
- 85, 86: Snow showers slight and heavy
- 95: Thunderstorm: Slight or moderate
- 96, 99: Thunderstorm with slight and heavy hail

Please output structured advice addressing summary, clothing today, key gear items, recommended/not-recommended daily activities with logical reasons, travel/commute hazards, and a unique, highly actionable smart tip.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an elite Weather Intelligence Agent. Your goal is to translate meteorological numbers into high-value, practical, and highly specific daily/weekly planning advice. Avoid generic boilerplates like 'stay hydrated' unless severe heat is present. Be incredibly specific to the numbers.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: "A friendly, conversational 2-3 sentence overview of what to expect from the weather today and this week.",
              },
              clothing: {
                type: Type.OBJECT,
                properties: {
                  today: {
                    type: Type.STRING,
                    description: "Specific details on what to wear today based on the temperature, wind, and precipitation.",
                  },
                  keyItems: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "List of 2-4 key accessories or items to bring (e.g., 'Windproof Umbrella', 'UV Sunglasses', 'Warm Scarf').",
                  },
                },
                required: ["today", "keyItems"],
              },
              activities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING, description: "Name of the activity (e.g., Outdoor Sports, Patio Dining, Driving, Stargazing)." },
                    status: { type: Type.STRING, description: "One of: 'Highly Recommended', 'Possible', 'Not Recommended'." },
                    reason: { type: Type.STRING, description: "Brief explanation of why based on weather variables." }
                  },
                  required: ["name", "status", "reason"]
                },
                description: "A list of 3-4 standard daily/weekly activities mapped to their feasibility.",
              },
              travelHazards: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Any active road alerts, delays, or safety risks (e.g., 'Hydroplaning risk during heavy afternoon rain', 'High wind sheer on bridges'). Keep empty if none.",
              },
              smartTip: {
                type: Type.STRING,
                description: "A highly actionable, non-obvious life-hack tip based on this specific forecast (e.g., 'Rain probability is lowest between 9 AM and 11 AM; do your outdoor activities then').",
              }
            },
            required: ["summary", "clothing", "activities", "travelHazards", "smartTip"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("No response text returned from Gemini");
      }

      const intelligenceData = JSON.parse(responseText.trim());
      return res.json(intelligenceData);
    } catch (error: any) {
      console.error("Gemini Intelligence generation error:", error);
      return res.status(500).json({ error: error.message || "Failed to generate AI Weather Intelligence recommendations" });
    }
  });

  // 4. Vite Dev Server vs Production Static Serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve index.html for all non-API paths
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Weather Intelligence server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Critical server startup error:", err);
});
