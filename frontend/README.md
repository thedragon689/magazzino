# Frontend – Gestionale Magazzino

Interfaccia React (Vite + TypeScript + Tailwind) per il backend del gestionale magazzino.

## Requisiti

- Node.js >= 18
- Backend in esecuzione su `http://localhost:3000`

## Installazione

```bash
cd frontend
npm install
```

## Avvio in sviluppo

```bash
npm run dev
```

Apri [http://localhost:5173](http://localhost:5173). Le richieste a `/api` vengono inoltrate al backend (proxy Vite).

## Login

Dopo aver creato un utente admin con `npm run seed:admin` (nella root del progetto):

- **Email:** `admin@gestionale.local`
- **Password:** `Admin123!`

## Funzionalità

- **Dashboard:** conteggi (prodotti, magazzini), prodotti sotto scorta, ultimi movimenti
- **Prodotti:** elenco prodotti
- **Magazzini:** elenco magazzini
- **Giacenze:** giacenze per magazzino; filtro “sotto scorta minima”
- **Movimenti:** ultimi movimenti (IN/OUT/TRANSFER)
- **Ordini:** elenco ordini (acquisti/vendite) con filtro per tipo

## Build per produzione

```bash
npm run build
```

Output in `dist/`. Per servire in locale: `npm run preview`.

## Configurazione

In dev il proxy Vite inoltra `/api`, `/docs`, `/health` al backend. In produzione configura il reverse proxy (nginx, ecc.) per inoltrare le stesse path al backend.
