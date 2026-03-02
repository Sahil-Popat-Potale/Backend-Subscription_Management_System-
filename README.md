# SMS Backend (Node.js + Express + MySQL)

## Setup
1. Copy `.env.example` to `.env` and set DB credentials.
2. Install: ```npm install```

3. Create DB & table: run `seed.sql` in your MySQL client:

```mysql -u root -p < seed.sql```

4. Start dev server:

```npm run dev```

or

```npm start```

## Endpoints
- `GET /api/subscriptions`
- `GET /api/subscriptions/:id`
- `POST /api/subscriptions`
- `PUT /api/subscriptions/:id`
- `DELETE /api/subscriptions/:id`
- `GET /api/health`
