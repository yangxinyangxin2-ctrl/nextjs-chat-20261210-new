# Next.js Chat Template

A modern AI chat application built with Next.js 16, featuring real-time conversations with multiple AI models.

## 🚀 Features

- 💬 **Real-time Chat** - Streaming responses for smooth conversation flow
- 🤖 **Multiple AI Models** - Support for various AI models
- 📝 **Conversation History** - Save and manage chat sessions
- 🎨 **Modern UI** - Clean, responsive design with Tailwind CSS
- ⚡️ **Next.js 16** - Latest features with App Router
- 🔷 **TypeScript** - Full type safety
- 📱 **Responsive Design** - Works on all devices

## 🏁 Quick Start

### Installation

```bash
# Install dependencies
npm install
```

### AI Gateway configuration

Before running locally, copy `.env.example` to `.env.local` and set `AI_GATEWAY_BASE_URL` and `AI_GATEWAY_API_KEY`. The server loads models from `GET <base URL>/models` and places the preferred model first when it appears in the list. The chat page selects the first returned model. If the list is empty or unavailable, chat uses the gateway default. Omitted or blank model IDs use `@iga/dola-seed-evolving` by default. Optionally set `AI_GATEWAY_MODEL` to override the preferred model. BytePlus IGA Pages injects both variables when the project is bound to AI Gateway.

### Development

```bash
# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

### Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

### Deployment

```bash
bp-iga pages build
bp-iga pages deploy
```
