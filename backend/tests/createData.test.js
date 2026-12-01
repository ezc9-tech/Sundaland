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
      const record = { id: records[model].length + 1, ...data };
      if (model === "user" && data.login) record.login = data.login.create;
      records[model].push(record);
      return record;
    }),
  },
]));
prisma.user.findUnique = jest.fn(async ({ where }) =>
  records.user.find((user) => user.id === where.id),
);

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
