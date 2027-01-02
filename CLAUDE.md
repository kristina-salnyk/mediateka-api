# mediateka-api

REST API for personal media lists. Setup, demo user and curl examples are in `README.md`.

## Docs

- `PRD.md`: product scope, business rules and open product questions. Read it before you add or change an endpoint, a validation rule, or the behaviour of statuses, ratings, completion dates, deletion or the list. If the task depends on an open question there, ask the user first.
- `ROADMAP.md`: read it when you choose, start or finish a task.
- `specs/`: one specification per feature. Read the feature's file before you plan, implement, test or review that feature.
- `docs/openapi.yaml`: the OpenAPI description of every endpoint: parameters, request bodies, responses and errors. Read the endpoint's part before you change, test or call that endpoint. For updates, see "API description" below.

## Reuse before writing new code

### Helpers

- `validate({ body, query, params })` in `src/middleware/validate.ts`: all request validation, set in the router. Parsed values are in `req.body`, `res.locals.query` and `res.locals.params`.
- `authenticate` and `getAuthUser(res)` in `src/middleware/authenticate.ts`: protect a route and read the current user. `readSessionToken`, `setSessionCookie` and `clearSessionCookie` in the same file are the only access to the session cookie.
- `applyCompletionRule(current, changes, now)` in `src/media/completion-rule.ts`: the single place that decides `status`, `rating` and `completedAt`. Use it for every write to these fields.
- `hashToken(token)` in `src/helpers/hash-token.ts`: the database stores only hashed session tokens.
- `createError(status, message)` from `http-errors`: throw it from services. `src/middleware/error-handler.ts` builds every error response.
- `mediaSelect` in `src/media/media.service.ts` (not exported): the fields the API returns for a media item.

### Validation schemas

- `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`. Title rules are in `titleSchema` (not exported).
- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema`. Email rules are in `emailSchema` (not exported).
- Infer input types from the schemas with `z.infer`, as these files do.

## API description

When an endpoint changes, update `docs/openapi.yaml` in the same change. `npm test` compares only the list of endpoints, so check limits, fields, status codes and error examples yourself.

## Checks

Run all of these after a change:

- `npm run typecheck`
- `npm run lint`
- `npm run format:check` (also checks Markdown)

## Pitfalls

- `npm run db:reset` deletes all data in the `DATABASE_URL` database. Ask the user before you run it.
- The Vitest global setup deletes `test.db` and applies the migrations to a new one. `dev.db` is not affected.
- Scope every media query by `userId`. Another user's item must look missing: 404, not 403.
- SQLite does not enforce the enums, the rating range or the title length. Only the Zod schemas and `applyCompletionRule` do, so a direct Prisma write can store invalid data.
- For an error on a specific field, throw a `ZodError` with a `path`, as `applyCompletionRule` does. `createError(400, ...)` is always reported under `errors.body`.
- Request bodies reject unknown keys, but the list query ignores them: `GET /media?types=book` returns all types with status 200.
- `validate` parses the body before the params, so an invalid body gives 400 even when the item does not exist.
- Node runs the `.ts` files directly, without a build. Use the `.ts` extension in relative imports and only erasable syntax (no `enum`, no parameter properties).
- `generated/prisma` is generated and not in Git. Change `prisma/schema.prisma`, not the generated files.
- Importing `src/config/env.ts`, directly or through `src/app.ts`, exits the process if `DATABASE_URL` is not set.
