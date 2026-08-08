# Frontend – Gestionale Magazzino

Interfaccia React (Vite + TypeScript + Tailwind) per il gestionale magazzino.

## Requisiti

- Node.js >= 18
- Backend su `http://localhost:3000`

## Installazione e avvio

```bash
cd frontend
npm install
npm run dev
```

Apri [http://localhost:5173](http://localhost:5173). Il proxy Vite inoltra `/api`, `/docs`, `/health` al backend.

## Login (dopo seed nella root)

```bash
# dalla root del repo
npm run seed:admin
npm run seed:demo   # opzionale, dataset ricco per demo
```

- **Email:** `admin@gestionale.local`
- **Password:** `Admin123!x`

## Funzionalità UI

- Dashboard, prodotti, magazzini, giacenze, movimenti, ordini, fornitori
- **Mappa** (`/map`): corridoi 3D o griglia 2D; colorazioni stato / heatmap / riempimento
- Tema chiaro/scuro, paginazione, skeleton, badge scorta, sparkline
- Fattura ordine con stampa/PDF
- Quantità decimali (formato italiano)

## Build

```bash
npm run build
npm run preview
```

In produzione configura il reverse proxy verso le stesse path del backend.
