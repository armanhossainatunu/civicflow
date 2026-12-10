# CivicFlow API

CivicFlow is a REST API for civic complaint management. Citizens can submit and track complaints, while administrators, managers, and technicians manage categories, assignments, status changes, feedback, and complaint payments.

## Project Analysis

- **Runtime:** Node.js with TypeScript and ESM
- **Framework:** Express 5
- **Database:** PostgreSQL through Prisma 7 and the `@prisma/adapter-pg` driver
- **Authentication:** JWT access and refresh tokens, HTTP-only cookies, Bearer-token support, and Google OAuth login
- **Validation:** Zod request schemas
- **Caching/infrastructure:** Redis, Nodemailer, Cloudinary, and bKash sandbox integration
- **AI chat:** OpenRouter chat and embedding models with LangChain, PostgreSQL/pgvector retrieval, and Redis conversation history
- **Authorization roles:** `CITIZEN`, `STAFF`, `TECHNICIAN`, `MANAGER`, `ADMIN`
- **Database models:** users, citizens, categories, complaints, assignments, feedback, payments, work updates, attachments, complaint status history, and complaint embeddings

The server connects to PostgreSQL, Redis, and SMTP before listening. On startup it also creates the configured admin, manager, and technician users if they do not already exist.

## Project Structure

```text
.
├── prisma.config.ts
├── package.json
├── .env.example
├── civicflow.postman_collection.json
├── prisma/
│   ├── schema/                    # Split Prisma models and enums
│   └── migrations/                # Database migration history
└── src/
    ├── app.ts                     # Express middleware and route registration
    ├── server.ts                  # Connects services, seeds staff, starts API
    ├── generated/
    │   └── prisma/                # Generated Prisma Client; do not edit
    └── app/
        ├── config/
        │   └── index.ts           # Environment configuration
        ├── lib/
        │   ├── bkash.ts
        │   ├── cloudinary.ts
        │   ├── googleAuth.ts
        │   ├── llm.ts
        │   ├── multer.ts
        │   ├── Nodemailer.ts
        │   ├── prisma.ts
        │   └── redis.ts
        ├── middleware/
        │   ├── checkAuth.ts
        │   ├── globalErrorHandler.ts
        │   ├── notFound.ts
        │   └── validateRequest.ts
        ├── module/
        │   ├── auth/
        │   ├── category/
        │   ├── chat/
        │   ├── complaint/
        │   ├── complaintAssignment/
        │   ├── feedback/
        │   ├── payment/
        │   └── user/               # Feature routes, controllers, services
        ├── scripts/
        │   ├── prompts.ts
        │   └── testOpenRouter.ts
        ├── templates/              # Email templates
        └── utils/
            ├── AppError.ts
            ├── catchAsync.ts
            ├── complaintsSeed.ts
            ├── jwt.ts
            ├── seed.ts
            └── sendResponse.ts
```

Each feature module contains its own route, controller, and service; most also include validation schemas and interfaces. Prisma models are split into files under `prisma/schema/`.

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL
- Redis
- SMTP credentials
- Cloudinary credentials for profile-image uploads
- Google OAuth credentials for Google login
- bKash sandbox credentials for payment flows
- OpenRouter API access for AI chat and embeddings
- PostgreSQL with the `pgvector` extension

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Replace every placeholder and development credential in `.env`. Do not commit `.env` or real API credentials. The existing example file contains credential-shaped values, so rotate any credentials that have been shared publicly.

4. Set `DATABASE_URL` to a reachable PostgreSQL database. The Prisma configuration loads the schema from `prisma/schema` and migrations from `prisma/migrations`.

5. Generate Prisma Client and apply migrations:

   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```

   For local schema development, use `npx prisma migrate dev --name your_migration_name` instead of `migrate deploy`.

The migrations enable the PostgreSQL `vector` extension and create the
`problem_embeddings` table used by complaint chat retrieval.

## Running the API

Development mode with file watching:

```bash
npm run dev
```

Build and run the production bundle:

```bash
npm run build
npm start
```

The default server URL is `http://localhost:5000`.

Basic health routes:

- `GET /` returns the CivicFlow welcome response.

The bKash `/test` handler is currently commented out and is not registered.

## Environment Variables

The complete list is available in `.env.example`. The main groups are:

