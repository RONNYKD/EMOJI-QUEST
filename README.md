# Emoji Saloon Quest

A Wild West themed emoji guessing game built on Reddit's Devvit platform with AI-powered proximity detection.

## Overview

Emoji Saloon Quest is an interactive Reddit game where players decode emoji puzzles in a Western saloon setting. The game features AI-powered guess validation using Gemini 2.0 Flash, canvas-based shooting animations, and a ranking system that tracks player performance.

## Features

- **Daily Puzzles**: Five rotating emoji puzzles with Wild West themes
- **AI-Powered Proximity Detection**: Gemini 2.0 Flash API for intelligent guess validation
- **Spelling-Aware Scoring**: Distinguishes between typos and wrong answers
- **User-Specific State**: Per-user game progress using Reddit authentication
- **2D Canvas Animations**: Western-themed shooting animations for guess feedback
- **Ranking System**: Position tracking from 1-20 based on guess accuracy
- **Responsive Design**: Optimized for Reddit's webview environment
- **Fallback Support**: Client-side Levenshtein distance when AI is unavailable

## Technology Stack

### Frontend
- **React 18**: UI framework
- **TypeScript**: Type-safe development
- **Vite**: Build tool and development server
- **React Router**: Client-side routing
- **TailwindCSS**: Styling framework
- **Canvas API**: 2D shooting animations

### Backend
- **Express**: Server framework
- **Devvit Platform**: Reddit's developer platform
- **Redis**: State persistence
- **Gemini 2.0 Flash API**: AI-powered proximity checking

## Project Structure

```
emoji-quest/
├── src/
│   ├── client/              # React application
│   │   ├── components/      # Reusable UI components
│   │   ├── contexts/        # React contexts (User, Audio)
│   │   ├── hooks/           # Custom React hooks
│   │   ├── lib/             # Utility functions
│   │   ├── pages/           # Route components
│   │   ├── splash/          # Splash screen (vanilla JS)
│   │   └── App.tsx          # Main app component
│   ├── server/              # Express server
│   │   ├── core/            # Core server logic
│   │   └── index.ts         # Server entry point
│   └── shared/              # Shared types
├── assets/                  # Static assets
├── devvit.json             # Devvit configuration
└── package.json            # Dependencies
```

## Installation

### Prerequisites

- Node.js 22 or higher
- Reddit account with developer access
- Devvit CLI installed globally

### Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd emoji-quest
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` and add your Gemini API key:
```
GEMINI_API_KEY=your_actual_api_key_here
```

Get your Gemini API key from: https://aistudio.google.com/app/apikey

4. Log in to Devvit:
```bash
npm run login
```

**IMPORTANT**: Never commit your `.env` file or expose your API keys in source code.

## Development

### Local Development

Start the development server:
```bash
npm run dev
```

This opens a live preview on Reddit where you can test your changes in real-time.

### Building

Build both client and server:
```bash
npm run build
```

### Deployment

1. Upload the new version:
```bash
npx devvit upload
```

2. Install to a subreddit:
```bash
npx devvit install <subreddit-name>
```

Example:
```bash
npx devvit install emoji_quest
```

## Game Mechanics

### Puzzle System

Players have 5 attempts to guess the meaning of four emojis. Each puzzle follows a Wild West theme:

1. Cowboy
2. Train Robbery
3. Sheriff
4. Saloon
5. Gold Rush

### Proximity Scoring

Guesses are scored on a 0-100 scale:

- **95-100**: Correct or trivial typo
- **61-94**: Hot - Very close (synonyms, minor misspellings)
- **41-60**: Warm - Related concept
- **21-40**: Cold - Loosely related
- **0-20**: Freezing - Unrelated

### Ranking System

Players receive a rank from 1-20 based on their best guess:

- Ranks 1-3: Correct answers
- Ranks 4-8: Hot guesses
- Ranks 9-13: Warm guesses
- Ranks 14-17: Cold guesses
- Ranks 18-20: Freezing guesses

## API Endpoints

### Server Endpoints

#### GET /api/init
Initializes game state and returns user information.

**Response:**
```json
{
  "type": "init",
  "postId": "string",
  "count": 0,
  "username": "string"
}
```

#### POST /api/check-proximity
Validates a guess using AI and returns proximity score.

**Request:**
```json
{
  "guess": "string",
  "answer": "string"
}
```

**Response:**
```json
{
  "level": "correct" | "hot" | "warm" | "cold" | "freezing",
  "score": 0-100,
  "message": "string"
}
```

## State Management

### User Context

The `UserContext` fetches and stores the current Reddit username, enabling per-user game state isolation.

### Game State

Game state is stored in localStorage with user-scoped keys:
- Key format: `emojiQuest_{username}`
- Includes: guesses, completion status, streak, total solved

### Audio Context

Manages background music and sound effects with user preferences persisted to localStorage.

## Configuration

### Devvit Configuration (devvit.json)

```json
{
  "post": {
    "dir": "dist/client",
    "entrypoints": {
      "default": { "inline": true, "entry": "splash.html" },
      "game": { "inline": true, "entry": "game.html" }
    }
  },
  "server": {
    "dir": "dist/server",
    "entry": "index.cjs"
  }
}
```

## Security

- **API Keys**: All API keys are stored in environment variables (`.env` file) and never committed to version control
- **Server-side Secrets**: The Gemini API key is only accessible on the server (runs on Reddit's infrastructure)
- **User Authentication**: User identification via Reddit's authentication system
- **Per-user State Isolation**: Each user's game progress is stored with user-scoped localStorage keys
- **Input Validation**: All user inputs are sanitized and validated before processing

### Environment Variables

The following environment variables are required:

- `GEMINI_API_KEY`: Your Google Gemini API key for AI-powered guess validation
- `DEVVIT_SUBREDDIT`: Target subreddit for development (optional)

See `.env.example` for the complete list of configuration options.

## Browser Support

Optimized for modern browsers with:
- ES2020+ support
- Canvas API
- LocalStorage
- Fetch API

## Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly on Reddit's platform
4. Submit a pull request

## License

See LICENSE file for details.

## Acknowledgments

- Built on Reddit's Devvit platform
- AI powered by Google's Gemini 2.0 Flash
- Western theme design inspired by classic frontier aesthetics

## Support

For issues and questions:
- Check Reddit Developer documentation: https://developers.reddit.com/
- Review Devvit guides and examples
- Open an issue in this repository