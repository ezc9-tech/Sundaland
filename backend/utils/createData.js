import { prisma } from "./prisma.ts";
import bcrypt from "bcrypt";
import { pathToFileURL } from "node:url";
import { recordActivity } from "./activityLog.js";
import { listingSnapshot } from "./listingAudit.js";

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
    { seller: unapprovedSeller1, company: "Fresh Market", product: "Reusable Shopping Bag", tag: "Home & Kitchen" },
    { seller: unapprovedSeller2, company: "Retail Hub", product: "Desk Organizer", tag: "Office Products" },
    { seller: unapprovedSeller3, company: "Urban Wares", product: "Travel Mug", tag: "Home & Kitchen" },
    { firstName: "Emma", lastName: "Reed", email: "emma@homestead.com", company: "Homestead Goods", product: "Ceramic Planter", tag: "Home & Kitchen" },
    { firstName: "James", lastName: "Lee", email: "james@outdoors.com", company: "Trail Outfitters", product: "Camping Lantern", tag: "Sports & Outdoors" },
    { firstName: "Olivia", lastName: "King", email: "olivia@studio.com", company: "Creative Studio", product: "Sketchbook", tag: "Arts & Crafts" },
    { firstName: "Noah", lastName: "Patel", email: "noah@kitchen.com", company: "Kitchen Essentials", product: "Cooking Utensil Set", tag: "Home & Kitchen" },
    { firstName: "Mia", lastName: "Chen", email: "mia@wellness.com", company: "Wellness Supply", product: "Yoga Mat", tag: "Sports & Outdoors" },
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
        tag: entry.tag,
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

  await prisma.product.create({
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

  const extraProducts = [
    { company: "Tech Gadgets Inc.", name: "USB-C Charging Hub", price: 34.5, description: "Seven ports in one slim hub.", inventory: 60, tag: "Computers & Accessories" },
    { company: "Kitchen Essentials", name: "Glass Storage Jars", price: 22, description: "Airtight jars in three sizes.", inventory: 40, tag: "Home & Kitchen" },
    { company: "Trail Outfitters", name: "Insulated Water Bottle", price: 28, description: "Keeps drinks cold for 24 hours.", inventory: 50, tag: "Sports & Outdoors" },
    { company: "Creative Studio", name: "Colored Pencil Set", price: 18, description: "Forty-eight vibrant pencils in a tin.", inventory: 70, tag: "Arts & Crafts" },
    { company: "Creative Studio", name: "Watercolor Paint Set", price: 24, description: "Twenty-four colors with a brush.", inventory: 45, tag: "Arts & Crafts" },
  ];
  for (const { company: companyName, ...product } of extraProducts) {
    const company = await prisma.company.findUniqueOrThrow({ where: { name: companyName } });
    await prisma.product.create({
      data: { ...product, approved: true, companyId: company.id },
    });
  }

  await prisma.product.update({
    where: { id: wirelessMouse.id },
    data: { isActive: false },
  });
  const keyboardSnapshot = listingSnapshot({ ...mechanicalKeyboard, company: techCompany });
  const mouseSnapshot = listingSnapshot({ ...wirelessMouse, company: techCompany });
  const earlierKeyboard = { ...keyboardSnapshot, description: "Tactile switches with RGB lighting.", inventory: 35 };
  const sellerActor = {
    actorId: approvedSeller.id,
    actorName: `${approvedSeller.firstName} ${approvedSeller.lastName}`,
    actorEmail: "sarah@techstore.com",
    actorRole: approvedSeller.role,
  };
  const adminActor = {
    actorId: adminUser.id,
    actorName: `${adminUser.firstName} ${adminUser.lastName}`,
    actorEmail: "admin@marketplace.com",
    actorRole: adminUser.role,
  };
  await prisma.productAuditLog.createMany({
    data: [
      {
        productId: mechanicalKeyboard.id, productName: mechanicalKeyboard.name,
        ...sellerActor, action: "CREATED",
        currentData: { ...earlierKeyboard, approved: false },
        createdAt: new Date("2026-11-18T09:30:00"),
      },
      {
        productId: mechanicalKeyboard.id, productName: mechanicalKeyboard.name,
        ...adminActor, action: "APPROVED",
        previousData: { ...earlierKeyboard, approved: false },
        currentData: earlierKeyboard,
        createdAt: new Date("2026-11-19T14:15:00"),
      },
      {
        productId: mechanicalKeyboard.id, productName: mechanicalKeyboard.name,
        ...sellerActor, action: "UPDATED",
        previousData: earlierKeyboard,
        currentData: keyboardSnapshot,
        createdAt: new Date("2026-11-28T11:45:00"),
      },
      {
        productId: wirelessMouse.id, productName: wirelessMouse.name,
        ...sellerActor, action: "CREATED", currentData: { ...mouseSnapshot, approved: false },
        createdAt: new Date("2026-11-20T08:10:00"),
      },
      {
        productId: wirelessMouse.id, productName: wirelessMouse.name,
        ...adminActor, action: "APPROVED",
        previousData: { ...mouseSnapshot, approved: false }, currentData: mouseSnapshot,
        createdAt: new Date("2026-11-21T09:10:00"),
      },
      {
        productId: wirelessMouse.id, productName: wirelessMouse.name,
        ...adminActor, action: "DISABLED", previousData: mouseSnapshot,
        currentData: { ...mouseSnapshot, isActive: false },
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

  async function addDeliveredReview(email, productName, rating, comment, orderDate, reviewDate) {
    const buyer = await prisma.user.findFirstOrThrow({where: {login: {email}}});
    const product = await prisma.product.findFirstOrThrow({where: {name: productName}});
    await prisma.order.create({
      data: {
        totalCost: product.price,
        status: "DELIVERED",
        orderDate: new Date(orderDate),
        shippingAddress: buyer.address,
        userId: buyer.id,
        items: {
          create: [{productId: product.id, quantity: 1, priceAtPurchase: product.price}],
        },
      },
    });
    await prisma.review.create({
      data: {
        rating,
        comment,
        createdAt: new Date(reviewDate),
        userId: buyer.id,
        productId: product.id,
      },
    });
  }

  const extraReviews = [
    ["bob.buyer@gmail.com", "Ultra Wireless Mouse", 5, "Switched from a cheap mouse and the difference is huge.", "2026-10-26", "2026-11-03"],
    ["tony.stark@gmail.com", "Ultra Wireless Mouse", 4, "Solid for the price. I would add a few more buttons.", "2026-10-30", "2026-11-10"],
    ["steve.rogers@gmail.com", "Ultra Wireless Mouse", 5, "Simple, reliable, and the battery lasts forever.", "2026-11-01", "2026-11-12"],
    ["clint.barton@gmail.com", "Pro Mechanical Keyboard", 3, "Nice feel, but too loud for an office.", "2026-11-02", "2026-11-13"],
    ["nat.rushman@gmail.com", "Pro Mechanical Keyboard", 4, "Great layout and the keys feel good.", "2026-11-04", "2026-11-15"],

    ["bob.buyer@gmail.com", "Ceramic Planter", 5, "Looks great on my desk and the drainage hole works well.", "2026-10-28", "2026-11-04"],
    ["clint.barton@gmail.com", "Ceramic Planter", 2, "Arrived with a chip on the rim. Seller was polite about it.", "2026-11-03", "2026-11-12"],
    ["bob.buyer@gmail.com", "Camping Lantern", 4, "Bright enough for the whole tent. Battery life is decent.", "2026-10-29", "2026-11-06"],
    ["steve.rogers@gmail.com", "Camping Lantern", 5, "Took it on a weekend trip and it never let me down.", "2026-11-05", "2026-11-14"],
    ["tony.stark@gmail.com", "Sketchbook", 4, "Thick paper that handles ink well. A bit small for my taste.", "2026-11-01", "2026-11-09"],
    ["nat.rushman@gmail.com", "Sketchbook", 5, "The paper quality is perfect and the binding lies flat.", "2026-11-06", "2026-11-16"],
    ["steve.rogers@gmail.com", "Cooking Utensil Set", 3, "Does the job, but the spatula bends in hot pans.", "2026-11-07", "2026-11-17"],
    ["clint.barton@gmail.com", "Cooking Utensil Set", 4, "Good value for a full set, and easy to clean.", "2026-11-08", "2026-11-18"],
    ["tony.stark@gmail.com", "Yoga Mat", 5, "Great grip and cushioning without being too thick.", "2026-11-09", "2026-11-18"],
    ["nat.rushman@gmail.com", "Yoga Mat", 4, "Comfortable, though it has a rubbery smell at first.", "2026-11-10", "2026-11-19"],
    ["tony.stark@gmail.com", "USB-C Charging Hub", 4, "Solid build, but it gets warm under load.", "2026-11-06", "2026-11-15"],
    ["bruce.banner@gmail.com", "USB-C Charging Hub", 3, "Works fine, though one port was loose out of the box.", "2026-11-08", "2026-11-17"],
    ["bob.buyer@gmail.com", "Glass Storage Jars", 5, "Airtight and easy to clean. I bought a second set.", "2026-11-05", "2026-11-13"],
    ["nat.rushman@gmail.com", "Glass Storage Jars", 4, "Look great on the shelf. The lids are a little tight.", "2026-11-09", "2026-11-18"],
    ["steve.rogers@gmail.com", "Insulated Water Bottle", 5, "Ice was still there after a full day of hiking.", "2026-11-10", "2026-11-19"],
    ["bruce.banner@gmail.com", "Insulated Water Bottle", 4, "Survived a drop and a few dents. Great bottle.", "2026-11-11", "2026-11-20"],
    ["clint.barton@gmail.com", "Colored Pencil Set", 4, "Bright colors and they sharpen well.", "2026-11-12", "2026-11-20"],
    ["tony.stark@gmail.com", "Colored Pencil Set", 5, "Smooth to blend. Perfect for my sketches.", "2026-11-13", "2026-11-21"],
    ["nat.rushman@gmail.com", "Watercolor Paint Set", 3, "Good colors, but the brush frays quickly.", "2026-11-14", "2026-11-22"],
    ["bob.buyer@gmail.com", "Watercolor Paint Set", 4, "Great for beginners, and the colors mix well.", "2026-11-15", "2026-11-23"],
  ];
  for(const review of extraReviews) {
    await addDeliveredReview(...review);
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
      totalCost: mechanicalKeyboard.price,
      status: "CANCELLED",
      shippingAddress: approvedBuyer.address,
      userId: approvedBuyer.id,
      items: {
        create: [
          {
            productId: mechanicalKeyboard.id,
            quantity: 1,
            priceAtPurchase: mechanicalKeyboard.price,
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
