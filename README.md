# MediStore API

REST API of MediStore, an online pharmacy where several sellers offer their
medicines in one shop. Customers buy from all of them in a single order, every
seller sends their own parcel, and an administrator looks after the users and
the categories.

- Website: https://medistore-frontend.vercel.app ([source](https://github.com/MehediZ07/Medi-Srote-Client))
- API: https://medi-store-backend-sigma.vercel.app

This is a portfolio project. No real medicine is sold.

## Built with

Node.js, TypeScript, Express, Prisma, PostgreSQL, Zod, JSON Web Tokens and bcrypt.

## Run it on your computer

You need Node.js 20 or newer and a PostgreSQL database.

```bash
git clone https://github.com/MehediZ07/Medi-Store-Server.git
cd Medi-Store-Server
npm install
cp .env.example .env     # then fill in the values
npm run db:deploy        # creates the tables
npm run seed -- orders   # 24 medicines, demo accounts and, with "orders", a month of demo orders
npm run dev              # http://localhost:3000
```

| Variable | Meaning |
| --- | --- |
| `DATABASE_URL` | Address of the PostgreSQL database. |
| `JWT_SECRET` | Long random text that signs the sessions. The API does not start without it. |
| `APP_URL` | Addresses of the website that may call the API, separated by commas. |
| `PORT` | Optional, 3000 by default. |
| `DEMO_READONLY_EMAILS` | Optional. Accounts that change nothing and see no e-mail addresses, telephone numbers or streets. |

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API and restarts it after a change. |
| `npm run check` | Checks the types. |
| `npm run build`, `npm start` | Builds to `dist/` and runs the build. |
| `npm run db:migrate` | Creates a migration after a change of the schema. |
| `npm run seed` | Adds the demo shop. It updates what it finds and deletes nothing. |
| `npm run admin -- you@example.com "Your Name"` | Creates an administrator with the password in `ADMIN_PASSWORD`. |

Nobody can register as an administrator through the API.

## How the code is organised

```
api/index.ts            entry point on Vercel
prisma/                 schema and migrations
src/
  app.ts                Express app: JSON, CORS, the routers, the error handler
  server.ts             starts the app on a computer or server
  config/               environment variables and the rules of the shop
  lib/                  Prisma client, errors, paging, sales figures
  middlewares/          sign-in and roles, validation, errors
  modules/<name>/
    <name>.router.ts    addresses, who may use them, and the answer
    <name>.schema.ts    what a request may contain (Zod)
    <name>.service.ts   the work and the database
  scripts/              catalogue, seed, administrator
```

The router asks `authenticate` and `authorize` who is calling and `validate`
what was sent. The service does the work and throws an `HttpError` when
something is not allowed. One error handler turns every error into the same kind
of answer.

## Rules worth knowing

- **Prices come from the database.** The browser sends only which medicine and
  how many. The server works out the total.
- **An order takes its stock in one transaction,** and only if enough is left,
  so two people cannot buy the last pack.
- **One purchase, one parcel per seller.** The purchase is a parent order, and
  each seller gets a child order with only their own items. The state of the
  purchase follows its parcels.
- **A parcel moves one step at a time:** `PLACED`, `PROCESSING`, `SHIPPED`,
  `DELIVERED`. Before it is shipped it can be cancelled, and its medicine goes
  back on the shelf.
- **Only buyers review.** A customer can review a medicine once, after it was
  delivered.
- **A medicine that was ordered is never deleted,** only hidden, so old orders
  stay complete.
- **A suspended account is signed out at once,** because every request checks
  the session in the database.

## Addresses

Answers look like `{ "success": true, "message": "...", "data": ... }`. Lists
add `pagination`, and errors have `"success": false` and a message for people.
Send the token of the sign-in as `Authorization: Bearer <token>`.

| Method | Address | Who | What |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | everybody | New customer or seller |
| POST | `/api/auth/login` | everybody | Sign in, returns the token |
| POST | `/api/auth/sign-out` | signed in | Ends the session |
| GET | `/api/auth/me` | signed in | Own account |
| PATCH | `/api/auth/profile` | signed in | Change own account |
| GET | `/api/categories`, `/api/categories/:id` | everybody | Categories with the number of medicines |
| POST, PUT, DELETE | `/api/categories`, `/api/categories/:id` | administrator | Manage categories |
| GET | `/api/medicines` | everybody | Search, filter, sort and page the medicines |
| GET | `/api/medicines/:id` | everybody | One medicine with its reviews |
| POST | `/api/orders` | customer | Place an order |
| GET | `/api/orders`, `/api/orders/:id` | customer | Own orders with their parcels |
| PATCH | `/api/orders/:id/cancel` | customer | Cancel before anything is prepared |
| GET | `/api/reviews/medicine/:medicineId` | everybody | Reviews of a medicine |
| GET | `/api/reviews/allowed/:medicineId` | signed in | May I review this medicine? |
| POST, PUT, DELETE | `/api/reviews`, `/api/reviews/:id` | customer | Own reviews |
| GET | `/api/seller/dashboard` | seller | Sales, best sellers, low stock |
| GET, POST, PUT, DELETE | `/api/seller/medicines`, `/api/seller/medicines/:id` | seller | Own medicines |
| GET | `/api/seller/orders` | seller | Own parcels |
| PATCH | `/api/seller/orders/:id/status` | seller | Move a parcel one step on |
| GET, PUT | `/api/seller/profile` | seller | Own shop |
| GET | `/api/admin/dashboard` | administrator | Figures of the whole shop |
| GET | `/api/admin/users`, `/api/admin/sellers` | administrator | Find accounts |
| PATCH | `/api/admin/users/:id` | administrator | Suspend and reactivate an account |
| GET | `/api/admin/orders` | administrator | All purchases |

`GET /api/medicines` understands `search`, `categories` (ids separated by
commas), `minPrice`, `maxPrice`, `inStock=true`, `sortBy` (`createdAt`, `name`,
`price`, `stock`), `sortOrder`, `page` and `limit` (at most 100).

## Demo accounts

| Role | E-mail | Password |
| --- | --- | --- |
| Customer | john.customer@email.com | customer123 |
| Seller | pharma.one@email.com | seller123 |
| Administrator | admin@medistore.com | admin123 |

In the live demo the administrator may look at everything but change nothing, and the
contact details of other people are hidden.

## Deploy

The API runs as one function on Vercel (`vercel.json`). Set the variables above
in the project. A deployment does not change the database: run
`npm run db:deploy` against it first.
