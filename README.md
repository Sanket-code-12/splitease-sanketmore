# SplitEasy

One project, upgraded each week (Week 1 frontend + Week 2 backend).

Shared expense splitter. React (Vite) client + Express/MongoDB API.

```
client/   React app
server/   Express API + Mongoose models
```

## Run the server

1. Create a free cluster on MongoDB Atlas. Add a database user and allow your IP under Network Access.
2. `cd server`
3. `cp .env.example .env` and put your real `MONGO_URI` in `.env`
4. `npm install`
5. `npm run dev` (should print "Connected to MongoDB")

## Run the client

1. `cd client`
2. `cp .env.example .env` (points to http://localhost:5000). For deployment, set `VITE_API_URL` to your deployed API URL.
3. `npm install`
4. `npm run dev`

## API

| Method | Path | Description | Success |
|---|---|---|---|
| GET | /api/people | List people | 200 |
| POST | /api/people | Add person `{ name }`, rejects duplicates | 201 |
| DELETE | /api/people/:id | Remove person and their expenses | 200 |
| GET | /api/expenses | List expenses, newest first | 200 |
| POST | /api/expenses | Add `{ description, amount, paidBy, sharedBy? }` | 201 |
| PUT | /api/expenses/:id | Edit an expense | 200 |
| DELETE | /api/expenses/:id | Delete an expense | 200 |

Bad input returns 400 with `{ "error": "..." }`. Unknown ids return 404.
`sharedBy` is optional; empty means shared by everyone.
