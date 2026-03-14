# Supportbase MVP

Supportbase is a Shopify-first AI support SaaS MVP built with Next.js 15 App Router, TypeScript, Tailwind CSS, Prisma, PostgreSQL, Redis, BullMQ, OpenAI, and Stripe.

## Current Scope

Implemented:

- Public marketing site and early-access waitlist
- Credentials auth with multi-tenant organization switching
- Authenticated dashboard, inbox, knowledge base, analytics, billing, team, Shopify, and widget pages
- Tenant-scoped route handlers for conversations, widget messaging, analytics, settings, Shopify, KB, billing, and Stripe webhooks
- Billing plan logic, usage warnings, and Stripe checkout / billing portal routes
- BullMQ queue scaffolding and worker entrypoints
- Demo mode for UI verification without Docker/Postgres
- Seed script with realistic demo organization, users, KB, customers, conversations, AI logs, and usage data

Deferred but intentionally scaffolded:

- Full Shopify OAuth
- Production document parsing for PDFs / live URL fetches
- Real overage billing
- Enterprise admin and advanced ticket routing

## Tech Stack

- Next.js 15 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- Prisma ORM
- PostgreSQL
- Redis
- BullMQ
- OpenAI SDK
- Stripe SDK
- Recharts
- Framer Motion
- Zod

## Environment

Copy the example file first:

```bash
cp .env.example .env
```

Important variables:

- `DATABASE_URL` / `DIRECT_URL`: PostgreSQL connection
- `REDIS_URL`: Redis connection for BullMQ
- `NEXT_PUBLIC_APP_URL`: app base URL used in metadata, redirects, and widget snippet output
- `NEXT_PUBLIC_APP_NAME`: public app name string
- `DEMO_MODE`: set to `true` for design/demo preview without the database
- `SESSION_SECRET`: cookie session secret
- `SESSION_COOKIE_NAME`: session cookie key
- `OPENAI_MODEL` / `OPENAI_EMBEDDING_MODEL`: model defaults for response generation and embeddings
- `OPENAI_API_KEY`: optional, heuristic fallback works without it
- `STRIPE_SECRET_KEY`: required for real Stripe checkout / portal
- `STRIPE_WEBHOOK_SECRET`: required for webhook verification
- `STRIPE_STARTER_PRICE_ID`, `STRIPE_GROWTH_PRICE_ID`, `STRIPE_PRO_PRICE_ID`: Stripe recurring price IDs
- `STRIPE_BILLING_PORTAL_RETURN_URL`: where Stripe portal returns users
- `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `SHOPIFY_SCOPES`: reserved for the future live OAuth integration

## Local Setup

### Option A: Full Local Stack

1. Install dependencies:

```bash
npm install
```

2. Start PostgreSQL and Redis:

```bash
docker compose up -d
```

3. Generate Prisma client:

```bash
npm run db:generate
```

4. Push the schema:

```bash
npm run db:push
```

5. Seed the database:

```bash
npm run db:seed
```

6. Start the app:

```bash
npm run dev
```

7. Optional workers:

```bash
npm run worker:ingestion
npm run worker:automation
npm run worker:analytics
npm run worker:webhooks
```

### Option B: UI Demo Mode

If Docker/Postgres is unavailable, set:

```bash
DEMO_MODE="true"
```

Then run:

```bash
npm install
npm run dev
```

This uses seeded in-memory demo data for login and page review. Billing and widget routes also return demo-safe responses.

## Demo Login

Use this seeded/demo account:

- `founder@pilotthread.co`
- `DemoPass123!`

## Billing Plans

- Starter: `$29/month`, `500` AI conversations, `2` team members
- Growth: `$79/month`, `2000` AI conversations, `5` team members
- Pro: `$199/month`, `10000` AI conversations, `20` team members

Behavior when usage exceeds the monthly AI limit:

- usage meter shows a warning / over-limit state
- automatic AI replies are paused
- conversations are routed to `needs_human`
- manual human replies still work

## Stripe Testing

To test Stripe locally:

1. Configure `STRIPE_SECRET_KEY` and the three price IDs in `.env`
2. Start the app
3. Forward webhooks with Stripe CLI:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

4. Copy the webhook secret into `STRIPE_WEBHOOK_SECRET`

## Useful Commands

```bash
npm run db:generate
npm run db:push
npm run db:seed
npm run lint
npm run build
npm run dev
npm run worker:ingestion
npm run worker:automation
npm run worker:analytics
npm run worker:webhooks
```

## Verification Flows

1. Public site
   - Visit `/`, `/pricing`, `/early-access`
   - Submit `/early-access`

2. Auth and dashboard
   - Log in at `/login`
   - Verify `/dashboard`, `/inbox`, `/knowledge-base`, `/analytics`, `/settings`

3. Inbox
   - Open `/inbox`
   - Open a conversation
   - Assign to self
   - Send a manual reply
   - Resolve and close

4. Knowledge base
   - Visit `/knowledge-base`
   - Add a source at `/knowledge-base/upload`
   - Open the source detail page

5. Shopify
   - Visit `/shopify`
   - Connect mock store
   - Run test order lookup

6. Widget
   - Visit `/widget`
   - Copy the snippet
   - Embed `public/supportbase-widget.js` into a test page
   - Send a message and verify the widget conversation route flow

7. Billing
   - Visit `/billing`
   - Trigger checkout or billing portal
   - If Stripe is configured, verify checkout redirect and webhook sync

8. Team and limits
   - Visit `/team`
   - Invite teammates until the plan seat limit is reached

## Key Paths

- `src/app`: App Router pages and route handlers
- `src/components`: marketing, dashboard, auth, and UI primitives
- `src/lib/services`: business logic for billing, conversations, knowledge, analytics, widget, and Shopify
- `src/lib/queue-jobs.ts`: queue names and payload contracts
- `src/workers`: BullMQ workers
- `prisma/schema.prisma`: multi-tenant data model
- `prisma/seed.ts`: database seed data
- `public/supportbase-widget.js`: embeddable chat widget script

## Known MVP Limitations

- Shopify uses a realistic mock abstraction unless full OAuth is added later
- PDF and URL ingestion are scaffolded, not production-grade parsers yet
- Webhook retry worker is a placeholder queue consumer, not a full dead-letter pipeline
- Demo mode is for design/dev review only and is not a production path
