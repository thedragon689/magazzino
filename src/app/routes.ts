import { Router } from "express";
import { authMiddleware, requireRoles, type AuthRequest } from "./middlewares/authMiddleware";
import { authRateLimiter } from "./middlewares/authRateLimit";
import { validate } from "./middlewares/validate";
import { registerSchema, loginSchema, registerPublicSchema } from "./validators/authValidators";
import {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
  createVariantSchema,
  updateVariantSchema,
  deleteVariantSchema,
} from "./validators/productValidators";
import { createWarehouseSchema, updateWarehouseSchema, warehouseIdSchema } from "./validators/warehouseValidators";
import { stockQuerySchema } from "./validators/stockValidators";
import { createMovementSchema } from "./validators/movementValidators";
import { createOrderSchema, updateOrderSchema, orderIdSchema, fulfillOrderSchema } from "./validators/orderValidators";
import { createSupplierSchema, updateSupplierSchema, supplierIdSchema } from "./validators/supplierValidators";
import { createCustomerSchema, updateCustomerSchema, customerIdSchema } from "./validators/customerValidators";
import { createAuthController } from "./controllers/authController";
import { createProductController } from "./controllers/productController";
import { createWarehouseController } from "./controllers/warehouseController";
import { createStockController } from "./controllers/stockController";
import { createMovementController } from "./controllers/movementController";
import { createOrderController } from "./controllers/orderController";
import { createSupplierController } from "./controllers/supplierController";
import { createCustomerController } from "./controllers/customerController";
import { createCompanyRepository } from "./repositories/companyRepository";
import { createUserRepository } from "./repositories/userRepository";
import { createProductRepository } from "./repositories/productRepository";
import { createWarehouseRepository } from "./repositories/warehouseRepository";
import { createStockRepository } from "./repositories/stockRepository";
import { createMovementRepository } from "./repositories/movementRepository";
import { createOrderRepository } from "./repositories/orderRepository";
import { createSupplierRepository } from "./repositories/supplierRepository";
import { createCustomerRepository } from "./repositories/customerRepository";
import { createAuthService } from "./services/authService";
import { createProductService } from "./services/productService";
import { createWarehouseService } from "./services/warehouseService";
import { createStockService } from "./services/stockService";
import { createMovementService } from "./services/movementService";
import { createOrderService } from "./services/orderService";
import { createSupplierService } from "./services/supplierService";
import { createCustomerService } from "./services/customerService";
import { db } from "../config/db";

const router = Router();

const userRepo = createUserRepository(db);
const companyRepo = createCompanyRepository(db);
const productRepo = createProductRepository(db);
const warehouseRepo = createWarehouseRepository(db);
const stockRepo = createStockRepository(db);
const movementRepo = createMovementRepository(db);
const orderRepo = createOrderRepository(db);
const supplierRepo = createSupplierRepository(db);
const customerRepo = createCustomerRepository(db);

const authService = createAuthService(userRepo, companyRepo);
const productService = createProductService(productRepo);
const warehouseService = createWarehouseService(warehouseRepo);
const stockService = createStockService(stockRepo);
const movementService = createMovementService(movementRepo, stockRepo, warehouseRepo, productRepo);
const orderService = createOrderService(
  orderRepo,
  stockRepo,
  movementRepo,
  warehouseRepo,
  productRepo,
  supplierRepo,
  customerRepo
);
const supplierService = createSupplierService(supplierRepo);
const customerService = createCustomerService(customerRepo);

const authController = createAuthController(authService);
const productController = createProductController(productService);
const warehouseController = createWarehouseController(warehouseService);
const stockController = createStockController(stockService);
const movementController = createMovementController(movementService);
const orderController = createOrderController(orderService);
const supplierController = createSupplierController(supplierService);
const customerController = createCustomerController(customerService);

function asyncHandler(
  fn: (req: AuthRequest, res: import("express").Response) => Promise<void>
) {
  return (req: AuthRequest, res: import("express").Response, next: import("express").NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next);
  };
}

// Auth (login e registrazione pubblica senza auth) — rate-limited
router.get("/auth/config", asyncHandler(authController.publicConfig.bind(authController)));
router.post(
  "/auth/login",
  authRateLimiter,
  validate(loginSchema),
  asyncHandler(authController.login.bind(authController))
);
router.post(
  "/auth/register/public",
  authRateLimiter,
  validate(registerPublicSchema),
  asyncHandler(authController.registerPublic.bind(authController))
);
router.post(
  "/auth/register",
  authMiddleware,
  requireRoles("ADMIN"),
  validate(registerSchema),
  asyncHandler(authController.register.bind(authController))
);

// Protected from here
router.use(authMiddleware);

