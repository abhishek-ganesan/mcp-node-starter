import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const NWS_API_BASE = "https://api.weather.gov";
const USER_AGENT = "weather-app/1.0";

// Create server instance
const server = new McpServer({
  name: "weather",
  version: "1.0.0",
  // capabilities: {
  //   resources: {},
  //   tools: {},
  // },
});



// Helper function for making NWS API requests
async function makeNWSRequest<T>(url: string): Promise<T | null> {
  const headers = {
    "User-Agent": USER_AGENT,
    Accept: "application/geo+json",
  };

  try {
    const response = await fetch(url, { headers });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error("Error making NWS request:", error);
    return null;
  }
}

interface AlertFeature {
  properties: {
    event?: string;
    areaDesc?: string;
    severity?: string;
    status?: string;
    headline?: string;
  };
}

// Format alert data
function formatAlert(feature: AlertFeature): string {
  const props = feature.properties;
  return [
    `Event: ${props.event || "Unknown"}`,
    `Area: ${props.areaDesc || "Unknown"}`,
    `Severity: ${props.severity || "Unknown"}`,
    `Status: ${props.status || "Unknown"}`,
    `Headline: ${props.headline || "No headline"}`,
    "---",
  ].join("\n");
}

interface ForecastPeriod {
  name?: string;
  temperature?: number;
  temperatureUnit?: string;
  windSpeed?: string;
  windDirection?: string;
  shortForecast?: string;
}

interface AlertsResponse {
  features: AlertFeature[];
}

interface PointsResponse {
  properties: {
    forecast?: string;
  };
}

interface ForecastResponse {
  properties: {
    periods: ForecastPeriod[];
  };
}

// wttr.in API interfaces
interface WttrCurrentCondition {
  temp_C: string;
  temp_F: string;
  FeelsLikeC: string;
  FeelsLikeF: string;
  humidity: string;
  weatherDesc: Array<{ value: string }>;
  windspeedKmph: string;
  winddir16Point: string;
  pressure: string;
  visibility: string;
  uvIndex: string;
}

interface WttrWeather {
  date: string;
  avgtempC: string;
  avgtempF: string;
  maxtempC: string;
  maxtempF: string;
  mintempC: string;
  mintempF: string;
  hourly: Array<{
    time: string;
    tempC: string;
    tempF: string;
    weatherDesc: Array<{ value: string }>;
    windspeedKmph: string;
    winddir16Point: string;
  }>;
}

interface WttrResponse {
  current_condition: WttrCurrentCondition[];
  nearest_area: Array<{
    areaName: Array<{ value: string }>;
    region: Array<{ value: string }>;
    country: Array<{ value: string }>;
    latitude: string;
    longitude: string;
  }>;
  weather: WttrWeather[];
}




// Register weather tools
server.tool(
  "get_alerts",
  "Get weather alerts for a state",
  {
    state: z.string().length(2).describe("Two-letter state code (e.g. CA, NY)"),
  },
  async ({ state }) => {
    const stateCode = state.toUpperCase();
    const alertsUrl = `${NWS_API_BASE}/alerts?area=${stateCode}`;
    const alertsData = await makeNWSRequest<AlertsResponse>(alertsUrl);

    if (!alertsData) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to retrieve alerts data",
          },
        ],
      };
    }

    const features = alertsData.features || [];
    if (features.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `No active alerts for ${stateCode}`,
          },
        ],
      };
    }

    const formattedAlerts = features.map(formatAlert);
    const alertsText = `Active alerts for ${stateCode}:\n\n${formattedAlerts.join("\n")}`;

    return {
      content: [
        {
          type: "text",
          text: alertsText,
        },
      ],
    };
  },
);

