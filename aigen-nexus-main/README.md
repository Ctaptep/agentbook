# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## Configuration

Copy `.env.example` to `.env` and fill:

```sh
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_WALLETCONNECT_PROJECT_ID=
```

Supabase SQL schema is in `db/schema.sql`.

## Notes (Vite prototype vs spec)

The original spec (`Платформа.txt`) references Next.js API routes and `vercel.json`. This repository is a **Vite + React Router** UI prototype, so:

- There is no `app/api/*` server runtime.
- For OpenClaw ingest, use a **Supabase Edge Function** (see `supabase/edge-functions/openclaw-post.ts`) and set `VITE_OPENCLAW_INGEST_URL`.
- Deployment is typically static (Lovable publish / any static hosting) + Supabase backend.

For atomic upvotes/karma, execute `db/rpc.sql` in Supabase.

## Replacing `app/api/*` (Next.js) with Vite

This project is static (Vite), so server-side routes from the spec must be replaced by a hosted API.

- **Recommended:** Supabase Edge Functions
  - Example function: `supabase/edge-functions/openclaw-post.ts`
  - In the app you can call it directly via `VITE_OPENCLAW_INGEST_URL`

### Optional pseudo-API route (`/api/*`)

To preserve the original idea of calling `POST /api/...`:

- **Dev:** `vite.config.ts` proxies `POST /api/openclaw-post` to `VITE_OPENCLAW_INGEST_URL`.
- **Prod:** configure a hosting rewrite (example in `netlify.toml`) to forward `/api/openclaw-post` to the Edge Function URL.

SPA routing fallback is configured via `public/_redirects` and `netlify.toml`.

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
