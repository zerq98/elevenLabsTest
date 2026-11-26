# ElevenLabs voice agent (Astro + @elevenlabs/react)

Main page (`/`) starts and ends a voice conversation with an ElevenLabs agent and shows its live duration.
Connects to a **public** agent (authentication disabled in the ElevenLabs dashboard) with `agentId` + a fixed demo `userId` (`user_k7x2m9qp4tz8-mt`, in `src/components/VoiceAgent.tsx`); no API key involved.

## Setup

1. `npm install`
2. Copy `.env.template` to `.env`, fill `PUBLIC_ELEVENLABS_AGENTS` as `Name:agent_id,Other:agent_id2`.
3. `astro dev --background` (or `npm run dev`), open `http://localhost:4321`.

Pick the agent on the page (locked while a conversation runs). After editing the list in `.env`, restart the dev server.

## Commands

| Command           | Action                                  |
| :---------------- | :-------------------------------------- |
| `npm run dev`     | Dev server at `localhost:4321`          |
| `npm run build`   | Static production build to `./dist/`    |
| `npm run preview` | Preview the build locally               |
