# 🌤️ Weather MCP Server

A powerful [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server that provides comprehensive weather information, including forecasts, alerts, and current conditions for locations worldwide.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-v22.14-green.svg)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)

## ✨ Features

- **🌍 Global Weather Coverage**: Get weather data for any location worldwide
- **⚠️ Weather Alerts**: Retrieve active weather alerts for US states
- **📊 Detailed Forecasts**: Access comprehensive weather forecasts with temperature, wind, and conditions
- **🏙️ City-Based Queries**: Search weather by city name, coordinates, or city,state,country format
- **🇺🇸 US Weather Integration**: Uses National Weather Service (NWS) API for accurate US weather data
- **🌐 International Support**: Falls back to wttr.in API for locations outside the US

## 🚀 Quick Start

### Prerequisites

- Node.js v22.14.0 or higher
- npm or yarn

### Installation

1. Clone the repository:

```bash
git clone https://github.com/abhishek-ganesan/mcp-node-starter.git
cd mcp-node-starter
```

2. Install dependencies:

```bash
npm install
```

3. Build the project:

```bash
npm run build
```

## 📖 Usage

### Running the Server

The server runs on stdio and is designed to be used with MCP-compatible clients like Cursor.

**Development mode:**

```bash
npm start
```

**Production mode:**

```bash
node build/index.js
```

### Configuration

Add the server to your MCP configuration file (e.g., `~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "weather-server": {
      "command": "/path/to/node",
      "args": ["/path/to/mcp-node-starter/build/index.js"],
      "cwd": "/path/to/mcp-node-starter"
    }
  }
}
```

## 🛠️ Available Tools

### 1. `get_alerts`

Get weather alerts for a US state.

**Parameters:**

- `state` (string): Two-letter state code (e.g., "CA", "NY", "TX")

**Example:**

```json
{
  "state": "CA"
}
```

### 2. `get_forecast`

Get weather forecast for a location using coordinates.

**Parameters:**

- `latitude` (number): Latitude of the location (-90 to 90)
- `longitude` (number): Longitude of the location (-180 to 180)

**Example:**

```json
{
  "latitude": 37.7749,
  "longitude": -122.4194
}
```

### 3. `get_weather_by_city`

Get current weather and forecast for any city worldwide.

**Parameters:**

- `location` (string): Location name or coordinates
  - City name: `"New York"`
  - City, State, Country: `"Bangalore,India"`
  - Coordinates: `"12.9716,77.5946"`

**Example:**

```json
{
  "location": "London,UK"
}
```

## 📁 Project Structure

```
mcp-node-starter/
├── src/
│   └── index.ts          # Main server implementation
├── build/                # Compiled JavaScript output
├── package.json          # Project dependencies and scripts
├── tsconfig.json         # TypeScript configuration
└── README.md             # This file
```

## 🏗️ Development

### Scripts

- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Run the server in development mode using tsx

### Tech Stack

- **TypeScript**: Type-safe JavaScript
- **@modelcontextprotocol/sdk**: Official MCP SDK for Node.js
- **Zod**: Schema validation for tool parameters
- **NWS API**: National Weather Service API for US weather data
- **wttr.in**: International weather API

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the ISC License.

## 🙏 Acknowledgments

- [Model Context Protocol](https://modelcontextprotocol.io/) for the MCP specification
- [National Weather Service](https://www.weather.gov/) for US weather data
- [wttr.in](https://wttr.in/) for international weather data

## 📧 Contact

For issues and questions, please open an issue on [GitHub](https://github.com/abhishek-ganesan/mcp-node-starter/issues).

---

⭐ If you find this project useful, please consider giving it a star!