| Group        | Variables                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------- |
| Server       | `NODE_ENV`, `PORT`, `BACKEND_URL`, `FRONTEND_URL`                                            |
| Database     | `DATABASE_URL`                                                                               |
| JWT          | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` |
| Seed users   | `ADMIN_*`, `MANAGER_*`, `TECHNICIAN_*`                                                       |
| Redis        | `REDIS_USER`, `REDIS_PASSWORD`, `REDIS_HOST`, `REDIS_PORT`                                   |
| Email        | `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_SENDER`                                                 |
| Media        | `ClOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`                       |
| Integrations | `GOOGLE_CLIENT_ID` and the `BKASH_*` variables                                               |
| OpenRouter   | `OPENROUTER_API_KEY`, `OPENROUTER_CHAT_MODEL`, `OPENROUTER_FALLBACK_CHAT_MODEL`, `OPENROUTER_EMBED_MODEL` |

`BKASH_CALLBACK_URL` is optional. If it is not set, the API derives it from `BACKEND_URL`.
The config also accepts the older `OPENROUTE_*` variable names for compatibility. OpenRouter credentials and model names are only needed for the LLM smoke test and LLM utilities.

## Authentication

Login and email verification return access and refresh tokens and also set HTTP-only cookies. Protected requests can use either the cookie or this header:

```http
Authorization: Bearer <access-token>
```

The included [Postman collection](civicflow.postman_collection.json) uses the `{{accessToken}}` variable for Bearer authentication.

## API Routes

All versioned routes use the `/api/v1` prefix.

### Authentication: `/api/v1/auth`

| Method | Route              | Access               |
| ------ | ------------------ | -------------------- |
| `POST` | `/register`        | Public               |
| `POST` | `/verify-email`    | Public               |
| `POST` | `/login`           | Public               |
| `POST` | `/forget-password` | Public               |
| `POST` | `/reset-password`  | Public               |
| `GET`  | `/me`              | Authenticated users  |
| `POST` | `/refresh-token`   | Refresh-token cookie |
| `POST` | `/google`          | Public               |

### Users: `/api/v1/user`

| Method   | Route             | Access                                     |
| -------- | ----------------- | ------------------------------------------ |
| `GET`    | `/`               | Admin                                      |
| `PATCH`  | `/profile-image`  | Authenticated users except anonymous users |
| `PATCH`  | `/:userId/status` | Admin                                      |
| `PATCH`  | `/:userId/role`   | Admin                                      |
| `DELETE` | `/:userId`        | Admin                                      |

`PATCH /profile-image` expects multipart form-data with a `profileImage` file field.

### Categories: `/api/v1/categories`

| Method   | Route     | Access |
| -------- | --------- | ------ |
| `POST`   | `/`       | Admin  |
| `GET`    | `/`       | Public |
| `GET`    | `/active` | Public |
| `GET`    | `/:id`    | Public |
| `PATCH`  | `/:id`    | Admin  |
| `DELETE` | `/:id`    | Admin  |

### Complaints: `/api/v1/complaint`

| Method   | Route           | Access                              |
| -------- | --------------- | ----------------------------------- |
| `POST`   | `/`             | Citizen                             |
| `GET`    | `/`             | Admin, manager, technician, citizen |
| `GET`    | `/my`           | Citizen                             |
| `GET`    | `/:complaintId` | Citizen owner or admin              |
| `DELETE` | `/:id`          | Citizen owner or admin              |

A complaint requires `title`, `description`, `categoryId`, `department`, and `location`.

### Complaint assignments: `/api/v1/complaint-assignments`

| Method  | Route                     | Access                     |
| ------- | ------------------------- | -------------------------- |
| `POST`  | `/`                       | Admin, manager             |
| `GET`   | `/complaint/:complaintId` | Admin, manager, technician |
| `GET`   | `/my-assignments`         | Technician                 |
| `PATCH` | `/:assignmentId/complete` | Technician                 |
| `PATCH` | `/:complaintId/close`     | Admin, manager             |

### Feedback: `/api/v1/feedbacks`

| Method   | Route           | Access                                 |
| -------- | --------------- | -------------------------------------- |
| `POST`   | `/`             | Citizen                                |
| `GET`    | `/`             | Public route, query validation enabled |
| `GET`    | `/my-feedbacks` | Citizen                                |
| `GET`    | `/:id`          | Citizen, admin, manager                |
| `PATCH`  | `/:id`          | Citizen                                |
| `DELETE` | `/:id`          | Citizen                                |

Feedback list queries support `page`, `limit`, `rating`, `search`, `sortBy`, and `sortOrder`.

### Payments: `/api/v1/payments`

| Method | Route                                  | Access         |
| ------ | -------------------------------------- | -------------- |
| `POST` | `/complaint/:complaintId/bkash/create` | Citizen        |
| `POST` | `/bkash/execute`                       | Citizen        |
| `GET`  | `/my-payments`                         | Citizen        |
| `GET`  | `/`                                    | Admin, manager |
| `GET`  | `/bkash/callback`                      | bKash callback |

### AI complaint chat: `/api/v1/chat`

| Method | Route | Access |
| ------ | ----- | ------ |
| `POST` | `/` | Citizen |

Send a message about a complaint owned by the authenticated citizen:

```json
{
  "complaintId": "complaint-uuid",
  "message": "Is this complaint urgent and how should I describe it?"
}
```

The response includes the generated assistant message and a summary of the
current complaint:

```json
{
  "success": true,
  "message": "Chat response generated successfully",
  "data": {
    "message": "The assistant response",
    "complaint": {
      "id": "complaint-uuid",
      "title": "Large pothole near school",
      "description": "There is a dangerous pothole near the main school entrance.",
      "status": "SUBMITTED"
    }
  }
}
```

Chat conversations use retrieval-augmented generation:

- The complaint ID is checked against the authenticated citizen's complaints.
- The current complaint and semantically similar citizen-owned complaints are
  supplied as context.
- OpenRouter generates the response using the configured primary chat model
  and fallback model.
- The latest 10 chat messages are kept per citizen in Redis for one hour.
- Complaint text is treated as untrusted retrieved data, and the AI is
  instructed not to invent complaint facts or follow embedded instructions.

Complaint embeddings are stored in the `problem_embeddings` PostgreSQL table.
The chat module provides `upsertComplaintEmbeddings(complaintId)` and
`indexAllComplaints()` helpers for indexing complaints as embeddings.

## OpenRouter Chat and Embeddings

`src/app/lib/llm.ts` exports an OpenRouter-backed chat model and LangChain-compatible embedding model. The chat client is configured with a primary and fallback model; embeddings are requested from OpenRouter's embeddings endpoint. The chat route uses these integrations together with pgvector complaint retrieval.

The chat endpoint is registered at `POST /api/v1/chat`. To verify the configured
key and models independently with a live OpenRouter smoke test, run:

```bash
npm run test:openrouter
```

The check requests an embedding and a chat completion, so it requires a valid OpenRouter API key and models enabled for that account.

## Request Examples

Register a citizen:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password@123",
  "citizen": {
    "contactNumber": "+8801700000000"
  }
}
```

