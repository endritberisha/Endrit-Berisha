# StarSteps ⭐

StarSteps is a colorful MVP rewards app where parents assign tasks and children earn points to redeem rewards.

## Features

- Parent dashboard (`/parent`)
  - Add children
  - Add tasks with point values
  - Add rewards with point values
  - Mark tasks complete for a selected child
- Child dashboard (`/child`)
  - View profile stars and points
  - View progress bar toward 100 points
  - View completed tasks
  - Redeem rewards when enough points are available
- Backend API with JSON file persistence

## Tech stack

- Frontend: React + TailwindCSS + Vite
- Backend: Node.js + Express
- Storage: JSON file (`backend/data/data.json`)

## Project structure

```text
/frontend
  /src
    /components
      TaskCard.jsx
      RewardCard.jsx
      ProgressBar.jsx
      ChildProfile.jsx
    /pages
      ParentPage.jsx
      ChildPage.jsx
    App.jsx
/backend
  server.js
  /routes
  /data
    data.json
```

## API routes

- `GET /children`
- `POST /children`
- `GET /tasks`
- `POST /tasks`
- `POST /tasks/complete`
- `GET /rewards`
- `POST /rewards`
- `POST /rewards/redeem`

## Run locally

From repository root:

```bash
npm install
npm run install:all
npm start
```

Then open:

- Parent dashboard: `http://localhost:5173/parent`
- Child dashboard: `http://localhost:5173/child`
- API: `http://localhost:4000`

## Optional individual service commands

```bash
npm install --prefix backend
npm start --prefix backend

npm install --prefix frontend
npm start --prefix frontend
```
