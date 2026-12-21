# SplitEasy

Shared expense splitter, built week by week for the CodGen MERN internship.
One project: React (Vite) client + Express/MongoDB API.

- Week 1: expense page (people, expenses, totals, balances)
- Week 2: Express + MongoDB backend, data saved
- Week 3: register/login with JWT, private groups per user

```
client/   React app (login, groups, expense page)
server/   Express API, Mongoose models, auth middleware
```

## Run the server

1. Create a free cluster on MongoDB Atlas, add a database user, and allow your IP under Network Access.
2. `cd server`
3. `cp .env.example .env` and fill in `MONGO_URI` and a long random `JWT_SECRET`
4. `npm install`
5. `npm run dev` (should print "Connected to MongoDB")

## Run the client

1. `cd client`
2. `cp .env.example .env` (points to http://localhost:5000; for deployment set `VITE_API_URL` to your API URL)
3. `npm install`
4. `npm run dev`

## API

Send the token on protected routes: `Authorization: Bearer <token>`

| Method | Path | Description | Login |
|---|---|---|---|
| POST | /api/auth/register | `{ name, email, password }` returns token and user | No |
| POST | /api/auth/login | `{ email, password }` returns token and user | No |
| GET | /api/auth/me | Logged-in user | Yes |
| GET | /api/groups | Only your groups | Yes |
| POST | /api/groups | `{ name, members }` (2 to 6 member names) | Yes |
| DELETE | /api/groups/:id | Delete a group and its expenses | Yes |
| GET | /api/groups/:id/expenses | List a group's expenses | Yes |
| POST | /api/groups/:id/expenses | `{ description, amount, paidBy, sharedBy? }` | Yes |
| PUT | /api/groups/:id/expenses/:expenseId | Edit an expense | Yes |
| DELETE | /api/groups/:id/expenses/:expenseId | Delete an expense | Yes |

- 401: token missing, invalid or expired, or wrong login
- 400: bad input
- 404: group or expense not found, **or the group belongs to someone else**

Passwords are hashed with bcryptjs and never returned. Tokens expire in 7 days.
`sharedBy` is optional; empty means the expense is shared by every member.