// Products
router.get("/products", asyncHandler(productController.list.bind(productController)));
router.get("/products/:id", validate(productIdSchema), asyncHandler(productController.getById.bind(productController)));
router.post("/products", requireRoles("ADMIN", "OPERATOR", "WAREHOUSE"), validate(createProductSchema), asyncHandler(productController.create.bind(productController)));
router.put("/products/:id", requireRoles("ADMIN", "OPERATOR", "WAREHOUSE"), validate(updateProductSchema), asyncHandler(productController.update.bind(productController)));
router.delete("/products/:id", requireRoles("ADMIN"), validate(productIdSchema), asyncHandler(productController.delete.bind(productController)));
router.post("/products/:productId/variants", requireRoles("ADMIN", "OPERATOR", "WAREHOUSE"), validate(createVariantSchema), asyncHandler(productController.createVariant.bind(productController)));
router.put("/products/:productId/variants/:variantId", requireRoles("ADMIN", "OPERATOR", "WAREHOUSE"), validate(updateVariantSchema), asyncHandler(productController.updateVariant.bind(productController)));
router.delete("/products/:productId/variants/:variantId", requireRoles("ADMIN"), validate(deleteVariantSchema), asyncHandler(productController.deleteVariant.bind(productController)));

// Warehouses
router.get("/warehouses", asyncHandler(warehouseController.list.bind(warehouseController)));
router.get("/warehouses/:id", validate(warehouseIdSchema), asyncHandler(warehouseController.getById.bind(warehouseController)));
router.post("/warehouses", requireRoles("ADMIN", "OPERATOR"), validate(createWarehouseSchema), asyncHandler(warehouseController.create.bind(warehouseController)));
router.put("/warehouses/:id", requireRoles("ADMIN", "OPERATOR"), validate(updateWarehouseSchema), asyncHandler(warehouseController.update.bind(warehouseController)));
router.delete("/warehouses/:id", requireRoles("ADMIN"), validate(warehouseIdSchema), asyncHandler(warehouseController.delete.bind(warehouseController)));

// Stock (more specific first)
router.get("/stock/low", asyncHandler(stockController.getLowStock.bind(stockController)));
router.get("/stock", validate(stockQuerySchema), asyncHandler(stockController.getLevels.bind(stockController)));
router.get("/warehouses/:warehouseId/stock", asyncHandler(stockController.getByWarehouse.bind(stockController)));

// Movements
router.post("/movements", requireRoles("ADMIN", "OPERATOR", "WAREHOUSE"), validate(createMovementSchema), asyncHandler(movementController.create.bind(movementController)));
router.get("/movements", asyncHandler(movementController.getRecent.bind(movementController)));

// Orders
router.get("/orders", asyncHandler(orderController.list.bind(orderController)));
router.get("/orders/:id", validate(orderIdSchema), asyncHandler(orderController.getById.bind(orderController)));
router.post("/orders", requireRoles("ADMIN", "OPERATOR", "WAREHOUSE"), validate(createOrderSchema), asyncHandler(orderController.create.bind(orderController)));
router.put("/orders/:id", requireRoles("ADMIN", "OPERATOR", "WAREHOUSE"), validate(updateOrderSchema), asyncHandler(orderController.update.bind(orderController)));
router.post("/orders/:id/fulfill", requireRoles("ADMIN", "OPERATOR", "WAREHOUSE"), validate(fulfillOrderSchema), asyncHandler(orderController.fulfill.bind(orderController)));

// Suppliers
router.get("/suppliers", asyncHandler(supplierController.list.bind(supplierController)));
router.get("/suppliers/:id", validate(supplierIdSchema), asyncHandler(supplierController.getById.bind(supplierController)));
router.post("/suppliers", requireRoles("ADMIN", "OPERATOR"), validate(createSupplierSchema), asyncHandler(supplierController.create.bind(supplierController)));
router.put("/suppliers/:id", requireRoles("ADMIN", "OPERATOR"), validate(updateSupplierSchema), asyncHandler(supplierController.update.bind(supplierController)));
router.delete("/suppliers/:id", requireRoles("ADMIN"), validate(supplierIdSchema), asyncHandler(supplierController.delete.bind(supplierController)));

// Customers
router.get("/customers", asyncHandler(customerController.list.bind(customerController)));
router.get("/customers/:id", validate(customerIdSchema), asyncHandler(customerController.getById.bind(customerController)));
router.post("/customers", requireRoles("ADMIN", "OPERATOR"), validate(createCustomerSchema), asyncHandler(customerController.create.bind(customerController)));
router.put("/customers/:id", requireRoles("ADMIN", "OPERATOR"), validate(updateCustomerSchema), asyncHandler(customerController.update.bind(customerController)));
router.delete("/customers/:id", requireRoles("ADMIN"), validate(customerIdSchema), asyncHandler(customerController.delete.bind(customerController)));

export default router;
