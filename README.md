# CircleUp | Care together

A collaborative care coordination academic prototype inspired by ring-based support. CircleUp brings care circles, shared tasks, calendars and supportive communication into one application.

## Portfolio demo

Open [the standalone demo](docs/index.html) locally or publish `/docs` using GitHub Pages. It uses fictional information and in-memory state; refreshing resets it. It is a separate illustrative frontend, not the React application or a connected API.

## Original full-stack application

- React, JavaScript, Tailwind CSS and Axios frontend
- Python, FastAPI, Pydantic and MongoDB backend
- JWT authentication and bcrypt password hashing
- Care circles, ring membership, invitations, posts, tasks, calendar, providers, emergency plans, resources and notifications

```mermaid
flowchart LR
  A[React frontend] -->|HTTP / JSON| B[FastAPI API]
  B --> C[(MongoDB)]
  D[Static portfolio demo] --> E[In-memory fictional state]
```

## Local development (full stack)

Use a local MongoDB instance and fictional data only. In `backend`, create a Python virtual environment, install `requirements.txt`, copy `.env.example` to `.env`, and set a random JWT secret (generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"`). Run `uvicorn server:app --reload` from that directory. In `frontend`, copy `.env.example` to `.env`, run `npm install` then `npm start`. The API is on port 8000 and the frontend on port 3000 by default. Dependency compatibility and full-stack startup have not been verified. Never commit real environment files.

## Portfolio revision

The original React/FastAPI implementation is retained. This AI-assisted revision adds a separate responsive demo, documentation, explicit JWT configuration, restricted default CORS, basic signup validation and removal of third-party recording scripts from the frontend HTML shell. Historical test reports and platform metadata are omitted from this package.

## Security and limitations

Academic prototype only; not for real patient information, clinical decisions or emergencies. No HIPAA compliance claim. Authorization across all endpoints, token storage, rate limiting, database indexes, dependency vulnerabilities, accessibility and production deployment require further review. No full-stack integration tests were run for this revision. The static demo has no authentication or backend.

## Attribution

Original CircleUp academic project; portfolio revision assisted by AI. Confirm collaborator permissions and any applicable licenses before public release. Add accurate individual contributions and team credits before publishing.
