import { beforeEach, expect, jest, test } from "@jest/globals";

const records = {};
const models = [
  "activityLog", "productAuditLog", "orderItem", "order", "paymentInfo",
  "cartToProducts", "cart", "review", "product", "usersToCompany",
  "company", "login", "user",
];
const prisma = Object.fromEntries(models.map((model) => [
  model,
  {
    deleteMany: jest.fn(async () => { records[model] = []; }),
    create: jest.fn(async ({ data }) => {
      const defaults = model === "product" ? { isActive: true, pictureUrl: null } : {};
      const record = { id: records[model].length + 1, ...defaults, ...data };
      if (model === "user" && data.login) record.login = data.login.create;
      records[model].push(record);
      return record;
    }),
  },
]));
prisma.product.update = jest.fn(async ({ where, data }) => {
  const index = records.product.findIndex((entry) => entry.id === where.id);
  if (index < 0) throw new Error(`Product not found: ${where.id}`);
  records.product[index] = { ...records.product[index], ...data };
  return records.product[index];
});
prisma.productAuditLog.createMany = jest.fn(async ({ data }) => {
  for (const event of data) {
    records.productAuditLog.push({
      id: records.productAuditLog.length + 1,
      ...event,
    });
  }
});
prisma.user.findUnique = jest.fn(async ({ where }) =>
  records.user.find((user) => user.id === where.id),
);
prisma.company.findUniqueOrThrow = jest.fn(async ({ where }) => {
  const company = records.company.find((entry) => entry.name === where.name);
  if (!company) throw new Error(`Company not found: ${where.name}`);
  return company;
});
prisma.user.findFirstOrThrow = jest.fn(async ({ where }) => {
  const user = records.user.find((entry) => entry.login?.email === where.login.email);
  if (!user) throw new Error(`User not found: ${where.login.email}`);
  return user;
});
prisma.product.findFirstOrThrow = jest.fn(async ({ where }) => {
  const product = records.product.find((entry) => entry.name === where.name);
  if (!product) throw new Error(`Product not found: ${where.name}`);
  return product;
});

jest.unstable_mockModule("../utils/prisma.ts", () => ({ prisma }));
jest.unstable_mockModule("bcrypt", () => ({ default: { hash: async () => "hashed" } }));
const { seedDatabase } = await import("../utils/createData.js");

beforeEach(() => {
  for (const model of models) records[model] = [];
  jest.clearAllMocks();
});

test("seeds sellers with products, buyers with purchases, and an admin", async () => {
  await seedDatabase();

  const sellers = records.user.filter((user) => user.role === "seller");
  const buyers = records.user.filter((user) => user.role === "buyer");
  expect(sellers.length).toBeGreaterThanOrEqual(10);
  expect(buyers.length).toBeGreaterThanOrEqual(4);
  expect(records.user.some((user) => user.role === "admin" && user.approved)).toBe(true);

  for (const seller of sellers) {
    const companyIds = records.company
      .filter((company) => company.users.create.userId === seller.id)
      .map((company) => company.id);
    expect(records.product.some((product) => companyIds.includes(product.companyId))).toBe(true);
  }
  for (const buyer of buyers) {
    expect(records.order.some((order) => order.userId === buyer.id && order.items.create.length > 0)).toBe(true);
  }
});

test("seeds recent approved-listing audit changes", async () => {
  await seedDatabase();

  expect(records.productAuditLog).toEqual(expect.arrayContaining([
    expect.objectContaining({
      productName: "Pro Mechanical Keyboard",
      action: "APPROVED",
      actorRole: "admin",
    }),
    expect.objectContaining({
      productName: "Pro Mechanical Keyboard",
      action: "UPDATED",
      actorRole: "seller",
    }),
    expect.objectContaining({
      productName: "Ultra Wireless Mouse",
      action: "DISABLED",
      actorRole: "admin",
    }),
  ]));
  const mouse = records.product.find((product) => product.name === "Ultra Wireless Mouse");
  const disabled = records.productAuditLog.find((event) =>
    event.productId === mouse.id && event.action === "DISABLED",
  );
  expect(disabled.previousData.isActive).toBe(true);
  expect(disabled.currentData.isActive).toBe(false);
  expect(mouse.isActive).toBe(false);
});

test("seeds the products referenced by the extra reviews and delivered orders", async () => {
  await seedDatabase();

  for (const name of [
    "USB-C Charging Hub", "Glass Storage Jars", "Insulated Water Bottle",
    "Colored Pencil Set", "Watercolor Paint Set",
  ]) {
    const product = records.product.find((entry) => entry.name === name);
    expect(product).toBeDefined();
    expect(records.review.filter((review) => review.productId === product.id)).toHaveLength(2);
    expect(records.order.filter((order) =>
      order.status === "DELIVERED" &&
      order.items.create.some((item) => item.productId === product.id),
    )).toHaveLength(2);
  }
});

test("keeps pending listings out of all seeded orders", async () => {
  await seedDatabase();

  expect(records.product.some((product) => !product.approved)).toBe(true);
  expect(records.order.some((order) => order.status === "CANCELLED")).toBe(true);
  for (const order of records.order) {
    for (const item of order.items.create) {
      expect(records.product.find((product) => product.id === item.productId))
        .toEqual(expect.objectContaining({ approved: true }));
    }
  }
});

test("seeds pending, approved, and denied refunds for a buyer and seller, including after reseeding", async () => {
  await seedDatabase();
  await seedDatabase();

  const buyer = records.user.find((user) => user.login?.email === "bob.buyer@gmail.com");
  const seller = records.user.find((user) => user.login?.email === "sarah@techstore.com");
  const company = records.company.find((entry) => entry.users.create.userId === seller.id);
  const productIds = records.product.filter((product) => product.companyId === company.id).map((product) => product.id);
  const orders = records.order.filter((order) =>
    order.userId === buyer.id && order.items.create.some((item) => productIds.includes(item.productId)),
  );
  expect(orders.some((order) => ["PAID", "SHIPPED", "DELIVERED"].includes(order.status) && !order.refundReason)).toBe(true);

  for (const [status, action] of [
    ["REFUND_REQUESTED", null],
    ["CANCELLED", "REFUND_APPROVED"],
    ["DELIVERED", "REFUND_DENIED"],
  ]) {
    const order = orders.find((entry) =>
      entry.status === status && entry.refundReason &&
      records.activityLog.some((event) => event.entityId === entry.id && event.action === (action ?? "REFUND_REQUESTED")),
    );
    expect(order).toBeDefined();
    expect(records.activityLog).toContainEqual(expect.objectContaining({
      entityType: "ORDER", entityId: order.id, action: "REFUND_REQUESTED",
      actorId: buyer.id, details: expect.objectContaining({ status: "REFUND_REQUESTED" }),
    }));
    if (action) {
      expect(records.activityLog).toContainEqual(expect.objectContaining({
        entityId: order.id, action, actorId: seller.id,
        details: { previousStatus: "REFUND_REQUESTED", status },
      }));
    }
  }
  expect(records.activityLog).toHaveLength(5);
});
