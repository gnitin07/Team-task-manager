# TaskFlow — Team Task Manager

A full-stack web application for managing team projects and tasks with role-based access control (Admin/Member).

## Live Demo

- **Frontend:** https://your-frontend.up.railway.app
- **Backend API:** https://your-backend.up.railway.app

## Features

- **Authentication** — Signup/Login with JWT tokens, passwords hashed with bcrypt
- **Role-based access** — Admin creates/manages projects & tasks; Members view and update their own tasks
- **Project management** — Create projects, add/remove team members
- **Task management** — Create tasks with title, description, priority, status, assignee, due date
- **Dashboard** — Real-time stats: total, todo, in-progress, done, overdue tasks
- **Overdue detection** — Automatically flags tasks past their due date

## Tech Stack

**Frontend**
- React 18 + React Router v6
- Context API for global auth state
- Axios with JWT interceptors
- Plain CSS (no UI library — written from scratch)

**Backend**
- Node.js + Express.js
- MongoDB + Mongoose ODM
- JWT authentication + bcryptjs
- express-validator for input validation
- RESTful API architecture

## Project Structure

```
team-task-manager/
├── backend/
│   ├── models/          # User, Project, Task schemas
│   ├── routes/          # auth, projects, tasks, dashboard
│   ├── middleware/       # JWT protect, adminOnly
│   └── server.js
└── frontend/
    └── src/
        ├── api/         # Axios instance with interceptors
        ├── context/     # AuthContext
        ├── pages/       # Login, Register, Dashboard, Projects, Tasks
        └── components/  # Layout (sidebar)
```

## API Endpoints

### Auth
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | /api/auth/register | Register user | Public |
| POST | /api/auth/login | Login user | Public |
| GET | /api/auth/me | Get current user | Private |
| GET | /api/auth/users | List all users | Private |

### Projects
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | /api/projects | Get user's projects | Private |
| POST | /api/projects | Create project | Admin |
| GET | /api/projects/:id | Get project details | Private |
| PUT | /api/projects/:id | Update project | Admin |
| DELETE | /api/projects/:id | Delete project + tasks | Admin |
| POST | /api/projects/:id/members | Add member | Admin |
| DELETE | /api/projects/:id/members/:userId | Remove member | Admin |

### Tasks
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | /api/tasks | Get tasks (filtered) | Private |
| POST | /api/tasks | Create task | Admin |
| GET | /api/tasks/:id | Get single task | Private |
| PUT | /api/tasks/:id | Update task fully | Admin |
| PATCH | /api/tasks/:id/status | Update task status | Private |
| DELETE | /api/tasks/:id | Delete task | Admin |

### Dashboard
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | /api/dashboard | Get stats + recent tasks | Private |

## Local Setup

### Backend
```bash
cd backend
npm install
cp .env.example .env
# Fill in MONGO_URI and JWT_SECRET in .env
npm run dev
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
# Set REACT_APP_API_URL=http://localhost:5000/api
npm start
```

## Railway Deployment

### Backend
1. Push to GitHub
2. Create new Railway project → Deploy from GitHub repo
3. Set root directory to `backend/`
4. Add environment variables:
   - `MONGO_URI` — your MongoDB Atlas connection string
   - `JWT_SECRET` — any long random string
   - `FRONTEND_URL` — your frontend Railway URL
5. Railway auto-detects Node.js and deploys

### Frontend
1. Create another Railway service → Deploy from same GitHub repo
2. Set root directory to `frontend/`
3. Add environment variable:
   - `REACT_APP_API_URL` — your backend Railway URL + `/api`
4. Railway runs `npm run build` and serves the static files

## Environment Variables

### Backend `.env`
```
MONGO_URI=mongodb+srv://...
JWT_SECRET=some_long_random_secret
PORT=5000
FRONTEND_URL=https://your-frontend.up.railway.app
```

### Frontend `.env`
```
REACT_APP_API_URL=https://your-backend.up.railway.app/api
```

## How Role-Based Access Works

1. Every user has a `role` field: `"admin"` or `"member"`
2. On login, a JWT is issued containing the user's `_id`
3. Protected routes use `protect` middleware — decodes JWT, attaches `req.user`
4. Admin-only routes additionally use `adminOnly` middleware — checks `req.user.role === 'admin'`
5. Members can only read/update tasks assigned to them

## Author

Built as part of a full-stack assessment project.
