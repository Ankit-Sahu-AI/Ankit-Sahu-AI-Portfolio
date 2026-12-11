# Ankit Sahu — AI & Automation Portfolio

## Overview
A modern, full-stack developer portfolio built for **Ankit Sahu** (Aspiring AI & LLM Engineer | Python & Automation Builder). The application combines a responsive React + TypeScript frontend with Tailwind CSS, interactive 3D visuals via Three.js, and a Supabase backend featuring Row-Level Security (RLS) and a live context-aware AI portfolio assistant.

## Key Features
- **Dark/Light Theme Support**: Persistent theme switching with `localStorage` and custom Tailwind styling (`Inter`, `Space Grotesk`, `JetBrains Mono`).
- **3D Interactive Graphics**: Integrated `@react-three/fiber` and `@react-three/drei` with vendor chunk optimization in Vite.
- **Supabase Backend & Security**: Structured schema verification (`admin_setup.sql`) and idempotent project/settings seeding (`seed.sql`) across `projects`, `reviews`, `contact_messages`, and `site_settings` with RLS enabled.
- **RAG Portfolio AI Chat**: Supabase Edge Function (`portfolio-ai-chat`) that fetches live project and review data, blends it with structured profile and 2026–2029 roadmap context, queries the Gemini API, and provides a graceful fallback response.
- **Testing & Type Safety**: Strict TypeScript configuration with Vitest and React Testing Library setup.

## Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide React
- **3D Rendering**: Three.js, `@react-three/fiber`, `@react-three/drei`
- **Backend & AI**: Supabase (PostgreSQL, Auth, RLS, Edge Functions), Google Gemini API
- **Testing**: Vitest, Testing Library, JSDOM

## How to Run

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

### 3. Typecheck, Test, and Build
```bash
npm run typecheck
npm test
npm run build
```

### 4. Supabase Setup (Optional Backend)
1. Apply your table schemas and verify RLS using `supabase/admin_setup.sql`.
2. Seed initial project and site settings data with `supabase/seed.sql`.
3. Deploy `supabase/functions/portfolio-ai-chat/index.ts` and configure `GEMINI_API_KEY` as a Supabase secret for live LLM responses.