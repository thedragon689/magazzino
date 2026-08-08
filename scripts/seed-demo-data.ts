/**
 * Dati fittizi commerciali per demo UI (magazzini, fornitori, prodotti, giacenze, movimenti, ordini, clienti).
 * Uso: npm run seed:demo
 * Force: npm run seed:demo -- --force   oppure SEED_DEMO_FORCE=1
 * Usa l'azienda dell'admin (SEED_ADMIN_EMAIL o admin@gestionale.local).
 */
import "dotenv/config";
import { and, eq, inArray, like, or } from "drizzle-orm";
import { db, closeDb } from "../src/config/db";
import {
  users,
  warehouses,
  products,
  productVariants,
  stockLevels,
  suppliers,
  customers,
  orders,
  orderItems,
  movements,
  type Product,
} from "../src/db/schema";

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@gestionale.local";
const MARKER_CODE = "DEMO-NORD";
const FORCE =
  process.env.SEED_DEMO_FORCE === "1" ||
  process.argv.includes("--force") ||
  process.argv.includes("-f");

// ── Deterministic PRNG (Mulberry32) ──────────────────────────────────────────
function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260808);

function randInt(min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)]!;
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(n));
  const frac = n - Math.floor(n);
  const hour = 8 + Math.floor(frac * 10) + (Math.floor(n) % 5);
  const minute = Math.floor((n * 17) % 60);
  d.setHours(hour % 24, minute, Math.floor((n * 31) % 60), 0);
  return d;
}

async function insertInBatches<T>(
  rows: T[],
  batchSize: number,
  insertFn: (batch: T[]) => Promise<unknown>
): Promise<void> {
  for (let i = 0; i < rows.length; i += batchSize) {
    await insertFn(rows.slice(i, i + batchSize));
  }
}

// ── Dataset definitions ──────────────────────────────────────────────────────

const WAREHOUSES = [
  { name: "Magazzino Nord", code: "DEMO-NORD", address: "Via Industriale 12, Milano" },
  { name: "Magazzino Sud", code: "DEMO-SUD", address: "Contrada Macchia 8, Napoli" },
  { name: "Hub Centrale", code: "DEMO-HUB", address: "Z.I. Interporto, Bologna" },
  { name: "Deposito Express", code: "DEMO-EXP", address: "Via Logistica 3, Torino" },
  { name: "Cella Frigo", code: "DEMO-FRIGO", address: "Via del Freddo 1, Verona" },
  { name: "Polo Est", code: "DEMO-EST", address: "Via Aquileia 44, Trieste" },
  { name: "Centro Automotive", code: "DEMO-AUTO", address: "Strada del Motore 9, Modena" },
  { name: "Deposito Edilizia", code: "DEMO-EDIL", address: "Via Cantieri 21, Bari" },
  { name: "Magazzino Stagionale", code: "DEMO-SEAS", address: "Via del Porto 5, Genova" },
  { name: "Punto Retail", code: "DEMO-RET", address: "Corso Italia 88, Firenze" },
] as const;

