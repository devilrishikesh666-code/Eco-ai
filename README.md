# Eco AI - 3D Girl Assistant

Eco AI is a detailed 3D anime girl AI assistant website created by **Rishikesh Singh**.

## Features

- 3D anime stage powered by React Three Fiber and Three.js
- Cute Eco girl assistant with idle, thinking, happy, listening, and speaking states
- AI chat for questions, coding, prompting, websites, and stories
- OpenRouter support with OpenAI fallback
- Sweet female voice with ElevenLabs
- Browser female-voice fallback if ElevenLabs is not configured
- Voice input with the microphone button
- Owner Mode with a private server-side owner code
- Chat history, copy buttons, clear chat, and export chat
- Mobile-friendly anime design
- Retro UI, Magic UI, SmoothUI, and unlumen-inspired polish with a Retro mode toggle

## Run locally

```bash
npm install
cp .env.example .env
npm start
```

Open `http://localhost:3000`.

## Deploy on Render

- Build Command: `npm install`
- Start Command: `npm start`
- Root Directory: leave blank

Add these environment variables in Render:

```text
OPENROUTER_API_KEY=your_private_key
OPENROUTER_MODEL=openrouter/auto
ELEVENLABS_API_KEY=your_private_key
ELEVENLABS_VOICE_ID=your_female_voice_id
ELEVENLABS_MODEL_ID=eleven_multilingual_v2
OWNER_DASHBOARD_TOKEN=your_long_private_owner_code
```

Do not add `PORT` on Render. Render gives the port automatically.

## Owner Mode

Set `OWNER_DASHBOARD_TOKEN` privately on the server. On the website, tap **Unlock Owner Mode**, enter the same code, and Eco will know the verified owner is speaking. The code is checked by the server and is not saved in browser storage.

## Voice

Eco calls the server `/api/voice` endpoint. The server uses ElevenLabs with your private API key and female voice ID. If ElevenLabs is not configured, the website uses a soft browser female voice.
