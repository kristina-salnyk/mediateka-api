# API documentation

Product rules are in `PRD.md`. This spec covers only how they are documented.

## Goal

A person who uses the API can learn what every endpoint does today and try it from the browser, without reading the code. The description stays in step with the API.

## Behaviour

The feature is ready when:

### Access

- The Swagger UI page opens at `/docs` without login in every environment, including production.
- The OpenAPI description is served at `/docs/openapi.yaml`, also without login in every environment. Its content matches `docs/openapi.yaml`.
- The page links to the address of the description.
- The demo page that comes with Swagger UI is not available: `/docs/index.html` redirects to `/docs/`, and `/docs/swagger-initializer.js` returns `404`.
- `README.md` has a short section with the address of the page.

### Requests from the page

- "Try it out" works for every endpoint in every environment.
- Requests go to the server that the page was opened from.
- After a successful `POST /auth/login` from the page, requests to protected endpoints work with no extra steps. In production this needs HTTPS, and the description says so.
- The description tells the reader to log in through `POST /auth/login`, because the "Authorize" button cannot set the session cookie.

### Content

- The description is in `docs/openapi.yaml`, in the OpenAPI format.
- The description covers every existing API endpoint and is in English. It does not list `/docs` and `/docs/openapi.yaml`.
- The server address in the description is relative: `/`. `README.md` says that a tool that imports the description, such as Postman, can need the server address set by hand.
- The login example uses the demo user from `README.md`. The registration example uses a made-up email, because the demo email returns `409`.
- The description states what the API does now. Rules that `PRD.md` marks "(open)" are described as current behaviour, without a note that they are unconfirmed.
- The description states these consequences explicitly:
  - when an item leaves `completed`, its rating and completion date are deleted;
  - a rating cannot be removed while the item stays completed;
  - deletion is permanent;
  - the list ignores unknown query parameters.
- Each endpoint lists every error it returns on purpose, with an example response:
  - `400`: validation error, with `message` and with `errors` grouped by field;
  - `401`: no valid session, or a wrong email or password at login;
  - `404`: the item does not exist or belongs to another user;
  - `409`: the email is already taken at registration.
- General errors, such as `500` and `413` (request body too large), are described once, in the introduction.
- The description says that message texts are examples, and that clients must rely on status codes and field names.

### Staying in step with the API

- `npm test` fails when an endpoint is in the code but not in the description, or in the description but not in the code. The check skips only `/docs` and `/docs/openapi.yaml`.
- `npm test` fails when `docs/openapi.yaml` is not a valid OpenAPI description.
- `CLAUDE.md` has a rule: when an endpoint changes, update the description in the same change.

## Edge cases

- **Another user's item:** the description says that the `404` is the same as for an item that does not exist.
- **Unknown list parameter:** the description says that `GET /media?types=book` returns all types.
- **Deletion from the page:** `DELETE /media/{id}` is a real request. It permanently deletes the item from the list of the logged-in user.
- **Difference in details:** the tests do not detect a changed limit, response field or status code. The rule in `CLAUDE.md` covers these.

## Out of scope

- Changes to existing endpoints, validation, error texts or the database schema, including fixes for inconveniences that the description reveals. One exception: registration rejects passwords longer than 72 bytes, because bcrypt ignores the rest and login accepted a wrong password.
- Sorting by rating and filtering by type. They are separate tasks in `ROADMAP.md`.
- Answers to the open questions in `PRD.md`.
- API versioning and descriptions of old versions.
- A custom page design and translations. The page keeps the standard Swagger UI look.
- Client generation and publishing the documentation on a separate site.

## Open questions

None.