const SUPPLIERS = [
  { name: "Forniture Alfa Srl", vat: "IT00110011001", email: "ordini@alfa-demo.it", phone: "+39 02 1111222", address: "Via Commercio 1, Milano" },
  { name: "Beta Componenti SpA", vat: "IT00220022002", email: "vendite@beta-demo.it", phone: "+39 06 2222333", address: "Via Tiburtina 100, Roma" },
  { name: "Gamma Pack Snc", vat: "IT00330033003", email: "info@gamma-demo.it", phone: "+39 011 3333444", address: "Corso Francia 50, Torino" },
  { name: "Delta Raw Materials", vat: "IT00440044004", email: "sales@delta-demo.it", phone: "+39 051 4444555", address: "Via Emilia 22, Bologna" },
  { name: "Epsilon Tech Supply", vat: "IT00550055005", email: "hello@epsilon-demo.it", phone: "+39 02 5555666", address: "Via Torri Bianche 9, Vimercate" },
  { name: "Zeta Industrial", vat: "IT00660066006", email: "acquisto@zeta-demo.it", phone: "+39 081 6666777", address: "Via Marina 7, Napoli" },
  { name: "Eta Logistics Parts", vat: "IT00770077007", email: "parts@eta-demo.it", phone: "+39 045 7777888", address: "Via Gardesana 15, Verona" },
  { name: "Theta Chemicals", vat: "IT00880088008", email: "lab@theta-demo.it", phone: "+39 055 8888999", address: "Via Fiorentina 4, Firenze" },
  { name: "Iota Packaging", vat: "IT00990099009", email: "box@iota-demo.it", phone: "+39 02 9999000", address: "Via Mecenate 18, Milano" },
  { name: "Kappa Fasteners", vat: "IT01001001001", email: "viti@kappa-demo.it", phone: "+39 030 1010101", address: "Via Milano 33, Brescia" },
  { name: "Lambda Safety Gear", vat: "IT01101101101", email: "dpi@lambda-demo.it", phone: "+39 049 1111222", address: "Via Venezia 2, Padova" },
  { name: "Mu Office Supplies", vat: "IT01201201201", email: "ufficio@mu-demo.it", phone: "+39 06 1212121", address: "Via Nazionale 80, Roma" },
  { name: "Nu Cold Chain Srl", vat: "IT01301301301", email: "freddo@nucold-demo.it", phone: "+39 045 1313131", address: "Via Gelata 3, Verona" },
  { name: "Xi Auto Parts", vat: "IT01401401401", email: "ricambi@xiauto-demo.it", phone: "+39 059 1414141", address: "Via Ferrari 12, Modena" },
  { name: "Omicron Edil Supply", vat: "IT01501501501", email: "cantiere@omicron-demo.it", phone: "+39 080 1515151", address: "Via Muratori 8, Bari" },
  { name: "Pi Cleaning Pro", vat: "IT01601601601", email: "clean@pi-demo.it", phone: "+39 02 1616161", address: "Via Pulita 4, Milano" },
  { name: "Rho Electric SpA", vat: "IT01701701701", email: "cavi@rho-demo.it", phone: "+39 011 1717171", address: "Corso Volt 20, Torino" },
  { name: "Sigma Tooling", vat: "IT01801801801", email: "utensili@sigma-demo.it", phone: "+39 030 1818181", address: "Via Attrezzi 6, Brescia" },
  { name: "Tau Maintenance", vat: "IT01901901901", email: "manutenzione@tau-demo.it", phone: "+39 051 1919191", address: "Via Officina 11, Bologna" },
  { name: "Upsilon Plastics", vat: "IT02002002001", email: "plastica@upsilon-demo.it", phone: "+39 041 2020202", address: "Via Laguna 2, Venezia" },
  { name: "Phi Metalworks", vat: "IT02102102101", email: "metallo@phi-demo.it", phone: "+39 010 2121212", address: "Via Porto 15, Genova" },
  { name: "Chi Pharma Lab", vat: "IT02202202201", email: "lab@chi-demo.it", phone: "+39 055 2222222", address: "Via Scienza 9, Firenze" },
  { name: "Psi Bulk Chemicals", vat: "IT02302302301", email: "bulk@psi-demo.it", phone: "+39 081 2323232", address: "Via Chimica 7, Napoli" },
  { name: "Omega Warehouse Kit", vat: "IT02402402401", email: "kit@omega-demo.it", phone: "+39 02 2424242", address: "Via Scaffale 3, Milano" },
  { name: "Adriatica Fast Delivery", vat: "IT02502502501", email: "logistica@adriatica-demo.it", phone: "+39 071 2525252", address: "Via Ancona 10, Ancona" },
  { name: "Padana Screws Srl", vat: "IT02602602601", email: "bulloni@padana-demo.it", phone: "+39 037 2626262", address: "Via Po 4, Cremona" },
  { name: "Sicilia Tech Import", vat: "IT02702702701", email: "import@sicilia-demo.it", phone: "+39 091 2727272", address: "Via Oreto 18, Palermo" },
  { name: "Trentino Wood Pack", vat: "IT02802802801", email: "legno@trentino-demo.it", phone: "+39 046 2828282", address: "Via Dolomiti 1, Trento" },
] as const;

