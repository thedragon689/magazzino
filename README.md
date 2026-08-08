# Gestionale Magazzino

Gestionale di magazzino multi-settore (retail, e-commerce, artigiani, horeca, logistica) con backend REST e frontend React.

**Repository:** [github.com/thedragon689/gestionale_magazzino](https://github.com/thedragon689/gestionale_magazzino)

## Stack

- **Backend:** Node.js, Express, TypeScript, Drizzle ORM, PostgreSQL (compatibile NeonDB serverless)
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router
- **Auth:** JWT, Argon2 per le password

## Requisiti

- Node.js >= 18 (LTS)
- PostgreSQL (locale o [Neon](https://neon.tech))

## Installazione

### 1. Clona e installa dipendenze

```bash
git clone https://github.com/thedragon689/gestionale_magazzino.git
cd gestionale_magazzino
npm install
cd frontend && npm install && cd ..
```

### 2. Configurazione

Copia l’esempio e imposta le variabili:

```bash
cp .env.example .env
```

In `.env` imposta almeno:

- **DATABASE_URL** – connection string PostgreSQL (es. Neon: `postgresql://user:pass@host/db?sslmode=require`)
- **JWT_SECRET** – chiave per i token (cambia in produzione)
- **PORT** – porta backend (default 3000)

### 3. Database

Applica schema e migrazioni:

```bash
npm run db:migrate
```

Oppure con Drizzle push (dev):

```bash
npm run db:push
```

### 4. Primo utente ADMIN

Crea un utente amministratore:

```bash
npm run seed:admin
```

Segui le istruzioni (es. `admin@gestionale.local` / `Admin123!`).

## Avvio

**Backend** (dalla root):

```bash
npm run dev
```

Server su [http://localhost:3000](http://localhost:3000). Documentazione API: [http://localhost:3000/docs](http://localhost:3000/docs).

**Frontend** (in un altro terminale):

```bash
cd frontend
npm run dev
```

App su [http://localhost:5173](http://localhost:5173). Il proxy inoltra `/api` al backend.

## Funzionalità

### Backend (API REST)

- **Auth:** login, registrazione pubblica (ruolo VIEWER), registrazione utenti da ADMIN (ruoli: ADMIN, OPERATOR, WAREHOUSE, VIEWER)
- **Prodotti:** CRUD, varianti
- **Magazzini:** CRUD
- **Giacenze:** consultazione, sotto scorta; carico merce (movimento IN)
- **Movimenti:** creazione (IN / OUT / TRANSFER), storico
- **Ordini:** CRUD, evasione (fulfill) con movimenti automatici
- **Fornitori e clienti:** CRUD

### Frontend

- Login e **registrazione utente** (tab Registrati)
- Dashboard con conteggi e anteprime
- Pagine con elenchi e **paginazione** (righe per pagina: 10, 25, 50, 100)
- Inserimento da interfaccia: Prodotti, Magazzini, Giacenze (carico merce), Movimenti, Ordini, Fornitori
- Filtri (magazzino, tipo ordine, sotto scorta)

## Script principali

| Script | Descrizione |
|--------|-------------|
| `npm run dev` | Backend in sviluppo (ts-node-dev) |
| `npm run build` | Build TypeScript in `dist/` |
| `npm start` | Avvio backend da `dist/` |
| `npm run seed:admin` | Crea utente ADMIN |
| `npm run db:migrate` | Applica migrazioni DB |
| `npm run db:push` | Sincronizza schema (dev) |
| `npm run db:studio` | Drizzle Studio (UI DB) |
| `npm test` | Test Jest |
| `npm run lint` | ESLint |

## Struttura progetto

```
gestionale_magazzino/
├── src/
│   ├── app/          # Express: routes, controllers, services, repositories, validators
│   ├── config/       # DB, env
│   ├── db/            # Schema Drizzle, migrazioni
│   ├── domain/        # Modelli di dominio
│   └── utils/         # JWT, password, logger
├── frontend/          # React (Vite, Tailwind)
├── scripts/          # seed-admin
├── tests/            # Test integrazione
├── drizzle.config.ts
└── package.json
```

## Licenza

[MIT](LICENSE) – Copyright (c) 2026 thedragon689.