server.tool(
  "get_forecast",
  "Get weather forecast for a location",
  {
    latitude: z.number().min(-90).max(90).describe("Latitude of the location"),
    longitude: z
      .number()
      .min(-180)
      .max(180)
      .describe("Longitude of the location"),
  },
  async ({ latitude, longitude }) => {
    // Get grid point data
    const pointsUrl = `${NWS_API_BASE}/points/${latitude.toFixed(4)},${longitude.toFixed(4)}`;
    const pointsData = await makeNWSRequest<PointsResponse>(pointsUrl);

    if (!pointsData) {
      // Fallback to wttr.in for non-US locations
      const wttrData = await makeWttrRequest<WttrResponse>(
        `${latitude},${longitude}`,
      );

      if (wttrData && wttrData.current_condition?.[0]) {
        const current = wttrData.current_condition[0];
        const forecast = wttrData.weather?.[0];
        const area = wttrData.nearest_area?.[0];

        const locationName = area
          ? `${area.areaName?.[0]?.value || ""}, ${area.country?.[0]?.value || ""}`.trim()
          : `${latitude}, ${longitude}`;

        let forecastText = `Forecast for ${locationName}:\n\n`;
        forecastText += `Current Conditions:\n`;
        forecastText += `Temperature: ${current.temp_C}°C (${current.temp_F}°F)\n`;
        forecastText += `Feels like: ${current.FeelsLikeC}°C (${current.FeelsLikeF}°F)\n`;
        forecastText += `Conditions: ${current.weatherDesc?.[0]?.value || "Unknown"}\n`;
        forecastText += `Wind: ${current.windspeedKmph} km/h ${current.winddir16Point}\n`;
        forecastText += `Humidity: ${current.humidity}%\n\n`;

        if (forecast) {
          forecastText += `Today (${forecast.date}):\n`;
          forecastText += `High: ${forecast.maxtempC || forecast.avgtempC}°C (${forecast.maxtempF || forecast.avgtempF}°F)\n`;
          forecastText += `Low: ${forecast.mintempC || forecast.avgtempC}°C (${forecast.mintempF || forecast.avgtempF}°F)\n`;
        }

        return {
          content: [
            {
              type: "text",
              text: forecastText,
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: `Failed to retrieve weather data for coordinates: ${latitude}, ${longitude}. This location may not be supported.`,
          },
        ],
      };
    }

    const forecastUrl = pointsData.properties?.forecast;
    if (!forecastUrl) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to get forecast URL from grid point data",
          },
        ],
      };
    }

    // Get forecast data
    const forecastData = await makeNWSRequest<ForecastResponse>(forecastUrl);
    if (!forecastData) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to retrieve forecast data",
          },
        ],
      };
    }

    const periods = forecastData.properties?.periods || [];
    if (periods.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: "No forecast periods available",
          },
        ],
      };
    }

    // Format forecast periods
    const formattedForecast = periods.map((period: ForecastPeriod) =>
      [
        `${period.name || "Unknown"}:`,
        `Temperature: ${period.temperature || "Unknown"}°${period.temperatureUnit || "F"}`,
        `Wind: ${period.windSpeed || "Unknown"} ${period.windDirection || ""}`,
        `${period.shortForecast || "No forecast available"}`,
        "---",
      ].join("\n"),
    );

    const forecastText = `Forecast for ${latitude}, ${longitude}:\n\n${formattedForecast.join("\n")}`;

    return {
      content: [
        {
          type: "text",
          text: forecastText,
        },
      ],
    };
  },
);

// Helper function for making wttr.in API requests (international weather)
async function makeWttrRequest<T>(query: string): Promise<T | null> {
  try {
    const url = `https://wttr.in/${encodeURIComponent(query)}?format=j1`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error("Error making wttr.in request:", error);
    return null;
  }
}

// Register international weather tool
server.tool(
  "get_weather_by_city",
  "Get current weather and forecast for any city worldwide (supports city names, coordinates, or city,state,country format)",
  {
    location: z
      .string()
      .describe(
        "Location name (e.g. 'Bangalore,India', 'New York', 'London,UK') or coordinates (e.g. '12.9716,77.5946')",
      ),
  },
  async ({ location }) => {
    const weatherData = await makeWttrRequest<WttrResponse>(location);

    if (!weatherData) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to retrieve weather data for ${location}`,
          },
        ],
      };
    }

    const current = weatherData.current_condition?.[0];
    const area = weatherData.nearest_area?.[0];
    const forecast = weatherData.weather?.[0];

    if (!current) {
      return {
        content: [
          {
            type: "text",
            text: "No current weather data available",
          },
        ],
      };
    }

    const areaName =
      area?.areaName?.[0]?.value ||
      area?.region?.[0]?.value ||
      location;
    const country = area?.country?.[0]?.value || "";
    const locationName = country
      ? `${areaName}, ${country}`
      : areaName;

    // Format current conditions
    const currentText = [
      `Current Weather for ${locationName}:`,
      `Temperature: ${current.temp_C}°C (${current.temp_F}°F)`,
      `Feels like: ${current.FeelsLikeC}°C (${current.FeelsLikeF}°F)`,
      `Conditions: ${current.weatherDesc?.[0]?.value || "Unknown"}`,
      `Humidity: ${current.humidity}%`,
      `Wind: ${current.windspeedKmph} km/h (${current.winddir16Point})`,
      `Pressure: ${current.pressure} mb`,
      `Visibility: ${current.visibility} km`,
      `UV Index: ${current.uvIndex}`,
      "",
    ].join("\n");

    // Format today's forecast
    let forecastText = "";
    if (forecast) {
      const today = forecast.date;
      const maxTemp = forecast.maxtempC || forecast.avgtempC;
      const minTemp = forecast.mintempC || forecast.avgtempC;
      forecastText = [
        `Today's Forecast (${today}):`,
        `High: ${maxTemp}°C (${forecast.maxtempF || forecast.avgtempF}°F)`,
        `Low: ${minTemp}°C (${forecast.mintempF || forecast.avgtempF}°F)`,
        "",
      ].join("\n");
    }

    const fullText = currentText + forecastText;

    return {
      content: [
        {
          type: "text",
          text: fullText,
        },
      ],
    };
  },
);

// Handle unhandled promise rejections
process.on("unhandledRejection", (error) => {
  console.error("Unhandled promise rejection:", error);
  // Don't exit - let the server continue running
});

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);
  // Don't exit - let the server continue running
});

async function main() {
  try {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Weather MCP Server running on stdio");
  } catch (error) {
    console.error("Fatal error in main():", error);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});