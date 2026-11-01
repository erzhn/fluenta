# Fluenta — AI English Academy

AI-powered English learning platform for Russian and Kazakh speakers. Built with Next.js 16, Supabase, Groq (Llama 3.1) + Google Gemini, Tailwind CSS v4, and Framer Motion.

## Features

- **AI Tutor** — real-time conversation with Gemini (6 modes: conversation, grammar, vocabulary, writing, exams, business)
- **Lessons** — 30 structured lessons across A1-C2 CEFR levels with 5 exercise types
- **Vocabulary** — SM-2 spaced repetition flashcards with 3D flip animations
- **Pronunciation** — minimal pairs, shadowing, phoneme trainer, tongue twisters
- **Gamification** — XP, levels, streaks, 12 achievements, leaderboard
- **Progress** — radar chart, activity calendar, C1 projection
- **PWA** — installable, offline support, push notifications

---

## Quick Start

### 1. Clone the repo
```bash
git clone https://github.com/yourusername/fluenta.git
cd fluenta
npm install
```

### 2. Set up environment variables
```bash
cp .env.local.example .env.local
```
Fill in the required keys (see [Environment Variables](#environment-variables)).

### 3. Set up Supabase
1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** → paste and run `scripts/setup-supabase.sql`
3. Go to **Authentication → Providers → Email** → make sure Email is enabled (login is passwordless: a one-time code is sent by email)
4. Copy your **Project URL** and **anon key** into `.env.local`

### 4. Get the AI keys
The app uses two AI providers — **both keys are needed** for all features to work:

- **Groq** (`GROQ_API_KEY`) — powers every `/api/ai/*` route: lesson/reading/listening/grammar generation, writing & IELTS feedback, daily tip, study plan, chat.
  1. Go to [console.groq.com/keys](https://console.groq.com/keys)
  2. Create a free key (`gsk_...`)
  3. Paste into `.env.local` as `GROQ_API_KEY`
- **Google Gemini** (`GEMINI_API_KEY`) — powers `/api/ai-tutor` (AI tutor Zhan), `/api/check-translation`, `/api/enrich-word`.
  1. Go to [aistudio.google.com](https://aistudio.google.com)
  2. Click **Get API key** → create a free key
  3. Paste into `.env.local` as `GEMINI_API_KEY`

If `GROQ_API_KEY` is missing, `/api/ai/*` routes respond with `503` and the UI shows an error toast instead of generated content.

### 5. Run locally
```bash
npm run dev
# Open http://localhost:3000
```

### 6. Deploy to Vercel
1. Push code to GitHub
2. Import repo at [vercel.com/new](https://vercel.com/new)
3. Add environment variables in Vercel dashboard
4. Click **Deploy**

---

## Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL (`https://xxxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key (`eyJ...`) |
| `GROQ_API_KEY` | Groq API key (`gsk_...`) — all `/api/ai/*` routes |
| `GEMINI_API_KEY` | Google Gemini API key (`AIza...`) — AI tutor, translation check, word enrichment |
| `NEXT_PUBLIC_APP_URL` | Production URL (e.g. `https://fluenta.vercel.app`) |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2.9 (App Router) |
| Styling | Tailwind CSS v4 |
| Animations | Framer Motion v12 |
| Auth + Database | Supabase |
| AI | Groq (Llama 3.1 8B Instant) + Google Gemini 1.5 Flash |
| Charts | Chart.js + react-chartjs-2 |
| Icons | Lucide React |
| Deployment | Vercel |

---

## Project Structure

```
fluenta/
├── app/
│   ├── (dashboard)/         # Protected routes (auth required)
│   │   ├── dashboard/       # Home dashboard
│   │   ├── ai-tutor/        # AI conversation tutor
│   │   ├── lessons/         # Lesson browser + player
│   │   ├── vocabulary/      # Flashcard SRS system
│   │   ├── pronunciation/   # Pronunciation exercises
│   │   ├── progress/        # Progress & achievements
│   │   └── profile/         # User settings
│   ├── page.tsx             # Public landing page
│   ├── api/                 # API routes (Groq + Gemini)
│   ├── auth/                # Passwordless login (email OTP), callback, confirm
│   └── offline/             # PWA offline fallback
├── components/
│   ├── layout/              # Sidebar, TopBar, MobileNav
│   ├── gamification/        # XPBar, StreakCounter, AchievementBadge
│   └── vocabulary/          # FlashCard, ReviewSession
├── lib/
│   ├── gamification.ts      # XP levels, achievements
│   ├── lessons-data.ts      # 30 lessons content
│   ├── srs.ts               # SM-2 algorithm
│   └── supabase.ts          # Supabase client
├── scripts/
│   └── setup-supabase.sql   # Complete DB setup
└── public/
    └── sw.js                # Service worker
```

---

## Supabase Auth Setup

Login is passwordless: the user enters an email, Supabase sends a one-time code, and the app verifies it (`signInWithOtp` / `verifyOtp` in `app/auth/login/page.tsx`).

1. In Supabase dashboard → **Authentication → Providers → Email** — keep it enabled
2. **Authentication → URL Configuration** → set **Site URL** to your `NEXT_PUBLIC_APP_URL` and add `<your-url>/auth/callback` to **Redirect URLs**
3. (Optional) **Authentication → Email Templates** — include `{{ .Token }}` in the template so users receive the code
