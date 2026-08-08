import type { JsonObject } from "swagger-ui-express";

const swaggerPaths: JsonObject = {
    "/auth/config": {
      get: {
        summary: "Config auth pubblica (registrazione abilitata?)",
        tags: ["Auth"],
        responses: {
          200: {
            description: "OK",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { publicRegistration: { type: "boolean" } },
                },
              },
            },
          },
        },
      },
    },
    "/auth/login": {
      post: {
        summary: "Login",
        tags: ["Auth"],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["email", "password"], properties: { email: { type: "string" }, password: { type: "string" } } } } } },
        responses: { 200: { description: "OK", content: { "application/json": { schema: { $ref: "#/components/schemas/AuthResponse" } } } },
      },
    },
    "/auth/register/public": {
      post: {
        summary: "Registrazione pubblica VIEWER (disabilitata in production se ALLOW_PUBLIC_REGISTER≠true)",
        tags: ["Auth"],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["email", "password"], properties: { email: { type: "string" }, password: { type: "string" } } } } } },
        responses: { 201: { description: "Creato" }, 403: { description: "Registrazione pubblica disabilitata" } },
      },
    },
    "/auth/register": {
      post: {
        summary: "Registrazione utente (solo ADMIN)",
        tags: ["Auth"],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["email", "password"], properties: { email: { type: "string" }, password: { type: "string" }, role: { type: "string", enum: ["ADMIN", "OPERATOR", "WAREHOUSE", "VIEWER"] } } } } } },
        responses: { 201: { description: "Creato" }, 401: { description: "Non autorizzato" } },
      },
    },
    "/products": {
      get: { summary: "Lista prodotti", tags: ["Products"], security: [{ bearerAuth: [] }], responses: { 200: { description: "OK" } } },
      post: { summary: "Crea prodotto", tags: ["Products"], security: [{ bearerAuth: [] }], requestBody: { content: { "application/json": { schema: { type: "object", properties: { sku: { type: "string" }, name: { type: "string" }, description: { type: "string" }, category: { type: "string" }, unitOfMeasure: { type: "string" }, hasVariants: { type: "boolean" } } } } } }, responses: { 201: { description: "Creato" } } },
    },
    "/products/{id}": {
      get: { summary: "Dettaglio prodotto", tags: ["Products"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
      put: { summary: "Aggiorna prodotto", tags: ["Products"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
      delete: { summary: "Elimina prodotto", tags: ["Products"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 204: { description: "Eliminato" } } },
    },
    "/warehouses": {
      get: { summary: "Lista magazzini", tags: ["Warehouses"], security: [{ bearerAuth: [] }], responses: { 200: { description: "OK" } } },
      post: { summary: "Crea magazzino", tags: ["Warehouses"], security: [{ bearerAuth: [] }], requestBody: { content: { "application/json": { schema: { type: "object", required: ["name", "code"], properties: { name: { type: "string" }, code: { type: "string" }, address: { type: "string" } } } } } }, responses: { 201: { description: "Creato" } } },
    },
    "/warehouses/{id}": {
      get: { summary: "Dettaglio magazzino", tags: ["Warehouses"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
      put: { summary: "Aggiorna magazzino", tags: ["Warehouses"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
      delete: { summary: "Elimina magazzino", tags: ["Warehouses"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 204: { description: "Eliminato" } } },
    },
    "/stock": {
      get: { summary: "Giacenze (query: warehouseId, productId, productVariantId)", tags: ["Stock"], security: [{ bearerAuth: [] }], parameters: [{ name: "warehouseId", in: "query", schema: { type: "string", format: "uuid" } }, { name: "productId", in: "query", schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
    },
    "/stock/low": {
      get: { summary: "Prodotti sotto scorta minima", tags: ["Stock"], security: [{ bearerAuth: [] }], parameters: [{ name: "warehouseId", in: "query", schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
    },
    "/movements": {
      get: { summary: "Movimenti recenti", tags: ["Movements"], security: [{ bearerAuth: [] }], parameters: [{ name: "limit", in: "query", schema: { type: "integer" } }, { name: "warehouseId", in: "query", schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
      post: { summary: "Crea movimento (IN/OUT/TRANSFER)", tags: ["Movements"], security: [{ bearerAuth: [] }], requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["warehouseId", "productId", "type", "quantity", "reason"], properties: { warehouseId: { type: "string", format: "uuid" }, productId: { type: "string", format: "uuid" }, productVariantId: { type: "string", format: "uuid" }, type: { type: "string", enum: ["IN", "OUT", "TRANSFER"] }, quantity: { type: "number" }, reason: { type: "string", enum: ["PURCHASE", "SALE", "ADJUSTMENT", "WASTE", "TRANSFER", "RETURN", "OTHER"] }, relatedOrderId: { type: "string", format: "uuid" }, fromWarehouseId: { type: "string", format: "uuid" }, toWarehouseId: { type: "string", format: "uuid" } } } } } }, responses: { 201: { description: "Creato" } } },
    },
    "/orders": {
      get: { summary: "Lista ordini", tags: ["Orders"], security: [{ bearerAuth: [] }], parameters: [{ name: "type", in: "query", schema: { type: "string", enum: ["PURCHASE", "SALE"] } }, { name: "status", in: "query", schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
      post: { summary: "Crea ordine", tags: ["Orders"], security: [{ bearerAuth: [] }], requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["type", "items"], properties: { type: { type: "string", enum: ["PURCHASE", "SALE"] }, supplierId: { type: "string", format: "uuid" }, customerId: { type: "string", format: "uuid" }, items: { type: "array", items: { type: "object", required: ["productId", "quantity"], properties: { productId: { type: "string", format: "uuid" }, productVariantId: { type: "string", format: "uuid" }, quantity: { type: "number" }, unitPrice: { type: "number" } } } } } } } } }, responses: { 201: { description: "Creato" } } },
    },
    "/orders/{id}": {
      get: { summary: "Dettaglio ordine", tags: ["Orders"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
      put: {
        summary: "Aggiorna ordine DRAFT (status solo CONFIRMED|CANCELLED; FULFILLED solo via /fulfill)",
        tags: ["Orders"],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  status: { type: "string", enum: ["CONFIRMED", "CANCELLED"] },
                  supplierId: { type: "string", format: "uuid" },
                  customerId: { type: "string", format: "uuid" },
                  items: { type: "array", items: { type: "object" } },
                },
              },
            },
          },
        },
        responses: { 200: { description: "OK" }, 400: { description: "Validazione / stato non consentito" } },
      },
    },
    "/orders/{id}/fulfill": {
      post: {
        summary: "Evasione ordine (lock FOR UPDATE, movimenti stock, status → FULFILLED)",
        tags: ["Orders"],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["warehouseId"],
                properties: { warehouseId: { type: "string", format: "uuid" } },
              },
            },
          },
        },
        responses: {
          200: { description: "OK" },
          400: { description: "Già evaso, annullato, stock insufficiente" },
        },
      },
    },
    "/suppliers": {
      get: { summary: "Lista fornitori", tags: ["Suppliers"], security: [{ bearerAuth: [] }], responses: { 200: { description: "OK" } } },
      post: { summary: "Crea fornitore", tags: ["Suppliers"], security: [{ bearerAuth: [] }], requestBody: { content: { "application/json": { schema: { type: "object", required: ["name"], properties: { name: { type: "string" }, vatNumber: { type: "string" }, email: { type: "string" }, phone: { type: "string" }, address: { type: "string" } } } } } }, responses: { 201: { description: "Creato" } } },
    },
    "/suppliers/{id}": {
      get: { summary: "Dettaglio fornitore", tags: ["Suppliers"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
      put: { summary: "Aggiorna fornitore", tags: ["Suppliers"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
      delete: { summary: "Elimina fornitore", tags: ["Suppliers"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 204: { description: "Eliminato" } } },
    },
    "/customers": {
      get: { summary: "Lista clienti", tags: ["Customers"], security: [{ bearerAuth: [] }], responses: { 200: { description: "OK" } } },
      post: { summary: "Crea cliente", tags: ["Customers"], security: [{ bearerAuth: [] }], requestBody: { content: { "application/json": { schema: { type: "object", required: ["name"], properties: { name: { type: "string" }, vatNumber: { type: "string" }, email: { type: "string" }, phone: { type: "string" }, address: { type: "string" } } } } } }, responses: { 201: { description: "Creato" } } },
    },
    "/customers/{id}": {
      get: { summary: "Dettaglio cliente", tags: ["Customers"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
      put: { summary: "Aggiorna cliente", tags: ["Customers"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "OK" } } },
      delete: { summary: "Elimina cliente", tags: ["Customers"], security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 204: { description: "Eliminato" } } },
    },
  },
};

const swaggerSpecObject: JsonObject = {
  openapi: "3.0.0",
  info: { title: "Gestionale Magazzino API", version: "1.0.0", description: "API REST per gestionale magazzino multi-settore" },
  servers: [{ url: "/api", description: "API base" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: {
      AuthResponse: {
        type: "object",
        properties: {
          token: { type: "string" },
          user: { type: "object", properties: { id: { type: "string" }, email: { type: "string" }, role: { type: "string" } } },
        },
      },
      Product: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          sku: { type: "string" },
          name: { type: "string" },
          description: { type: "string" },
          category: { type: "string" },
          unitOfMeasure: { type: "string" },
          hasVariants: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      Warehouse: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          code: { type: "string" },
          address: { type: "string" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      StockLevel: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          warehouseId: { type: "string" },
          productId: { type: "string" },
          quantity: { type: "string" },
          minQuantity: { type: "string" },
          isLowStock: { type: "boolean" },
        },
      },
      Movement: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          warehouseId: { type: "string" },
          productId: { type: "string" },
          type: { type: "string", enum: ["IN", "OUT", "TRANSFER"] },
          quantity: { type: "string" },
          reason: { type: "string" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      Order: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          type: { type: "string", enum: ["PURCHASE", "SALE"] },
          status: { type: "string", enum: ["DRAFT", "CONFIRMED", "PARTIALLY_FULFILLED", "FULFILLED", "CANCELLED"] },
          items: { type: "array", items: { $ref: "#/components/schemas/OrderItem" } },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      OrderItem: {
        type: "object",
        properties: {
          id: { type: "string" },
          productId: { type: "string" },
          quantity: { type: "string" },
          unitPrice: { type: "string" },
        },
      },
    },
  },
  paths: swaggerPaths,
};

export const swaggerSpec: JsonObject = swaggerSpecObject;