const CUSTOMERS = [
  { name: "Cliente Retail Nord", vat: "IT10010010001", email: "acquisti@retailnord-demo.it", phone: "+39 02 2002002", address: "Corso Buenos Aires 10, Milano" },
  { name: "Officina Meccanica Rossi", vat: "IT10020020002", email: "rossi@officina-demo.it", phone: "+39 011 3003003", address: "Via Po 5, Torino" },
  { name: "Edilizia Verde Scarl", vat: "IT10030030003", email: "cantiere@edilverde-demo.it", phone: "+39 051 4004004", address: "Via Marconi 9, Bologna" },
  { name: "Hotel Belvedere", vat: "IT10040040004", email: "procurement@belvedere-demo.it", phone: "+39 045 5005005", address: "Lungolago 1, Garda" },
  { name: "Clinic Care Srl", vat: "IT10050050005", email: "magazzino@clinic-demo.it", phone: "+39 06 6006006", address: "Via Salaria 200, Roma" },
  { name: "School Campus Est", vat: "IT10060060006", email: "forniture@campus-demo.it", phone: "+39 041 7007007", address: "Calle Larga 3, Venezia" },
  { name: "Auto Service Express", vat: "IT10070070007", email: "ricambi@autoservice-demo.it", phone: "+39 081 8008008", address: "Via Domiziana 40, Napoli" },
  { name: "Food Market Plus", vat: "IT10080080008", email: "buyer@foodplus-demo.it", phone: "+39 055 9009009", address: "Via Toscanella 6, Firenze" },
  { name: "Logistica Tirreno SpA", vat: "IT10090090009", email: "ops@tirreno-demo.it", phone: "+39 010 1010101", address: "Via del Molo 12, Genova" },
  { name: "Cantieri del Sud", vat: "IT10100100100", email: "ordini@cantierisud-demo.it", phone: "+39 080 1111222", address: "Via Murat 7, Bari" },
  { name: "Farmacia Centrale Group", vat: "IT10110110101", email: "centrale@farmacia-demo.it", phone: "+39 02 1313131", address: "Via Dante 3, Milano" },
  { name: "GDO Adriatica", vat: "IT10120120102", email: "buyer@gdoadriatica-demo.it", phone: "+39 071 1414141", address: "Via Marche 22, Ancona" },
  { name: "Officine Emilia", vat: "IT10130130103", email: "acquisti@officineemilia-demo.it", phone: "+39 059 1515151", address: "Via dell'Industria 8, Modena" },
  { name: "Resort Costa Blu", vat: "IT10140140104", email: "procurement@costablu-demo.it", phone: "+39 078 1616161", address: "Lungomare 50, Olbia" },
  { name: "Manutenzione Impianti Nord", vat: "IT10150150105", email: "tecnici@minord-demo.it", phone: "+39 030 1717171", address: "Via Brescia 14, Bergamo" },
  { name: "Studio Architetti Verdi", vat: "IT10160160106", email: "studio@archverdi-demo.it", phone: "+39 055 1818181", address: "Via Tornabuoni 2, Firenze" },
  { name: "Trasporti Veloci Srl", vat: "IT10170170107", email: "flotte@trasportiveloci-demo.it", phone: "+39 06 1919191", address: "Via Ostiense 90, Roma" },
  { name: "Laboratorio Analisi Delta", vat: "IT10180180108", email: "lab@analisidelta-demo.it", phone: "+39 049 2020202", address: "Via Scienza 5, Padova" },
  { name: "Catena Supermercati Est", vat: "IT10190190109", email: "centralbuyer@supermercatiest-demo.it", phone: "+39 040 2121212", address: "Via Carducci 11, Trieste" },
  { name: "Impresa Pulizie Flash", vat: "IT10200200200", email: "acquisti@pulizieflash-demo.it", phone: "+39 02 2222222", address: "Via Lorenteggio 30, Milano" },
  { name: "Concessionaria Auto Modena", vat: "IT10210210201", email: "ricambi@automodena-demo.it", phone: "+39 059 2323232", address: "Viale Italia 100, Modena" },
  { name: "Costruzioni Alpine Scarl", vat: "IT10220220202", email: "cantiere@alpine-demo.it", phone: "+39 046 2424242", address: "Via Alpi 6, Trento" },
] as const;

type VariantDef = { variantCode: string; barcode: string };
type ProductDef = {
  sku: string;
  name: string;
  description: string;
  category: string;
  unitOfMeasure: string;
  hasVariants: boolean;
  basePrice: number;
  variants?: VariantDef[];
};

function p(
  sku: string,
  name: string,
  description: string,
  category: string,
  unitOfMeasure: string,
  basePrice: number,
  variants?: VariantDef[]
): ProductDef {
  return {
    sku,
    name,
    description,
    category,
    unitOfMeasure,
    hasVariants: Boolean(variants?.length),
    basePrice,
    variants,
  };
}

