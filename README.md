# Gestionale Magazzino 🏭

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0%2B-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14%2B-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-Jest%20%7C%20Supertest-success)](https://jestjs.io/)

> Gestionale di magazzino multi-settore (retail, e-commerce, artigiani, HORECA, logistica) con backend REST, frontend React e mappa magazzino 2D/3D interattiva.

**Repository:** [github.com/thedragon689/magazzino](https://github.com/thedragon689/magazzino)

---

## 📸 Anteprima

| Dashboard | Mappa 2D Griglia | Mappa 3D Corridoi |
|-----------|------------------|-------------------|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Mappa 2D](docs/screenshots/map-2d.png) | ![Mappa 3D](docs/screenshots/map-3d.png) |

> 💡 *Gli screenshot sono salvati in `docs/screenshots/`.*

---

## 🚀 Quick Start (Docker)

Il modo più rapido per provare l'applicazione in locale:

```bash
git clone https://github.com/thedragon689/magazzino.git
cd magazzino
cp .env.example .env
docker compose -f docker-compose.dev.yml up --build
```

- **App:** http://localhost:5173
- **API Docs:** http://localhost:3000/docs
- **Drizzle Studio:** `npm run db:studio`

---

## 📋 Stack Tecnologico

| Livello | Tecnologie |
|---------|------------|
| **Backend** | Node.js, Express, TypeScript, Drizzle ORM, PostgreSQL |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, React Router, Three.js |
| **Auth & Sicurezza** | JWT (con `companyId`), Argon2, Helmet, CORS, Rate Limiting |
| **Testing** | Jest, Supertest |
| **DevOps** | Docker, Docker Compose |

---

## ⚙️ Requisiti

- **Backend:** Node.js >= 18 LTS, PostgreSQL >= 14
- **Frontend:** Node.js >= 18 LTS (Vite incluso nelle dipendenze)
- **Browser:** WebGL abilitato per la vista 3D
- **Opzionale:** Docker + Docker Compose

---

## 🛠️ Installazione Manuale

### 1. Clona il repository

```bash
git clone https://github.com/thedragon689/magazzino.git
cd magazzino
```

### 2. Installa le dipendenze

```bash
# Backend (root)
npm install

# Frontend
cd frontend && npm install && cd ..
```

### 3. Configura le variabili d'ambiente

```bash
cp .env.example .env
```

Modifica `.env` con i tuoi valori:

| Variabile | Obbligatoria | Default | Descrizione |
|-----------|:------------:|---------|-------------|
| `DATABASE_URL` | ✅ | — | Connection string PostgreSQL. Aggiungi `?sslmode=require` se usi NeonDB. |
| `JWT_SECRET` | ✅ | — | Chiave segreta per la firma dei token. **In produzione generala con:** `openssl rand -base64 32` |
| `PORT` | ❌ | `3000` | Porta del server Express |
| `CORS_ORIGINS` | ❌* | `*` (solo dev) | Allowlist origini separate da virgola. **In produzione obbligatoria** (es. `https://app.example.com`) |
| `SEED_ADMIN_EMAIL` | ❌ | `admin@gestionale.local` | Email dell'utente admin iniziale |
| `SEED_ADMIN_PASSWORD` | ❌ | `Admin123!x` | Password dell'utente admin iniziale (minimo 10 caratteri) |
| `SEED_COMPANY_NAME` | ❌ | `Demo Srl` | Nome dell'azienda di seed |
| `SEED_DEMO_FORCE` | ❌ | `0` | Imposta a `1` per sovrascrivere i dati demo esistenti |

\* In produzione `CORS_ORIGINS` è obbligatoria e non può contenere `*`.

> 🔒 **Nota sicurezza:** Non usare mai il JWT di default in produzione. Genera una chiave forte e conservala nel secret manager della piattaforma di deploy.

### 4. Database

Applica le migrazioni:

```bash
npm run db:migrate
```

In sviluppo puoi usare anche il push rapido (non consigliato in produzione):

```bash
npm run db:push
```

### 5. Seed iniziali

```bash
# Crea/aggiorna l'admin e l'azienda
npm run seed:admin

# Popola il database con dati demo commerciali
npm run seed:demo

# Per sovrascrivere i dati demo esistenti:
npm run seed:demo -- --force
```

**Credenziali di default (solo ambiente di sviluppo):**

- **Email:** `admin@gestionale.local`
- **Password:** `Admin123!x`

---

## ▶️ Avvio

### Backend (dalla root)

```bash
npm run dev
```

- **API Base:** http://localhost:3000
- **Documentazione API:** http://localhost:3000/docs (Swagger UI / OpenAPI 3.0)

### Frontend (secondo terminale)

```bash
cd frontend && npm run dev
```

- **Applicazione:** http://localhost:5173
- Il proxy Vite inoltra automaticamente le chiamate `/api` al backend.

---

## 🏗️ Architettura

```
┌─────────────┐      ┌──────────────┐      ┌─────────────────┐      ┌─────────────┐
│   Client    │─────▶│  Vite Proxy  │─────▶│ Express + JWT   │─────▶│ PostgreSQL  │
│  (React 18) │      │  (localhost) │      │ Drizzle ORM     │      │   (NeonDB)  │
└─────────────┘      └──────────────┘      └─────────────────┘      └─────────────┘
                                                  │
                                                  ▼
                                           ┌─────────────┐
                                           │  companyId  │
                                           │ Isolamento  │
                                           │  Multi-tenant│
                                           └─────────────┘
```

### Isolamento Multi-tenant

Ogni utente appartiene a un'azienda (`companyId`). Il token JWT include questo identificativo e **tutte le query al database sono filtrate automaticamente** per garantire l'isolamento completo dei dati tra tenant.

### Ruoli e Permessi (RBAC)

Allineato alle route attuali (`src/app/routes.ts`):

| Ruolo | Prodotti | Magazzini | Giacenze | Movimenti | Ordini | Utenti |
|-------|:--------:|:---------:|:--------:|:---------:|:------:|:------:|
| `ADMIN` | CRUD | CRUD | R* | CR | CRU + fulfill | CRUD |
| `OPERATOR` | CRU | CRU | R* | C | CRU + fulfill | — |
| `WAREHOUSE` | CRU | R | R* | C | CRU + fulfill | — |
| `VIEWER` | R | R | R | R | R | — |

\* Le giacenze si aggiornano tramite **movimenti** (IN/OUT/TRANSFER), non con endpoint di scrittura dedicati.

*Legenda: C=Create, R=Read, U=Update, D=Delete*

---

## ✨ Funzionalità

### Backend

- **Multi-tenant:** Isolamento dati per azienda tramite `companyId` nel JWT.
- **RBAC:** 4 ruoli con permessi granulari.
- **Autenticazione:** Login, registrazione pubblica (ruolo VIEWER), creazione utenti da ADMIN.
- **Stock atomico:** Movimenti con lock e incrementi sicuri; test di concorrenza inclusi.
- **Gestione prodotti:** Con e senza varianti (taglie, colori, ecc.).
- **Magazzini e ubicazioni:** Supporto multi-magazzino con mappa 2D/3D.
- **Movimenti:** Tipologie IN (carico), OUT (scarico), TRANSFER (trasferimento).
- **Ordini:** Acquisto e vendita con evasione automatica e aggiornamento stock.
- **Anagrafiche:** Fornitori e clienti integrati.
- **Sicurezza:** Helmet, CORS configurabile, rate limiting su auth, request ID tracing.

### Frontend

- **Tema:** Chiaro/scuro con persistenza.
- **Dashboard:** Scorte critiche, ultimi movimenti, anteprima mappa magazzino.
- **Mappa magazzino (`/map`):**
  - **Vista 3D Corridoi:** Navigazione interattiva con Three.js.
  - **Vista 2D Griglia:** Heatmap prelievi, colorazione stato scorta, riempimento zone.
- **CRUD avanzati:** Paginazione, skeleton loader, semafori scorta, sparkline trend.
- **Ordini:** Dettaglio fattura con stampa/PDF.
- **Localizzazione:** Formattazione quantità in italiano (decimali, separatori migliaia).

---

## 📡 API & Documentazione

L'API REST è documentata con **OpenAPI 3.0** e accessibile tramite Swagger UI.

| Ambiente | URL |
|----------|-----|
| Locale | http://localhost:3000/docs |

### Esempio autenticazione

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@gestionale.local","password":"Admin123!x"}'
```

> 📦 *Collection Postman/Insomnia disponibile in [`docs/postman-collection.json`](docs/postman-collection.json)*

---

## 🧪 Testing

```bash
# Test unitari e di integrazione
npm test

# Test concorrenza stock (race condition)
npm run test:concurrency

# Test RBAC e isolamento tenant
npm run test:rbac

# Linting
npm run lint
```

---

## 🚢 Deploy in Produzione

### Backend

Piattaforme consigliate:
- [Railway](https://railway.app/)
- [Render](https://render.com/)
- [Fly.io](https://fly.io/)
- VPS propria (PM2: `pm2 start dist/app/server.js`)

### Frontend

- [Vercel](https://vercel.com/)
- [Netlify](https://www.netlify.com/)
- Static hosting (output di `npm run build` in `frontend/dist`)

### Database

- [Neon](https://neon.tech/) (serverless, consigliato)
- [Supabase](https://supabase.com/)
- AWS RDS / Google Cloud SQL

### Checklist pre-deploy

- [ ] `JWT_SECRET` generato con `openssl rand -base64 32`
- [ ] `CORS_ORIGINS` impostato al dominio frontend
- [ ] `NODE_ENV=production`
- [ ] Database migrato (`npm run db:migrate`)
- [ ] Seed admin eseguito (`npm run seed:admin`)
- [ ] Rate limiting e Helmet attivi
- [ ] HTTPS obbligatorio

---

## 🐳 Docker Compose (Sviluppo)

File ufficiale: [`docker-compose.dev.yml`](docker-compose.dev.yml)

```bash
docker compose -f docker-compose.dev.yml up --build
```

Servizi: PostgreSQL 16, API Express (`:3000`), frontend Vite (`:5173`). All'avvio il backend esegue migrazioni, `seed:admin` e `seed:demo`.

---

## 🗺️ Roadmap & Future

### v1.1 – Q3 2026
- [ ] **API Pubblica con chiavi:** Endpoint REST dedicati per integrazioni e-commerce (Shopify, WooCommerce).
- [ ] **Notifiche push:** Avvisi per scorte critiche, ordini in arrivo e scadenze lotto.
- [ ] **Barcode & QR Scanner:** Scansione da webcam per movimenti rapidi IN/OUT.

### v1.2 – Q4 2026
- [ ] **Multi-magazzino avanzato:** Trasferimenti automatici tra sedi con algoritmo di ottimizzazione percorso.
- [ ] **Reportistica avanzata:** Esportazione PDF/Excel con grafici custom (trend vendite, rotazione scorte ABC).
- [ ] **App mobile PWA:** Interfaccia ottimizzata per tablet da magazzino e smartphone.

### v2.0 – 2027
- [ ] **AI Forecasting:** Previsione domanda basata su dati storici e stagionalità per suggerire riordini automatici.
- [ ] **Integrazione logistica:** Tracking spedizioni con corrieri (BRT, GLS, SDA) via API.
- [ ] **Magazzino 3D AR/VR:** Visualizzazione immersiva delle ubicazioni tramite visore o AR su mobile.

---

## 🆘 Troubleshooting

| Errore | Causa | Soluzione |
|--------|-------|-----------|
| `sslmode=require` | Connessione a NeonDB | Aggiungi `?sslmode=require` alla fine del `DATABASE_URL` |
| `CORS error` | Origine non abilitata | Imposta `CORS_ORIGINS` in `.env` con il dominio esatto del frontend |
| Mappa 3D nera / non renderizza | WebGL disabilitato o context lost | Abilita l'accelerazione hardware; usa **Ricarica 3D** sulla pagina Mappa |
| `ECONNREFUSED` su `/api` | Backend non attivo | Avvia il backend (`npm run dev` in root) e il frontend |
| `relation does not exist` | Migrazioni non applicate | Esegui `npm run db:migrate` prima del primo avvio |
| `Unauthorized` su tutte le API | Token scaduto o assente | Effettua nuovamente il login; controlla che `JWT_SECRET` sia coerente |
| `npm install` fallisce | Versione Node obsoleta | Aggiorna a Node.js >= 18 LTS (`node -v`) |

---

## 🤝 Contribuire

1. Forka il repository
2. Crea un branch: `git checkout -b feature/nuova-funzionalita`
3. Committa le modifiche: `git commit -m 'Aggiunta nuova funzionalita'`
4. Pusha il branch: `git push origin feature/nuova-funzionalita`
5. Apri una Pull Request

Per segnalare vulnerabilità di sicurezza, apri una **issue privata** o scrivi a: `security@gestionale-magazzino.local`

---

## 📁 Struttura Progetto

```
magazzino/
├── src/                 # API Express + Drizzle
│   ├── app/             # routes, controllers, services, middlewares
│   ├── config/          # DB, env validation
│   ├── db/              # schema, migrazioni e seed multi-tenant
│   └── domain/          # modelli e logica di dominio
├── frontend/            # React + Vite + mappa 2D/3D
│   ├── src/
│   │   ├── components/  # componenti riutilizzabili
│   │   ├── pages/       # viste principali
│   │   └── utils/       # helper UI (qty, heatmap, layout)
├── scripts/             # seed-admin, seed-demo-data
├── tests/               # integrazione, concurrency, rbac, tenant
├── docs/                # screenshot, collection API
├── docker-compose.dev.yml
├── Dockerfile
└── package.json
```

---

## 📜 Licenza

[MIT](LICENSE) – Copyright (c) 2026 thedragon689.
