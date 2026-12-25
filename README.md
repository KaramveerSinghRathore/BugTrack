# BugTrack

BugTrack is a MERN issue-tracking application for creating, organizing, and reviewing software issues. It includes a dashboard for issue statistics and a separate All Issues page for searching, filtering, sorting, and browsing issues.

## Features

- Create, view, edit, and delete issues with a title, description, priority, and status.
- View dashboard counts for total, open, in-progress, and resolved issues.
- Search issue titles and descriptions, and filter by status and priority.
- Browse filtered issues with server-side pagination. The page size is configurable in Settings.
- Sort by newest, oldest, priority, or status.
- Switch the All Issues page between table and card views.
- Open an issue details popup with its ID, description, priority, status, and timestamps.
- Configure default issue priority and status, light/dark/system theme, table density, page size, date format, and the default All Issues view.
- Collapse and expand the sidebar navigation.
- Save display preferences in browser `localStorage`.

## Technology

| Area | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose 9 |
| Backend tests | Node.js built-in test runner |

## Application Architecture

BugTrack is organized as a React frontend and an Express backend connected through a REST API:

1. **React frontend:** The Vite-served client provides the Dashboard, All Issues, and Settings routes. React Router handles navigation. The pages request issue and statistics data from the backend; display preferences are stored in browser `localStorage`.
2. **Express and Node.js backend:** Express parses JSON requests, exposes the issue API under `/api/v1/issues`, and routes requests to issue controllers. Controllers handle issue CRUD, filtered and paginated issue lists, sorting, and dashboard statistics.
3. **MongoDB database:** Mongoose connects the backend to MongoDB. The `Issue` model defines issue fields, allowed priority and status values, and creation/update timestamps.
4. **REST communication:** The frontend uses HTTP requests to call the Express API. The backend reads and updates MongoDB through Mongoose and returns JSON responses to the client.

Locally, the example backend configuration uses port `5001`, which matches the API address used by the frontend.

## Project structure

```text
BugTrack/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx                  # Dashboard and application routes
│   │   ├── AllIssues.jsx            # Search, filters, pagination, sorting, views
│   │   ├── AppSidebar.jsx           # Shared collapsible navigation
│   │   ├── IssueFormModal.jsx       # Create and edit issue form
│   │   ├── PreferencesContext.jsx   # Saved application preferences
│   │   ├── SettingsPage.jsx         # Settings interface
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── server/
    ├── src/
    │   ├── config/db.js             # MongoDB connection
    │   ├── controllers/
    │   │   ├── issue.controller.js
    │   │   └── issue.controller.test.js
    │   ├── middleware/errorHandler.js
    │   ├── models/Issue.js
    │   ├── routes/issue.routes.js
    │   ├── app.js
    │   └── server.js
    ├── .env.example
    └── package.json
```

## Screenshots and Demonstration

Screenshots can also be viewed in `screenshots/`:

<!-- Screenshot placeholder: add the Dashboard capture at this path. -->
Dashboard Preview:
![Dashboard screenshot placeholder](screenshots/dashboard.png)


<!-- Screenshot placeholder: add the All Issues capture at this path. -->
ALL Issues Page Preview:
![All Issues page screenshot placeholder](screenshots/all-issues.png)

<!-- Screenshot placeholder: add the issue details popup capture at this path. -->
Issue Detailed Preview:
![Issue details popup screenshot placeholder](screenshots/issue-details.png)

<!-- Screenshot placeholder: add the Create/Edit issue modal capture at this path. -->
Create/Edit Issue Preview:
![Create/Edit issue modal screenshot placeholder](screenshots/issue-form-modal.png)

<!-- Screenshot placeholder: add the Settings page capture at this path. -->
Settings Layout:
![Settings page screenshot placeholder](screenshots/settings.png)

No hosted demonstration URL is currently provided.

## Requirements

- Node.js and npm
- A MongoDB instance. The example configuration uses a MongoDB instance running locally.

## Installation and local setup

### 1. Configure the backend

From the repository root, install the server dependencies and create your local environment file:

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env` and set `MONGODB_URI` to a MongoDB connection string available to your machine. The example file contains placeholders only. Keep the configured port at `5001` to match the frontend API requests.

The environment variables are:

| Variable | Purpose | Example |
| --- | --- | --- |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/bugtrack` |
| `PORT` | Port used by the Express server | `5001` |

Start the backend from the `server` directory:

```bash
npm run dev
```

The API health endpoint is available at `http://localhost:5001/` when the server and database connection are running.

### 2. Start the frontend

Open another terminal at the repository root and run:

```bash
cd client
npm install
npm run dev
```

Open the local address printed by Vite in the terminal.

## API

All issue routes are mounted under `/api/v1/issues`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | API health check. |
| `GET` | `/api/v1/issues` | List issues; supports search, filters, pagination, and sorting. |
| `POST` | `/api/v1/issues` | Create an issue. |
| `GET` | `/api/v1/issues/dashboard/stats` | Return dashboard issue counts. |
| `GET` | `/api/v1/issues/:id` | Get one issue by ID. |
| `PATCH` | `/api/v1/issues/:id` | Update an issue’s title, description, priority, or status. |
| `DELETE` | `/api/v1/issues/:id` | Delete an issue. |

The health check is served at the API root, `http://localhost:5001/`. Issue routes use the `/api/v1/issues` prefix.

### List query parameters

`GET /api/v1/issues` accepts these optional query parameters:

| Parameter | Values | Description |
| --- | --- | --- |
| `search` | Text | Case-insensitive literal search in title and description. |
| `status` | `Open`, `In Progress`, `Resolved`, `Closed` | Filter by status. |
| `priority` | `Low`, `Medium`, `High`, `Critical` | Filter by priority. |
| `page` | Positive integer | Requested page. Pagination is enabled when `page` or `limit` is supplied. |
| `limit` | `5`, `10`, `20` | Page size. Defaults to `10` for paginated requests. |
| `sort` | `newest`, `oldest`, `priority-critical-low`, `priority-low-critical`, `status` | Sort order. Defaults to `newest`. |

Example:

```text
GET http://localhost:5001/api/v1/issues?search=login&status=Open&priority=High&page=1&limit=10&sort=newest
```

The list response includes `count` for the number of matching issues and `data` for the returned issues. Paginated requests also include `pagination` with the current page, limit, and total page count.

### Create issue body

Send JSON with `title` and `description`. `priority` and `status` are optional; the model defaults them to `Medium` and `Open` when omitted.

```json
{
  "title": "Login form returns an error",
  "description": "Submitting valid credentials displays an unexpected error.",
  "priority": "High",
  "status": "Open"
}
```

Titles must be 3–100 characters. Descriptions must be non-empty and at most 1000 characters. Priority and status must use one of the listed values.

## Testing and checks

Run the backend controller tests:

```bash
cd server
npm test
```

These tests use mocked Mongoose model methods and do not require a running MongoDB instance.

Run the frontend lint and production build checks:

```bash
cd client
npm run lint
npm run build
```

## AI Development Experience – Code0

Code0 was used as an AI development assistant for codebase analysis and review. Its work focused on understanding the existing implementation and providing recommendations, including:

1. Reviewing the overall MERN project architecture and directory structure.
2. Analysing the Express routes, controllers, and middleware.
3. Reviewing MongoDB models, database operations, and pagination.
4. Identifying input-validation and update-security improvements.
5. Reviewing performance and maintainability opportunities.

Code0 supported analysis and recommendations; this README does not attribute application code changes to Code0. Codex was also used for implementation and debugging work during development.
