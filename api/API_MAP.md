# SolidBank Mock REST API (`json-server`)

Start locally on port `5174`:
```bash
npm run api
# or together with Vite:
npm run dev
```

## Endpoints
- `GET /api/cards` — List bank cards (`BLACK · USD`, `WHITE · EUR`)
- `PATCH /api/cards/:id` — Update balance or frozen state
- `GET /api/cashback/1` • `PATCH /api/cashback/1` — Read or withdraw Cashback & Savings Jar
- `GET /api/transactions` — Paginated, filtered, sorted operations list (`_page`, `_limit`, `_sort`, `_order`, `q`, `type`, `category`, `starred`)
- `GET /api/transactions/:id` — Single transaction receipt
- `POST /api/transactions` — Create new outgoing transfer record
- `PATCH /api/transactions/:id` — Toggle `starred` (Optimistic UI)
- `GET /api/recipients` — Saved recent recipients
- `GET /api/settings/1` • `PATCH /api/settings/1` — Client profile, theme & daily security limits

## Example Queries
- `/api/transactions?_page=1&_limit=6&_sort=date&_order=desc`
- `/api/transactions?type=expense&category=Electronics&q=apple`
- `/api/transactions?starred=true&_sort=amount&_order=desc`