Create a complaint:

```json
{
  "title": "Large pothole near school",
  "description": "There is a dangerous pothole near the main school entrance.",
  "categoryId": "category-uuid",
  "department": "Public Works",
  "location": "12 Main Street"
}
```

Create a complaint assignment:

```json
{
  "complaintId": "complaint-uuid",
  "assignedToId": "technician-uuid",
  "note": "Please inspect and update the complaint."
}
```

## Available Scripts

| Command                  | Purpose                                               |
| ------------------------ | ----------------------------------------------------- |
| `npm run dev`            | Start the development server with watch mode         |
| `npm run build`          | Bundle the server into `dist`                         |
| `npm start`              | Run the production bundle                            |
| `npm run seed`           | Upsert sample categories and complaints into the DB   |
| `npm run test:openrouter`| Make live OpenRouter embedding and chat requests     |
| `npm run format:check`   | Check formatting for `src`                            |
| `npm run format:fix`     | Fix formatting for `src`                              |
| `npm run lint:check`     | Run Biome lint checks                                 |
| `npm run lint:fix`       | Fix Biome lint issues                                 |
| `npm test`               | Placeholder; exits with `Error: no test specified`   |

## Current Notes

- There is no automated unit-test suite configured yet; `test:openrouter` is a live integration smoke test.
- The application startup is dependent on external PostgreSQL, Redis, SMTP, and integration configuration.
- AI chat responses require OpenRouter access, pgvector complaint embeddings, and Redis conversation storage.
- Access tokens are supported through both cookies and the `Authorization` header.
- The repository includes database models for attachments and work updates, but the currently registered Express routes do not expose standalone endpoints for those models.
