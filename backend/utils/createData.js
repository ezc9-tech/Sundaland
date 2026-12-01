import { prisma } from "./prisma.ts";
import bcrypt from "bcrypt";
import { pathToFileURL } from "node:url";
import { recordActivity } from "./activityLog.js";

async function clearDatabase() {
  console.log("Clearing existing data...");
  await prisma.activityLog.deleteMany();
  await prisma.productAuditLog.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.paymentInfo.deleteMany();
  await prisma.cartToProducts.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.review.deleteMany();
  await prisma.product.deleteMany();
  await prisma.usersToCompany.deleteMany();
  await prisma.company.deleteMany();
  await prisma.login.deleteMany();
  await prisma.user.deleteMany();
}

export async function seedDatabase() {
  await clearDatabase();
  console.log("Seeding database...");

  const defaultPassword = await bcrypt.hash("1234", 10);

  const adminUser = await prisma.user.create({
    data: {
      firstName: "Admin",
      lastName: "System",
      phoneNumber: "555-0000",
      role: "admin",
      address: "100 Admin Center, Cloud City, CA",
      dateOfBirth: new Date("1980-01-01"),
      approved: true,
      login: {
        create: { email: "admin@marketplace.com", password: defaultPassword },
      },
    },
  });

  const approvedSeller = await prisma.user.create({
    data: {
      firstName: "Sarah",
      lastName: "Storeowner",
      phoneNumber: "555-0001",
      role: "seller",
      address: "200 Merchant Ave, Commerce, TX",
      dateOfBirth: new Date("1985-06-15"),
      approved: true,
      login: {
        create: {
          email: "sarah@techstore.com",
          password: defaultPassword,
          userToken: "token_sarah_123",
        },
      },
    },
  });

  const unapprovedSeller = await prisma.user.create({
    data: {
      firstName: "Dave",
      lastName: "Pending",
      phoneNumber: "555-0002",
      role: "seller",
      address: "404 Startup Blvd, Austin, TX",
      dateOfBirth: new Date("1992-09-10"),
      approved: false,
      login: {
        create: {
          email: "dave.pending@newstore.com",
          password: defaultPassword,
        },
      },
    },
  });

  const unapprovedSeller1 = await prisma.user.create({
    data: {
      firstName: "Sarah",
      lastName: "Jenkins",
      phoneNumber: "555-0192",
      role: "seller",
      address: "123 Tech Lane, Seattle, WA",
      dateOfBirth: new Date("1988-04-12"),
      approved: false,
      login: {
        create: {
          email: "sarah.jenkins@freshmarket.com",
          password: defaultPassword,
        },
      },
    },
  });

  const unapprovedSeller2 = await prisma.user.create({
    data: {
      firstName: "Marcus",
      lastName: "Vance",
      phoneNumber: "555-0234",
      role: "seller",
      address: "789 Innovation Dr, Denver, CO",
      dateOfBirth: new Date("1995-11-20"),
      approved: false,
      login: {
        create: {
          email: "m.vance@retailhub.net",
          password: defaultPassword,
        },
      },
    },
  });

  const unapprovedSeller3 = await prisma.user.create({
    data: {
      firstName: "Chloe",
      lastName: "Price",
      phoneNumber: "555-0456",
      role: "seller",
      address: "321 Commerce St, New York, NY",
      dateOfBirth: new Date("1990-02-15"),
      approved: false,
      login: {
        create: {
          email: "chloe.price@urbanwares.com",
          password: defaultPassword,
        },
      },
    },
  });

  const approvedBuyer = await prisma.user.create({
    data: {
      firstName: "Bob",
      lastName: "Consumer",
      phoneNumber: "555-0003",
      role: "buyer",
      address: "300 Consumer Blvd, Retail, NY",
      dateOfBirth: new Date("1995-11-20"),
      approved: true,
      login: {
        create: { email: "bob.buyer@gmail.com", password: defaultPassword },
      },
    },
  });

  const unapprovedBuyer = await prisma.user.create({
    data: {
      firstName: "Alice",
      lastName: "Newbie",
      phoneNumber: "555-0004",
      role: "buyer",
      address: "500 Fresh Ave, Portland, OR",
      dateOfBirth: new Date("1999-07-30"),
      approved: false,
      login: {
        create: {
          email: "alice.new@yahoo.com",
          password: defaultPassword,
          userToken: "token_alice_456",
        },
      },
    },
  });

  

  const techCompany = await prisma.company.create({
    data: {
      name: "Tech Gadgets Inc.",
      address: "400 Silicon Valley, CA",
      phoneNumber: "800-555-TECH",
      users: { create: { userId: approvedSeller.id } }, 
    },
  });

  const davesDiscount = await prisma.company.create({
    data: {
      name: "Dave’s Discount Electronics",
      address: "404 Startup Blvd, Austin, TX",
      phoneNumber: "800-555-DAVE",
      users: { create: { userId: unapprovedSeller.id } }, 
    },
  });

  const additionalSellers = [
    { seller: unapprovedSeller1, company: "Fresh Market", product: "Reusable Shopping Bag" },
    { seller: unapprovedSeller2, company: "Retail Hub", product: "Desk Organizer" },
    { seller: unapprovedSeller3, company: "Urban Wares", product: "Travel Mug" },
    { firstName: "Emma", lastName: "Reed", email: "emma@homestead.com", company: "Homestead Goods", product: "Ceramic Planter" },
    { firstName: "James", lastName: "Lee", email: "james@outdoors.com", company: "Trail Outfitters", product: "Camping Lantern" },
    { firstName: "Olivia", lastName: "King", email: "olivia@studio.com", company: "Creative Studio", product: "Sketchbook" },
    { firstName: "Noah", lastName: "Patel", email: "noah@kitchen.com", company: "Kitchen Essentials", product: "Cooking Utensil Set" },
    { firstName: "Mia", lastName: "Chen", email: "mia@wellness.com", company: "Wellness Supply", product: "Yoga Mat" },
  ];

  for (const entry of additionalSellers) {
    const seller = entry.seller ?? await prisma.user.create({
      data: {
        firstName: entry.firstName,
        lastName: entry.lastName,
        phoneNumber: "555-0101",
        role: "seller",
        address: "100 Market Street, Austin, TX",
        dateOfBirth: new Date("1990-01-01"),
        approved: true,
        login: { create: { email: entry.email, password: defaultPassword } },
      },
    });
    const company = await prisma.company.create({
      data: {
        name: entry.company,
        address: seller.address,
        phoneNumber: seller.phoneNumber,
        users: { create: { userId: seller.id } },
      },
    });
    await prisma.product.create({
      data: {
        name: entry.product,
        price: 25,
        description: `A sample listing from ${entry.company}.`,
        inventory: 20,
        approved: seller.approved,
        companyId: company.id,
      },
    });
  }

  
  const mechanicalKeyboard = await prisma.product.create({
    data: {
      name: "Pro Mechanical Keyboard",
      price: 129.99,
      description: "Tactile switches with customizable RGB lighting.",
      inventory: 50,
      approved: true,
      tag: "Computers & Accessories",
      companyId: techCompany.id,
      pictureUrl:
        "https://media.wired.com/photos/6928c534e7dd69f52e08eeb0/master/w_1600%2Cc_limit/Tecware%2520Spectre75-2%2520source%2520henri%2520robbins.png",
    },
  });

  const wirelessMouse = await prisma.product.create({
    data: {
      name: "Ultra Wireless Mouse",
      price: 79.5,
      description: "Zero latency wireless gaming mouse.",
      inventory: 120,
      approved: true,
      tag: "Computers & Accessories",
      companyId: techCompany.id,
      pictureUrl:
        "https://upload.wikimedia.org/wikipedia/commons/2/22/3-Tasten-Maus_Microsoft.jpg?utm_source=en.wikipedia.org&utm_campaign=index&utm_content=original",
    },
  });

  const vrHeadset = await prisma.product.create({
    data: {
      name: "Prototype VR Headset",
      price: 399.99,
      description: "Next gen VR headset prototype. Awaiting compliance check.",
      inventory: 5,
      approved: false,
      tag: "Electronics",
      companyId: techCompany.id,
    },
  });

  const budgetLaptop = await prisma.product.create({
    data: {
      name: "Refurbished Budget Laptop",
      price: 150.0,
      description: "Works great, minor scratches.",
      inventory: 10,
      approved: false,
      tag: "Electronics",
      companyId: davesDiscount.id,
    },
  });

  const smartRing = await prisma.product.create({
    data: {
      name: "Beta Smart Ring",
      price: 129.99,
      description:
        "Fitness tracking smart ring. Pending final quality control.",
      inventory: 20,
      approved: false,
      tag: "Electronics",
      companyId: techCompany.id, 
    },
  });

  const usedMonitor = await prisma.product.create({
    data: {
      name: "24-inch Monitor (Used)",
      price: 45.0,
      description: "No dead pixels, comes with power cable only. Unboxed.",
      inventory: 8,
      approved: false,
      tag: "Computers & Accessories",
      companyId: davesDiscount.id,
    },
  });

  await prisma.product.update({
    where: { id: wirelessMouse.id },
    data: { isActive: false },
  });

  await prisma.productAuditLog.createMany({
    data: [
      {
        productId: mechanicalKeyboard.id,
        productName: mechanicalKeyboard.name,
        action: "CREATED",
        actorId: approvedSeller.id,
        actorName: "Sarah Storeowner",
        actorEmail: "sarah@techstore.com",
        actorRole: "seller",
        currentData: {
          name: mechanicalKeyboard.name,
          description: mechanicalKeyboard.description,
          price: mechanicalKeyboard.price.toString(),
          inventory: mechanicalKeyboard.inventory,
          pictureUrl: mechanicalKeyboard.pictureUrl,
          approved: false,
          isActive: true,
          company: "Tech Gadgets Inc.",
        },
        createdAt: new Date("2026-11-18T09:30:00"),
      },
      {
        productId: mechanicalKeyboard.id,
        productName: mechanicalKeyboard.name,
        action: "APPROVED",
        actorId: adminUser.id,
        actorName: "Admin System",
        actorEmail: "admin@marketplace.com",
        actorRole: "admin",
        previousData: {
          name: mechanicalKeyboard.name,
          description: mechanicalKeyboard.description,
          price: mechanicalKeyboard.price.toString(),
          inventory: mechanicalKeyboard.inventory,
          pictureUrl: mechanicalKeyboard.pictureUrl,
          approved: false,
          isActive: true,
          company: "Tech Gadgets Inc.",
        },
        currentData: {
          name: mechanicalKeyboard.name,
          description: mechanicalKeyboard.description,
          price: mechanicalKeyboard.price.toString(),
          inventory: mechanicalKeyboard.inventory,
          pictureUrl: mechanicalKeyboard.pictureUrl,
          approved: true,
          isActive: true,
          company: "Tech Gadgets Inc.",
        },
        createdAt: new Date("2026-11-19T14:15:00"),
      },
      {
        productId: mechanicalKeyboard.id,
        productName: mechanicalKeyboard.name,
        action: "UPDATED",
        actorId: approvedSeller.id,
        actorName: "Sarah Storeowner",
        actorEmail: "sarah@techstore.com",
        actorRole: "seller",
        previousData: {
          name: mechanicalKeyboard.name,
          description: "Tactile switches with RGB lighting.",
          price: mechanicalKeyboard.price.toString(),
          inventory: 35,
          pictureUrl: mechanicalKeyboard.pictureUrl,
          approved: true,
          isActive: true,
          company: "Tech Gadgets Inc.",
        },
        currentData: {
          name: mechanicalKeyboard.name,
          description: mechanicalKeyboard.description,
          price: mechanicalKeyboard.price.toString(),
          inventory: mechanicalKeyboard.inventory,
          pictureUrl: mechanicalKeyboard.pictureUrl,
          approved: true,
          isActive: true,
          company: "Tech Gadgets Inc.",
        },
        createdAt: new Date("2026-11-28T11:45:00"),
      },
      {
        productId: wirelessMouse.id,
        productName: wirelessMouse.name,
        action: "CREATED",
        actorId: approvedSeller.id,
        actorName: "Sarah Storeowner",
        actorEmail: "sarah@techstore.com",
        actorRole: "seller",
        currentData: {
          name: wirelessMouse.name,
          description: wirelessMouse.description,
          price: wirelessMouse.price.toString(),
          inventory: wirelessMouse.inventory,
          pictureUrl: wirelessMouse.pictureUrl,
          approved: true,
          isActive: true,
          company: "Tech Gadgets Inc.",
        },
        createdAt: new Date("2026-11-20T08:10:00"),
      },
      {
        productId: wirelessMouse.id,
        productName: wirelessMouse.name,
        action: "DISABLED",
        actorId: adminUser.id,
        actorName: "Admin System",
        actorEmail: "admin@marketplace.com",
        actorRole: "admin",
        previousData: {
          name: wirelessMouse.name,
          description: wirelessMouse.description,
          price: wirelessMouse.price.toString(),
          inventory: wirelessMouse.inventory,
          pictureUrl: wirelessMouse.pictureUrl,
          approved: true,
          isActive: true,
          company: "Tech Gadgets Inc.",
        },
        currentData: {
          name: wirelessMouse.name,
          description: wirelessMouse.description,
          price: wirelessMouse.price.toString(),
          inventory: wirelessMouse.inventory,
          pictureUrl: wirelessMouse.pictureUrl,
          approved: true,
          isActive: false,
          company: "Tech Gadgets Inc.",
        },
        createdAt: new Date("2026-12-01T10:05:00"),
      },
    ],
  });

  await prisma.review.create({
    data: {
      rating: 5,
      comment: "Best keyboard I have ever used! Fast shipping.",
      createdAt: new Date("2026-11-01"),
      userId: approvedBuyer.id,
      productId: mechanicalKeyboard.id,
    },
  });

  const reviewers = [
    {firstName: "Tony", lastName: "Stark", email: 
      "tony.stark@gmail.com", product: mechanicalKeyboard, rating: 4, 
      comment: "Not as good as the one I built in my garage, but it works.", 
      orderDate: "2026-10-12", reviewDate: "2026-10-20"},

    {firstName: "Steve", lastName: "Rogers", email: 
      "steve.rogers@gmail.com", product: mechanicalKeyboard, rating: 5, 
      comment: "Satisfying and no confusing touchscreens, I could use this all day", 
      orderDate: "2026-10-18", reviewDate: "2026-10-27"},
      
      {firstName: "Bruce", lastName: "Banner", email: 
      "bruce.banner@gmail.com", product: mechanicalKeyboard, rating: 2, 
      comment: "Got frustrated and bent the spacebar. Too weak for my taste", 
      orderDate: "2026-10-25", reviewDate: "2026-11-05"},

      {firstName: "Clint", lastName: "Barton", email: 
      "clint.barton@gmail.com", product: wirelessMouse, rating: 4, 
      comment: "Tracks really well, really only got it for the usb dongle.", 
      orderDate: "2026-10-15", reviewDate: "2026-10-30"},

      {firstName: "Natasha", lastName: "Romanoff", email: 
      "nat.rushman@gmail.com", product: wirelessMouse, rating: 3, 
      comment: "Precise, but the scroll wheel squeaks.", 
      orderDate: "2026-10-28", reviewDate: "2026-11-08"},
  ];

  for (const reviewer of reviewers) {
    const buyer = await prisma.user.create({
      data: {
        firstName: reviewer.firstName,
        lastName: reviewer.lastName,
        phoneNumber: "555-0100",
        role: "buyer",
        address: "890 Fifth Avenue, New York, NY",
        dateOfBirth: new Date("1963-07-02"),
        approved: true,
        login: {
          create: {email: reviewer.email, password: defaultPassword},
        },
      },
    });
    await prisma.order.create({
      data: {
        totalCost: reviewer.product.price,
        status: "DELIVERED",
        orderDate: new Date(reviewer.orderDate),
        shippingAddress: buyer.address,
        userId: buyer.id,
        items: {
          create: [
            {
              productId: reviewer.product.id,
              quantity: 1,
              priceAtPurchase: reviewer.product.price,
            },
          ],
        },
      },
    });

    await prisma.review.create({
      data: {
        rating: reviewer.rating,
        comment: reviewer.comment,
        createdAt: new Date(reviewer.reviewDate),
        userId: buyer.id,
        productId: reviewer.product.id,
      },
    });
  }

  await prisma.paymentInfo.create({
    data: {
      cardLast4: "4242",
      cardToken: "tok_visa_123456789",
      address: "300 Consumer Blvd",
      state: "NY",
      zip: "10001",
      userId: approvedBuyer.id,
    },
  });

  await prisma.cart.create({
    data: {
      userId: approvedBuyer.id,
      items: {
        create: [
          { productId: mechanicalKeyboard.id, quantity: 1 },
          { productId: wirelessMouse.id, quantity: 2 },
        ],
      },
    },
  });

  await prisma.cart.create({
    data: {
      userId: unapprovedBuyer.id,
      items: {
        create: [{ productId: budgetLaptop.id, quantity: 1 }],
      },
    },
  });

  await prisma.order.create({
    data: {
      totalCost: 129.99,
      status: "PAID",
      orderDate: new Date("2026-10-27"),
      shippingAddress: approvedBuyer.address,
      userId: approvedBuyer.id,
      items: {
        create: [
          {
            productId: mechanicalKeyboard.id,
            quantity: 1,
            priceAtPurchase: 129.99,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      totalCost: 159.0,
      status: "PENDING",
      shippingAddress: "Alt Address, 999 Side St, NY",
      userId: approvedBuyer.id,
      items: {
        create: [
          {
            productId: wirelessMouse.id,
            quantity: 2,
            priceAtPurchase: 79.5,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      totalCost: 399.99,
      status: "CANCELLED",
      shippingAddress: approvedBuyer.address,
      userId: approvedBuyer.id,
      items: {
        create: [
          {
            productId: vrHeadset.id,
            quantity: 1,
            priceAtPurchase: 399.99,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      totalCost: mechanicalKeyboard.price,
      status: "DELIVERED",
      orderDate: new Date("2026-10-15"),
      shippingAddress: unapprovedBuyer.address,
      userId: unapprovedBuyer.id,
      items: {
        create: [{
          productId: mechanicalKeyboard.id,
          quantity: 1,
          priceAtPurchase: mechanicalKeyboard.price,
        }],
      },
    },
  });

  const refunds = [
    { status: "REFUND_REQUESTED", reason: "The keyboard arrived damaged.", previousStatus: "SHIPPED" },
    { status: "CANCELLED", reason: "The keyboard did not work.", previousStatus: "DELIVERED", action: "REFUND_APPROVED" },
    { status: "DELIVERED", reason: "The keyboard was not what I expected.", previousStatus: "DELIVERED", action: "REFUND_DENIED" },
  ];
  for (const refund of refunds) {
    const order = await prisma.order.create({
      data: {
        totalCost: mechanicalKeyboard.price,
        status: refund.status,
        orderDate: new Date("2026-10-20"),
        shippingAddress: approvedBuyer.address,
        refundReason: refund.reason,
        userId: approvedBuyer.id,
        items: {
          create: [{
            productId: mechanicalKeyboard.id,
            quantity: 1,
            priceAtPurchase: mechanicalKeyboard.price,
          }],
        },
      },
    });
    await recordActivity(prisma, {
      actor: approvedBuyer,
      action: "REFUND_REQUESTED",
      entityType: "ORDER",
      entityId: order.id,
      details: { previousStatus: refund.previousStatus, status: "REFUND_REQUESTED" },
    });
    if (refund.action) {
      await recordActivity(prisma, {
        actor: approvedSeller,
        action: refund.action,
        entityType: "ORDER",
        entityId: order.id,
        details: { previousStatus: "REFUND_REQUESTED", status: refund.status },
      });
    }
  }

  console.log("Database seeded successfully with all models and mixed states!");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedDatabase()
    .catch((e) => {
      console.error("Error seeding database:", e);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