const PRODUCTS: ProductDef[] = [
  // Ferramenta (8)
  p("DEMO-FER-001", "Vite M6 zincata", "Conf. 100 pz, testa esagonale", "Ferramenta", "pz", 4.5),
  p("DEMO-FER-002", "Dado M6", "Esagonale classe 8", "Ferramenta", "pz", 2.2),
  p("DEMO-FER-003", "Bullone M10x50", "Conf. 50 pz zincato", "Ferramenta", "pz", 8.9),
  p("DEMO-FER-004", "Rondella piana M8", "Conf. 200 pz", "Ferramenta", "pz", 1.8),
  p("DEMO-FER-005", "Vite autofilettante 4.2", "Conf. 500 pz", "Ferramenta", "pz", 6.5),
  p("DEMO-FER-006", "Chiodo acciaio 50mm", "Scatola 1kg", "Ferramenta", "kg", 3.4),
  p("DEMO-FER-007", "Catena zincata 6mm", "Bobina 25m", "Ferramenta", "m", 18.0),
  p("DEMO-FER-008", "Lucchetto ottone 40mm", "Con 3 chiavi", "Ferramenta", "pz", 12.5),
  // Imballaggio (7)
  p("DEMO-IMB-001", "Nastro imballo 48mm", "Rotolo 66m trasparente", "Imballaggio", "pz", 2.9),
  p("DEMO-IMB-002", "Scatola cartone 40x30x20", "Ondulato doppio", "Imballaggio", "pz", 1.4),
  p("DEMO-IMB-003", "Film stretch 500mm", "Bobina 2.5kg", "Imballaggio", "pz", 9.8),
  p("DEMO-IMB-004", "Angolare cartone", "Conf. 100 pz", "Imballaggio", "pz", 7.2),
  p("DEMO-IMB-005", "Sacca pluriball 50cm", "Rotolo 100m", "Imballaggio", "pz", 14.5),
  p("DEMO-IMB-006", "Reggia PP 12mm", "Bobina 1000m", "Imballaggio", "pz", 22.0),
  p("DEMO-IMB-007", "Etichette spedizione A6", "Rotolo 500 pz", "Imballaggio", "pz", 11.0),
  // Sicurezza (6) — guanti e scarpe con varianti
  p("DEMO-SIC-001", "Guanti nitrile", "DPI categoria III, conf. 100", "Sicurezza", "pz", 15.0, [
    { variantCode: "S", barcode: "8000000000011" },
    { variantCode: "M", barcode: "8000000000012" },
    { variantCode: "L", barcode: "8000000000013" },
    { variantCode: "XL", barcode: "8000000000014" },
  ]),
  p("DEMO-SIC-002", "Casco protezione", "EN 397 bianco", "Sicurezza", "pz", 18.5),
  p("DEMO-SIC-003", "Occhiali antinfortunistici", "Lente trasparente", "Sicurezza", "pz", 6.9),
  p("DEMO-SIC-004", "Scarpe antinfortunistiche S3", "Puntale composito", "Sicurezza", "pz", 49.0, [
    { variantCode: "40", barcode: "8000000000021" },
    { variantCode: "42", barcode: "8000000000022" },
    { variantCode: "44", barcode: "8000000000023" },
    { variantCode: "46", barcode: "8000000000024" },
  ]),
  p("DEMO-SIC-005", "Gilet alta visibilità", "Classe 2 arancio", "Sicurezza", "pz", 8.5),
  p("DEMO-SIC-006", "Mascherina FFP2", "Conf. 20 pz", "Sicurezza", "pz", 12.0),
  // Manutenzione (6)
  p("DEMO-MAN-001", "Olio lubrificante 5L", "ISO VG 46", "Manutenzione", "lt", 28.0),
  p("DEMO-MAN-002", "Filtro aria industriale", "Ricambio generico", "Manutenzione", "pz", 16.5),
  p("DEMO-MAN-003", "Grasso al litio 400g", "Cartuccia", "Manutenzione", "pz", 7.8),
  p("DEMO-MAN-004", "Spray sbloccante 400ml", "Multiuso", "Manutenzione", "pz", 5.5),
  p("DEMO-MAN-005", "Cinghia trasmissione A38", "Standard", "Manutenzione", "pz", 14.2),
  p("DEMO-MAN-006", "Kit guarnizioni pompa", "Universale", "Manutenzione", "pz", 22.5),
  // Ufficio (5)
  p("DEMO-UFF-001", "Carta A4 risma", "500 fogli 80g", "Ufficio", "pz", 4.9),
  p("DEMO-UFF-002", "Toner laser nero", "Compatibile HP", "Ufficio", "pz", 38.0),
  p("DEMO-UFF-003", "Penna a sfera blu", "Conf. 50 pz", "Ufficio", "pz", 6.5),
  p("DEMO-UFF-004", "Cartellina sospesa", "Conf. 25 pz", "Ufficio", "pz", 11.2),
  p("DEMO-UFF-005", "Nastro adesivo ufficio", "Conf. 6 rotoli", "Ufficio", "pz", 3.8),
  // Logistica (6)
  p("DEMO-LOG-001", "Pallet EPAL", "120x80 cm", "Logistica", "pz", 14.0),
  p("DEMO-LOG-002", "Transpallet manuale 2.5t", "Forche 1150mm", "Logistica", "pz", 289.0),
  p("DEMO-LOG-003", "Contenitore plastica 60L", "Impilabile", "Logistica", "pz", 18.5),
  p("DEMO-LOG-004", "Etichettatrice termica", "USB 203dpi", "Logistica", "pz", 145.0),
  p("DEMO-LOG-005", "Nastro segnaletico giallo/nero", "Rotolo 33m", "Logistica", "pz", 9.5),
  p("DEMO-LOG-006", "Carrello portapacchi", "Portata 150kg", "Logistica", "pz", 65.0),
  // Elettrico (6)
  p("DEMO-ELE-001", "Cavo elettrico 3x1.5", "Rotolo 100m", "Elettrico", "m", 85.0),
  p("DEMO-ELE-002", "Lampada LED 20W", "Neutro 4000K", "Elettrico", "pz", 12.5),
  p("DEMO-ELE-003", "Interruttore magnetotermico 16A", "1P+N", "Elettrico", "pz", 22.0),
  p("DEMO-ELE-004", "Presa industriale CEE 16A", "3P+N+T", "Elettrico", "pz", 18.9),
  p("DEMO-ELE-005", "Canalina PVC 40x25", "Barra 2m", "Elettrico", "m", 4.2),
  p("DEMO-ELE-006", "Prolunga industriale 10m", "IP44", "Elettrico", "pz", 28.0),
  // Pulizia (5)
  p("DEMO-PUL-001", "Detergente industriale 10L", "Sgrassatore", "Pulizia", "lt", 19.5),
  p("DEMO-PUL-002", "Carta asciugatutto industriale", "Bobina 800 strappi", "Pulizia", "pz", 14.0),
  p("DEMO-PUL-003", "Disinfettante superfici 5L", "Alcolico", "Pulizia", "lt", 16.8),
  p("DEMO-PUL-004", "Sacchetti rifiuti 120L", "Conf. 50 pz", "Pulizia", "pz", 11.5),
  p("DEMO-PUL-005", "Mocio professionale", "Con manico telescopico", "Pulizia", "pz", 22.0),
  // Edilizia (6)
  p("DEMO-EDI-001", "Cemento Portland 25kg", "Classe 32.5", "Edilizia", "pz", 6.8),
  p("DEMO-EDI-002", "Malta rapida 5kg", "Presa 15 min", "Edilizia", "pz", 8.5),
  p("DEMO-EDI-003", "Guaina bituminosa", "Rotolo 10m", "Edilizia", "pz", 32.0),
  p("DEMO-EDI-004", "Rete elettrosaldata 6mm", "Foglio 2x1m", "Edilizia", "pz", 18.5),
  p("DEMO-EDI-005", "Guanti da cantiere", "Pelle fiore, conf. 12", "Edilizia", "pz", 24.0, [
    { variantCode: "M", barcode: "8000000000031" },
    { variantCode: "L", barcode: "8000000000032" },
    { variantCode: "XL", barcode: "8000000000033" },
  ]),
  p("DEMO-EDI-006", "Livella laser 360°", "Batteria Li-Ion", "Edilizia", "pz", 189.0),
  // Automotive (5)
  p("DEMO-AUT-001", "Olio motore 5W-30 5L", "Sintetico ACEA C3", "Automotive", "lt", 42.0),
  p("DEMO-AUT-002", "Filtro olio universale", "Compatibile multi-marca", "Automotive", "pz", 9.5),
  p("DEMO-AUT-003", "Pastiglie freno ant.", "Set assale", "Automotive", "pz", 38.0),
  p("DEMO-AUT-004", "Liquido freni DOT4 1L", "Normativa ECE", "Automotive", "lt", 7.2),
  p("DEMO-AUT-005", "Batteria 12V 60Ah", "AGM start-stop", "Automotive", "pz", 125.0),
  // Freddo (5)
  p("DEMO-FRE-001", "Gel refrigerante -18°C", "Conf. 10 mattonelle", "Freddo", "pz", 15.5),
  p("DEMO-FRE-002", "Sacca isotermica 40L", "Con manici", "Freddo", "pz", 28.0),
  p("DEMO-FRE-003", "Termometro digitale frigo", "Sonda esterna", "Freddo", "pz", 22.5),
  p("DEMO-FRE-004", "Nastro sigillante freddo", "Rotolo 50m", "Freddo", "pz", 11.0),
  p("DEMO-FRE-005", "Guanti freezer -30°C", "Foderati, conf. 6 paia", "Freddo", "pz", 35.0),
  // Chimica (5)
  p("DEMO-CHI-001", "Solvente diluente 5L", "Nitro", "Chimica", "lt", 18.0),
  p("DEMO-CHI-002", "Acido cloridrico 10L", "Soluzione 10%", "Chimica", "lt", 12.5),
  p("DEMO-CHI-003", "Soda caustica scaglie 5kg", "Tecnica", "Chimica", "kg", 14.8),
  p("DEMO-CHI-004", "Antigelo concentrato 5L", "G12++", "Chimica", "lt", 19.5),
  p("DEMO-CHI-005", "Colla epossidica bicomponente", "Kit 500g", "Chimica", "pz", 16.0),
];

