# Simple Blog Application

This is a simple blog backend built with Node.js, Express, MongoDB (Mongoose) and JWT authentication.

Features:

- User registration and login (JWT)
- Create, read, update, delete posts (only authors can edit/delete)
- Add comments to posts (authenticated users)
- Pagination, simple title search, and like/unlike for posts

Getting started

1. Copy `.env.example` to `.env` and set values.
2. Install dependencies:

```powershell
npm install
```

3. Run in development (requires nodemon):

```powershell
npm run dev
```

Or run normally:

```powershell
npm start
```

API Endpoints

Auth:

- POST /api/auth/register
- POST /api/auth/login

Posts:

- POST /api/posts
- GET /api/posts
- GET /api/posts/:id
- PUT /api/posts/:id
- DELETE /api/posts/:id

Comments:

- POST /api/posts/:id/comments
- DELETE /api/comments/:commentId

Notes

- Protect routes by setting Authorization header to `Bearer <token>` (returned on login/register).
- The app uses MVC structure under `models/`, `controllers/`, `routes/`.