const ORDER_STATUSES = [
  "DRAFT",
  "CONFIRMED",
  "PARTIALLY_FULFILLED",
  "FULFILLED",
  "CANCELLED",
] as const;

type StockProfile = "critical" | "reorder" | "ok" | "empty" | "surplus";

function qtyForProfile(profile: StockProfile, minQty: number): number {
  switch (profile) {
    case "critical":
      return Math.max(0, Math.floor(minQty * 0.15) + randInt(0, 2));
    case "reorder":
      return Math.floor(minQty * 0.7) + randInt(0, 3);
    case "ok":
      return minQty + randInt(10, 80);
    case "empty":
      return 0;
    case "surplus":
      return minQty * 4 + randInt(50, 200);
  }
}

function profileForIndex(i: number): StockProfile {
  const profiles: StockProfile[] = ["critical", "reorder", "ok", "empty", "surplus", "ok", "ok", "reorder"];
  return profiles[i % profiles.length]!;
}

// ── Wipe DEMO data ───────────────────────────────────────────────────────────

async function wipeDemoData(companyId: string): Promise<void> {
  console.log("Force reseed: cancellazione dati DEMO esistenti...");

  const demoWh = await db
    .select({ id: warehouses.id })
    .from(warehouses)
    .where(and(eq(warehouses.companyId, companyId), like(warehouses.code, "DEMO-%")));
  const whIds = demoWh.map((w) => w.id);

  const demoProd = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.companyId, companyId), like(products.sku, "DEMO-%")));
  const prodIds = demoProd.map((p) => p.id);

  const demoSup = await db
    .select({ id: suppliers.id })
    .from(suppliers)
    .where(and(eq(suppliers.companyId, companyId), like(suppliers.email, "%-demo.it")));
  const supIds = demoSup.map((s) => s.id);

  const demoCust = await db
    .select({ id: customers.id })
    .from(customers)
    .where(and(eq(customers.companyId, companyId), like(customers.email, "%-demo.it")));
  const custIds = demoCust.map((c) => c.id);

  // Orders linked to demo suppliers/customers or with demo products in items
  const orderIdSet = new Set<string>();
  if (supIds.length || custIds.length) {
    const conditions = [];
    if (supIds.length) conditions.push(inArray(orders.supplierId, supIds));
    if (custIds.length) conditions.push(inArray(orders.customerId, custIds));
    const linked = await db
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.companyId, companyId), or(...conditions)));
    for (const o of linked) orderIdSet.add(o.id);
  }
  if (prodIds.length) {
    const viaItems = await db
      .select({ orderId: orderItems.orderId })
      .from(orderItems)
      .where(inArray(orderItems.productId, prodIds));
    for (const row of viaItems) orderIdSet.add(row.orderId);
  }
  const orderIds = [...orderIdSet];

  // Clear relatedOrderId on movements before deleting orders
  if (orderIds.length) {
    await db
      .update(movements)
      .set({ relatedOrderId: null })
      .where(inArray(movements.relatedOrderId, orderIds));
    await db.delete(orderItems).where(inArray(orderItems.orderId, orderIds));
    await db.delete(orders).where(inArray(orders.id, orderIds));
  }

  // Movements for demo warehouses or products
  if (whIds.length || prodIds.length) {
    const movConds = [];
    if (whIds.length) {
      movConds.push(inArray(movements.warehouseId, whIds));
      movConds.push(inArray(movements.fromWarehouseId, whIds));
      movConds.push(inArray(movements.toWarehouseId, whIds));
    }
    if (prodIds.length) movConds.push(inArray(movements.productId, prodIds));
    await db.delete(movements).where(or(...movConds));
  }

  if (whIds.length) {
    await db.delete(stockLevels).where(inArray(stockLevels.warehouseId, whIds));
  }
  if (prodIds.length) {
    await db.delete(stockLevels).where(inArray(stockLevels.productId, prodIds));
    // variants cascade from products, but delete stock/order refs already handled
    await db.delete(productVariants).where(inArray(productVariants.productId, prodIds));
    await db.delete(products).where(inArray(products.id, prodIds));
  }

  if (whIds.length) {
    await db.delete(warehouses).where(inArray(warehouses.id, whIds));
  }
  if (supIds.length) {
    await db.delete(suppliers).where(inArray(suppliers.id, supIds));
  }
  if (custIds.length) {
    await db.delete(customers).where(inArray(customers.id, custIds));
  }

  console.log("Wipe DEMO completato.");
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const [admin] = await db.select().from(users).where(eq(users.email, ADMIN_EMAIL)).limit(1);
  if (!admin) {
    console.error(`Admin non trovato (${ADMIN_EMAIL}). Esegui prima: npm run seed:admin`);
    await closeDb();
    process.exit(1);
    return;
  }

  const companyId = admin.companyId;
  const userId = admin.id;

  const existingWh = await db
    .select()
    .from(warehouses)
    .where(and(eq(warehouses.code, MARKER_CODE), eq(warehouses.companyId, companyId)))
    .limit(1);

  if (existingWh.length > 0) {
    if (!FORCE) {
      console.log(
        `Dati DEMO già presenti (marker ${MARKER_CODE}). Skip. Usa --force o SEED_DEMO_FORCE=1 per riseminare.`
      );
      await closeDb();
      process.exit(0);
      return;
    }
    await wipeDemoData(companyId);
  }

  console.log("Seed DEMO per company", companyId);
  console.log(`  Prodotti definiti: ${PRODUCTS.length}`);

  const whRows = await db
    .insert(warehouses)
    .values(WAREHOUSES.map((w) => ({ ...w, companyId })))
    .returning();

  const whByCode = new Map(whRows.map((w) => [w.code, w]));
  const nord = whByCode.get("DEMO-NORD")!;
  const frigo = whByCode.get("DEMO-FRIGO")!;
  const auto = whByCode.get("DEMO-AUTO")!;
  const edil = whByCode.get("DEMO-EDIL")!;
  const otherWh = whRows.filter((w) => w.code !== "DEMO-NORD");

  const supRows = await db
    .insert(suppliers)
    .values(
      SUPPLIERS.map((s) => ({
        companyId,
        name: s.name,
        vatNumber: s.vat,
        email: s.email,
        phone: s.phone,
        address: s.address,
      }))
    )
    .returning();

  const custRows = await db
    .insert(customers)
    .values(
      CUSTOMERS.map((c) => ({
        companyId,
        name: c.name,
        vatNumber: c.vat,
        email: c.email,
        phone: c.phone,
        address: c.address,
      }))
    )
    .returning();

  const productRows: Product[] = [];
  const productDefsById = new Map<string, ProductDef>();
  const variantByProduct = new Map<string, Array<{ id: string; variantCode: string }>>();

  for (const def of PRODUCTS) {
    const [prod] = await db
      .insert(products)
      .values({
        companyId,
        sku: def.sku,
        name: def.name,
        description: def.description,
        category: def.category,
        unitOfMeasure: def.unitOfMeasure,
        hasVariants: def.hasVariants,
      })
      .returning();
    if (!prod) throw new Error("product insert failed");
    productRows.push(prod);
    productDefsById.set(prod.id, def);

    if (def.variants?.length) {
      const vars = await db
        .insert(productVariants)
        .values(
          def.variants.map((v) => ({
            productId: prod.id,
            variantCode: v.variantCode,
            barcode: v.barcode,
          }))
        )
        .returning();
      variantByProduct.set(
        prod.id,
        vars.map((v) => ({ id: v.id, variantCode: v.variantCode }))
      );
    }
  }

  // ── Dense stock ────────────────────────────────────────────────────────────
  type StockRow = {
    warehouseId: string;
    productId: string;
    productVariantId: string | null;
    quantity: string;
    minQuantity: string;
  };
  const stockKey = (whId: string, prodId: string, varId: string | null) =>
    `${whId}|${prodId}|${varId ?? "null"}`;
  const stockMap = new Map<string, StockRow>();

  function addStock(
    warehouseId: string,
    productId: string,
    productVariantId: string | null,
    quantity: number,
    minQuantity: number
  ) {
    const key = stockKey(warehouseId, productId, productVariantId);
    if (stockMap.has(key)) return;
    stockMap.set(key, {
      warehouseId,
      productId,
      productVariantId,
      quantity: String(quantity),
      minQuantity: String(minQuantity),
    });
  }

  for (let i = 0; i < productRows.length; i++) {
    const prod = productRows[i]!;
    const def = productDefsById.get(prod.id)!;
    const variants = variantByProduct.get(prod.id);
    const minBase = 10 + (i % 8) * 5;
    const profile = profileForIndex(i);

    const place = (whId: string, varId: string | null, profileOverride?: StockProfile) => {
      const pr = profileOverride ?? profile;
      const minQ = varId ? Math.max(5, Math.floor(minBase / 2)) : minBase;
      addStock(whId, prod.id, varId, qtyForProfile(pr, minQ), minQ);
    };

    // Magazzino Nord: almost every product (all of them)
    if (variants?.length) {
      for (const v of variants) place(nord.id, v.id);
    } else {
      place(nord.id, null);
    }

    // ~70% also in a second warehouse
    if (rand() < 0.7) {
      const second = pick(otherWh);
      if (variants?.length) {
        for (const v of variants) place(second.id, v.id, profileForIndex(i + 3));
      } else {
        place(second.id, null, profileForIndex(i + 3));
      }
    }

    // Specialize by category
    if (def.category === "Freddo") {
      if (variants?.length) {
        for (const v of variants) place(frigo.id, v.id, "ok");
      } else {
        place(frigo.id, null, "ok");
      }
    }
    if (def.category === "Automotive") {
      if (variants?.length) {
        for (const v of variants) place(auto.id, v.id, "ok");
      } else {
        place(auto.id, null, profileForIndex(i + 1));
      }
    }
    if (def.category === "Edilizia") {
      if (variants?.length) {
        for (const v of variants) place(edil.id, v.id, "ok");
      } else {
        place(edil.id, null, profileForIndex(i + 2));
      }
    }
  }

  const stockPayload = [...stockMap.values()];
  await insertInBatches(stockPayload, 80, (batch) => db.insert(stockLevels).values(batch));

  // ── Movements: ~90 days, 4–11/day, hot SKUs, transfers every 3 days ────────
  const hotIdx = [0, 1, 8, 9, 14, 20, 28, 35, 42, 50]; // hot SKUs for heatmap
  type MovRow = {
    warehouseId: string;
    productId: string;
    productVariantId: string | null;
    type: "IN" | "OUT" | "TRANSFER";
    quantity: string;
    reason: "PURCHASE" | "SALE" | "ADJUSTMENT" | "WASTE" | "TRANSFER" | "RETURN" | "OTHER";
    fromWarehouseId?: string | null;
    toWarehouseId?: string | null;
    createdBy: string;
    createdAt: Date;
  };
  const movPayload: MovRow[] = [];

  const reasonsIn = ["PURCHASE", "RETURN", "ADJUSTMENT", "OTHER"] as const;
  const reasonsOut = ["SALE", "WASTE", "ADJUSTMENT", "OTHER"] as const;

  for (let day = 90; day >= 1; day--) {
    const count = randInt(4, 11);
    for (let m = 0; m < count; m++) {
      const useHot = rand() < 0.55;
      const prod =
        productRows[
          useHot ? hotIdx[randInt(0, hotIdx.length - 1)]! % productRows.length : randInt(0, productRows.length - 1)
        ]!;
      const variants = variantByProduct.get(prod.id);
      const variantId = variants?.length ? pick(variants).id : null;
      const isIn = rand() < 0.48;
      const wh = rand() < 0.45 ? nord : pick(whRows);
      const frac = m / Math.max(count, 1);

      if (isIn) {
        movPayload.push({
          warehouseId: wh.id,
          productId: prod.id,
          productVariantId: variantId,
          type: "IN",
          quantity: String(randInt(2, 40)),
          reason: pick(reasonsIn),
          createdBy: userId,
          createdAt: daysAgo(day - frac * 0.9),
        });
      } else {
        movPayload.push({
          warehouseId: wh.id,
          productId: prod.id,
          productVariantId: variantId,
          type: "OUT",
          quantity: String(randInt(1, 25)),
          reason: pick(reasonsOut),
          createdBy: userId,
          createdAt: daysAgo(day - frac * 0.9),
        });
      }
    }

    // Transfer every 3 days (OUT from source + IN to dest, both reason TRANSFER)
    if (day % 3 === 0 && whRows.length >= 2) {
      const from = nord;
      const to = pick(otherWh);
      const prod = productRows[hotIdx[day % hotIdx.length]! % productRows.length]!;
      const variants = variantByProduct.get(prod.id);
      const variantId = variants?.[0]?.id ?? null;
      const qty = String(randInt(3, 15));
      const at = daysAgo(day - 0.5);
      movPayload.push({
        warehouseId: from.id,
        productId: prod.id,
        productVariantId: variantId,
        type: "OUT",
        quantity: qty,
        reason: "TRANSFER",
        fromWarehouseId: from.id,
        toWarehouseId: to.id,
        createdBy: userId,
        createdAt: at,
      });
      movPayload.push({
        warehouseId: to.id,
        productId: prod.id,
        productVariantId: variantId,
        type: "IN",
        quantity: qty,
        reason: "TRANSFER",
        fromWarehouseId: from.id,
        toWarehouseId: to.id,
        createdBy: userId,
        createdAt: at,
      });
    }
  }

  await insertInBatches(movPayload, 80, (batch) => db.insert(movements).values(batch));

  // ── Orders: ~48 mixed PURCHASE/SALE, all statuses, 1–5 lines ───────────────
  const ORDER_COUNT = 48;
  let orderCount = 0;

  for (let i = 0; i < ORDER_COUNT; i++) {
    const isPurchase = i % 2 === 0;
    const status = ORDER_STATUSES[i % ORDER_STATUSES.length]!;
    const [ord] = await db
      .insert(orders)
      .values({
        companyId,
        type: isPurchase ? "PURCHASE" : "SALE",
        status,
        supplierId: isPurchase ? pick(supRows).id : null,
        customerId: !isPurchase ? pick(custRows).id : null,
        createdAt: daysAgo(randInt(1, 85)),
      })
      .returning();
    if (!ord) continue;
    orderCount++;

    const lineCount = randInt(1, 5);
    const usedProd = new Set<number>();
    const items = [];
    for (let line = 0; line < lineCount; line++) {
      let idx = randInt(0, productRows.length - 1);
      let guard = 0;
      while (usedProd.has(idx) && guard < 20) {
        idx = randInt(0, productRows.length - 1);
        guard++;
      }
      usedProd.add(idx);
      const prod = productRows[idx]!;
      const def = productDefsById.get(prod.id)!;
      const variants = variantByProduct.get(prod.id);
      const priceJitter = 0.9 + rand() * 0.25;
      items.push({
        orderId: ord.id,
        productId: prod.id,
        productVariantId: variants?.[0]?.id ?? null,
        quantity: String(randInt(2, 40)),
        unitPrice: (def.basePrice * priceJitter).toFixed(2),
      });
    }
    await db.insert(orderItems).values(items);
  }

  console.log("Seed DEMO completato:");
  console.log(`  Magazzini:  ${whRows.length}`);
  console.log(`  Fornitori:  ${supRows.length}`);
  console.log(`  Clienti:    ${custRows.length}`);
  console.log(`  Prodotti:   ${productRows.length}`);
  console.log(`  Varianti:   ${[...variantByProduct.values()].reduce((a, v) => a + v.length, 0)}`);
  console.log(`  Giacenze:   ${stockPayload.length}`);
  console.log(`  Movimenti:  ${movPayload.length}`);
  console.log(`  Ordini:     ${orderCount}`);
  console.log("");
  console.log("Suggerimento: apri Mappa → Magazzino Nord per heatmap e layout demo.");

  await closeDb();
  process.exit(0);
}

main().catch(async (err) => {
  console.error(err);
  await closeDb();
  process.exit(1);
});
