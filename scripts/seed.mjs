/**
 * Seeds the restaurant database.
 *
 *   node scripts/seed.mjs            (reads MONGODB_URI from the environment or .env.local)
 *
 * WARNING: this wipes the restaurant collections. It is intended for demos,
 * coursework submissions and local development — never against live data.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../models/User.js";
import Category from "../models/Category.js";
import MenuItem from "../models/MenuItem.js";
import RestaurantTable from "../models/RestaurantTable.js";
import Order from "../models/Order.js";
import Reservation from "../models/Reservation.js";
import ReservationSlot from "../models/ReservationSlot.js";
import Payment from "../models/Payment.js";
import Review from "../models/Review.js";
import Notification from "../models/Notification.js";
import Setting from "../models/Setting.js";
import { DEFAULT_SETTINGS } from "../lib/settings.js";
import { calculateTotals } from "../lib/pricing.js";
import { generateReference } from "../lib/codes.js";

const DAY = 86400000;

function loadEnvFile() {
  const file = path.join(process.cwd(), ".env.local");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!match) continue;
    const [, key, rawValue] = match;
    if (process.env[key]) continue;
    process.env[key] = rawValue.replace(/^["']|["']$/g, "");
  }
}

function midnight(daysFromToday = 0) {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  return date;
}

function dateKey(daysFromToday = 0) {
  return midnight(daysFromToday).toISOString().slice(0, 10);
}

function minutesToTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function slotTimes(startTime, durationMinutes, bufferMinutes = 0) {
  const [h, m] = startTime.split(":").map(Number);
  let minutes = h * 60 + m;
  const slots = [];
  for (let offset = 0; offset < durationMinutes + bufferMinutes; offset += 30) {
    slots.push(minutesToTime(minutes));
    minutes += 30;
  }
  return slots;
}

loadEnvFile();

if (!process.env.MONGODB_URI) {
  console.error(
    "MONGODB_URI is not set. Add it to .env.local (see .env.example) or run \`npm run dev:local\`."
  );
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI, {
  dbName: process.env.MONGODB_DB || undefined,
  serverSelectionTimeoutMS: 15000,
});

console.log("Connected. Clearing demo collections…");
const collections = [
  ReservationSlot,
  Reservation,
  Payment,
  Order,
  Review,
  Notification,
  MenuItem,
  Category,
  RestaurantTable,
  User,
  Setting,
];
await Promise.all(collections.map((model) => model.deleteMany({})));
await ReservationSlot.syncIndexes();

const settings = await Setting.create(DEFAULT_SETTINGS);

const [adminPassword, staffPassword, customerPassword] = await Promise.all([
  bcrypt.hash("Admin@12345", 12),
  bcrypt.hash("Staff@12345", 12),
  bcrypt.hash("Customer@12345", 12),
]);

const admin = await User.create({
  fullName: "Amara Sheikh",
  email: "admin@saffrontable.com",
  phone: "+1 (415) 555-0101",
  passwordHash: adminPassword,
  role: "admin",
  mustChangePassword: true,
});

const staff = await User.create({
  fullName: "Rohan Mehta",
  email: "staff@saffrontable.com",
  phone: "+1 (415) 555-0102",
  passwordHash: staffPassword,
  role: "staff",
});

const customerSeeds = [
  { fullName: "Priya Nair", email: "priya@example.com", phone: "+1 (415) 555-0134" },
  { fullName: "Marcus Bell", email: "marcus@example.com", phone: "+1 (415) 555-0167" },
  { fullName: "Elena Rossi", email: "elena@example.com", phone: "+1 (415) 555-0188" },
  { fullName: "Daniel Okafor", email: "daniel@example.com", phone: "+1 (415) 555-0125" },
  { fullName: "Sofia Alvarez", email: "sofia@example.com", phone: "+1 (415) 555-0193" },
];

const customers = [];
for (const entry of customerSeeds) {
  customers.push(
    await User.create({
      ...entry,
      passwordHash: customerPassword,
      role: "customer",
      address: {
        line1: "742 Valencia Street",
        city: "San Francisco, CA",
        postalCode: "94110",
      },
      preferences: { orderUpdates: true, reservationUpdates: true, promotions: false },
    })
  );
}
const [priya, marcus, elena, daniel, sofia] = customers;

const categorySeeds = [
  ["Starters", "Small plates built for sharing.", 1],
  ["Tandoor & Grill", "Charred over charcoal, finished with butter.", 2],
  ["Curries", "Slow-cooked, spice-forward and deeply savoury.", 3],
  ["Biryani & Rice", "Layered rice dishes and fragrant sides.", 4],
  ["Pizza & Pasta", "Wood-fired and hand-rolled.", 5],
  ["Burgers", "House-ground patties and soft buns.", 6],
  ["Desserts", "Something sweet to finish.", 7],
  ["Drinks", "Lassis, coolers and zero-proof cocktails.", 8],
];

const categories = {};
for (const [name, description, sortOrder] of categorySeeds) {
  const doc = await Category.create({
    name,
    slug: name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    description,
    sortOrder,
    isActive: true,
  });
  categories[name] = doc;
}

const dishSeeds = [
  {
    name: "Saffron Chicken Tikka",
    category: "Starters",
    price: 16.5,
    image: "/images/bbq-ribs.jpg",
    description:
      "Yoghurt-marinated chicken thigh charred in the tandoor, finished with saffron butter and lime.",
    ingredients: ["Chicken thigh", "Greek yoghurt", "Saffron", "Ginger", "Lime"],
    isVegetarian: false,
    calories: 420,
    popularity: 86,
    preparationTime: 18,
  },
  {
    name: "Crispy Cauliflower 65",
    category: "Starters",
    price: 12.0,
    image: "/images/pizza.jpg",
    description:
      "Golden cauliflower tossed with curry leaf, chilli and toasted sesame — our most ordered vegetarian starter.",
    ingredients: ["Cauliflower", "Curry leaf", "Sesame", "Rice flour", "Chilli"],
    isVegetarian: true,
    calories: 310,
    popularity: 74,
    preparationTime: 14,
  },
  {
    name: "Lamb Seekh Kebab",
    category: "Starters",
    price: 18.0,
    image: "/images/bbq-ribs.jpg",
    description:
      "Hand-minced lamb with green chilli, mint and coriander, grilled over charcoal and served with house chutney.",
    ingredients: ["Lamb", "Mint", "Coriander", "Green chilli", "Garam masala"],
    isVegetarian: false,
    calories: 480,
    popularity: 69,
    preparationTime: 20,
  },
  {
    name: "Tandoori Prawns",
    category: "Tandoor & Grill",
    price: 24.0,
    image: "/images/hero-table.jpg",
    description:
      "Tiger prawns marinated in ajwain, lime and Kashmiri chilli, seared until just opaque.",
    ingredients: ["Tiger prawns", "Ajwain", "Kashmiri chilli", "Lime", "Garlic"],
    isVegetarian: false,
    calories: 360,
    popularity: 61,
    preparationTime: 16,
  },
  {
    name: "Railway Lamb Chops",
    category: "Tandoor & Grill",
    price: 29.0,
    image: "/images/bbq-ribs.jpg",
    description:
      "Four lamb chops in a smoky railway masala, rested and finished with burnt garlic butter.",
    ingredients: ["Lamb chops", "Black cardamom", "Garlic", "Butter", "Yoghurt"],
    isVegetarian: false,
    calories: 690,
    popularity: 77,
    preparationTime: 26,
  },
  {
    name: "Paneer Tikka Skewers",
    category: "Tandoor & Grill",
    price: 17.5,
    image: "/images/pizza.jpg",
    description:
      "House paneer with peppers and red onion, glazed with mint-yoghurt and charred on the grill.",
    ingredients: ["Paneer", "Bell pepper", "Red onion", "Mint yoghurt"],
    isVegetarian: true,
    calories: 430,
    popularity: 66,
    preparationTime: 18,
  },
  {
    name: "Butter Chicken",
    category: "Curries",
    price: 22.0,
    image: "/images/biryani.jpg",
    description:
      "Tandoori chicken folded into a silky tomato and cashew gravy with a generous spoon of cultured butter.",
    ingredients: ["Chicken", "Tomato", "Cashew", "Butter", "Cream", "Fenugreek"],
    isVegetarian: false,
    calories: 620,
    popularity: 94,
    preparationTime: 22,
  },
  {
    name: "Dal Makhani",
    category: "Curries",
    price: 16.0,
    image: "/images/biryani.jpg",
    description:
      "Black lentils simmered overnight with smoked butter and a whisper of cream. Worth the wait.",
    ingredients: ["Black lentils", "Kidney beans", "Butter", "Cream", "Ginger"],
    isVegetarian: true,
    calories: 460,
    popularity: 88,
    preparationTime: 20,
  },
  {
    name: "Goan Prawn Curry",
    category: "Curries",
    price: 26.0,
    image: "/images/hero-table.jpg",
    description:
      "Coconut, kokum and Kashmiri chilli curry with tiger prawns, served with steamed rice.",
    ingredients: ["Prawns", "Coconut milk", "Kokum", "Kashmiri chilli", "Rice"],
    isVegetarian: false,
    calories: 540,
    popularity: 58,
    preparationTime: 24,
  },
  {
    name: "Paneer Butter Masala",
    category: "Curries",
    price: 19.0,
    image: "/images/pasta.jpg",
    description:
      "Soft paneer in a tomato-cashew gravy, finished with dried fenugreek and a swirl of cream.",
    ingredients: ["Paneer", "Tomato", "Cashew", "Cream", "Fenugreek"],
    isVegetarian: true,
    calories: 560,
    popularity: 72,
    preparationTime: 20,
  },
  {
    name: "Hyderabadi Lamb Biryani",
    category: "Biryani & Rice",
    price: 27.0,
    image: "/images/biryani.jpg",
    description:
      "Layered basmati and slow-cooked lamb sealed with dough, opened at the table, served with raita.",
    ingredients: ["Basmati rice", "Lamb", "Saffron", "Fried onion", "Yoghurt"],
    isVegetarian: false,
    calories: 780,
    popularity: 91,
    preparationTime: 30,
  },
  {
    name: "Vegetable Dum Biryani",
    category: "Biryani & Rice",
    price: 20.0,
    image: "/images/biryani.jpg",
    description:
      "Seasonal vegetables, saffron rice and crisp shallots steamed together under a pastry lid.",
    ingredients: ["Basmati rice", "Seasonal vegetables", "Saffron", "Shallots", "Mint"],
    isVegetarian: true,
    calories: 640,
    popularity: 63,
    preparationTime: 28,
  },
  {
    name: "Truffle Mushroom Pizza",
    category: "Pizza & Pasta",
    price: 21.5,
    image: "/images/pizza.jpg",
    description:
      "Wood-fired sourdough base with roasted mushrooms, mozzarella, thyme and a truffle oil finish.",
    ingredients: ["Sourdough", "Mushrooms", "Mozzarella", "Thyme", "Truffle oil"],
    isVegetarian: true,
    calories: 720,
    popularity: 80,
    preparationTime: 18,
  },
  {
    name: "Chilli Honey Pepperoni",
    category: "Pizza & Pasta",
    price: 23.0,
    image: "/images/pizza.jpg",
    description:
      "Cup-and-char pepperoni, fior di latte and a hot honey drizzle on a 48-hour dough.",
    ingredients: ["Sourdough", "Pepperoni", "Mozzarella", "Hot honey", "Oregano"],
    isVegetarian: false,
    calories: 840,
    popularity: 84,
    preparationTime: 18,
  },
  {
    name: "Cacio e Pepe",
    category: "Pizza & Pasta",
    price: 19.5,
    image: "/images/pasta.jpg",
    description:
      "Fresh tonnarelli, aged pecorino and cracked black pepper emulsified with pasta water. Three ingredients, no shortcuts.",
    ingredients: ["Tonnarelli", "Pecorino", "Black pepper"],
    isVegetarian: true,
    calories: 610,
    popularity: 70,
    preparationTime: 15,
  },
  {
    name: "Saffron Table Burger",
    category: "Burgers",
    price: 19.0,
    image: "/images/burger.jpg",
    description:
      "House-ground beef patty, smoked cheddar, pickled onion and saffron aioli in a toasted milk bun.",
    ingredients: ["Beef", "Smoked cheddar", "Pickled onion", "Saffron aioli", "Milk bun"],
    isVegetarian: false,
    calories: 880,
    popularity: 89,
    preparationTime: 17,
  },
  {
    name: "Masala Veggie Burger",
    category: "Burgers",
    price: 16.5,
    image: "/images/burger.jpg",
    description:
      "Spiced chickpea and beetroot patty with mint chutney, lettuce and crunchy slaw.",
    ingredients: ["Chickpeas", "Beetroot", "Mint chutney", "Slaw", "Brioche bun"],
    isVegetarian: true,
    calories: 640,
    popularity: 55,
    preparationTime: 15,
  },
  {
    name: "Gulab Jamun Cheesecake",
    category: "Desserts",
    price: 11.5,
    image: "/images/dessert.jpg",
    description:
      "Baked cardamom cheesecake with rose syrup, pistachio crumb and warm gulab jamun.",
    ingredients: ["Cream cheese", "Cardamom", "Rose syrup", "Pistachio", "Gulab jamun"],
    isVegetarian: true,
    calories: 520,
    popularity: 83,
    preparationTime: 8,
  },
  {
    name: "Dark Chocolate Kulfi",
    category: "Desserts",
    price: 9.5,
    image: "/images/dessert.jpg",
    description:
      "Slow-churned kulfi with 70% chocolate, sea salt and toasted almond brittle.",
    ingredients: ["Milk", "Dark chocolate", "Almond", "Sea salt"],
    isVegetarian: true,
    calories: 380,
    popularity: 64,
    preparationTime: 5,
  },
  {
    name: "Mango Lassi",
    category: "Drinks",
    price: 6.5,
    image: "/images/drinks.jpg",
    description:
      "Alphonso mango, thick yoghurt and a pinch of cardamom, blended to order.",
    ingredients: ["Mango", "Yoghurt", "Cardamom", "Honey"],
    isVegetarian: true,
    calories: 240,
    popularity: 92,
    preparationTime: 4,
  },
  {
    name: "Pomegranate Cooler",
    category: "Drinks",
    price: 7.0,
    image: "/images/drinks.jpg",
    description:
      "Fresh pomegranate, lime, mint and soda over crushed ice — zero proof, all flavour.",
    ingredients: ["Pomegranate", "Lime", "Mint", "Soda"],
    isVegetarian: true,
    calories: 120,
    popularity: 71,
    preparationTime: 4,
  },
  {
    name: "Masala Chai",
    category: "Drinks",
    price: 4.5,
    image: "/images/drinks.jpg",
    description:
      "Assam tea boiled with ginger, cardamom and clove, served with hot milk on the side.",
    ingredients: ["Assam tea", "Ginger", "Cardamom", "Clove", "Milk"],
    isVegetarian: true,
    calories: 90,
    popularity: 68,
    preparationTime: 5,
  },
];

const dishes = {};
for (const seed of dishSeeds) {
  const doc = await MenuItem.create({
    name: seed.name,
    description: seed.description,
    price: seed.price,
    image: seed.image,
    category: categories[seed.category]._id,
    ingredients: seed.ingredients,
    preparationTime: seed.preparationTime,
    isVegetarian: seed.isVegetarian,
    isAvailable: seed.name !== "Tandoori Prawns",
    popularity: seed.popularity,
    calories: seed.calories,
  });
  dishes[seed.name] = doc;
}

const tableSeeds = [
  ["1", 2, "Window", "Quiet two-top facing the street."],
  ["2", 2, "Window", "Best light in the room at lunch."],
  ["3", 4, "Main Dining", "Round table, good for conversation."],
  ["4", 4, "Main Dining", "Steps from the open kitchen."],
  ["5", 6, "Terrace", "Covered terrace, heated in winter."],
  ["6", 6, "Main Dining", "Banquette seating along the wall."],
  ["7", 8, "Private Room", "Screened room with its own service."],
  ["8", 10, "Private Room", "Long table for celebrations and tastings."],
];

const tables = [];
for (const [tableNumber, capacity, section, description] of tableSeeds) {
  tables.push(
    await RestaurantTable.create({
      tableNumber,
      capacity,
      section,
      description,
      status: "available",
      isActive: true,
    })
  );
}

const orderStatusHistory = (status, createdAt) => {
  const chain = ["pending", "confirmed", "preparing", "ready", "completed"];
  if (status === "cancelled") {
    return [
      { status: "pending", at: createdAt, note: "Order placed" },
      { status: "cancelled", at: new Date(createdAt.getTime() + 6 * 60000), note: "Cancelled by the customer" },
    ];
  }
  const index = chain.indexOf(status);
  const trimmed = index === -1 ? chain : chain.slice(0, index + 1);
  return trimmed.map((entry, position) => ({
    status: entry,
    at: new Date(createdAt.getTime() + position * 9 * 60000),
    note: position === 0 ? "Order placed" : "",
  }));
};

async function makeOrder({
  customer,
  items,
  orderType = "pickup",
  paymentMethod = "pay_at_restaurant",
  status = "completed",
  daysAgo = 0,
  note = "",
}) {
  const lines = items.map(({ name, qty }) => ({
    menuItem: dishes[name]._id,
    name,
    price: dishes[name].price,
    quantity: qty,
    image: dishes[name].image,
  }));
  const totals = calculateTotals({
    items: lines,
    orderType,
    taxRate: settings.taxRate,
    deliveryFee: settings.deliveryFee,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
  });
  const createdAt = new Date(Date.now() - daysAgo * DAY - 45 * 60000);
  const paid =
    paymentMethod === "online" || (status === "completed" && paymentMethod !== "online");

  const order = await Order.create({
    orderNumber: generateReference("ORD", createdAt),
    customer: customer._id,
    items: lines,
    ...totals,
    orderType,
    deliveryAddress:
      orderType === "delivery"
        ? {
            line1: customer.address?.line1 || "742 Valencia Street",
            city: customer.address?.city || "San Francisco, CA",
            postalCode: customer.address?.postalCode || "94110",
          }
        : {},
    contactPhone: customer.phone,
    specialInstructions: note,
    paymentMethod,
    paymentStatus: paid ? "paid" : status === "cancelled" ? "unpaid" : "unpaid",
    orderStatus: status,
    statusHistory: orderStatusHistory(status, createdAt),
    estimatedReadyAt: new Date(createdAt.getTime() + 45 * 60000),
    cancelledReason: status === "cancelled" ? "Cancelled by the customer" : "",
    createdAt,
    updatedAt: createdAt,
  });

  await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt, updatedAt: createdAt } });

  await Payment.create({
    order: order._id,
    customer: customer._id,
    amount: totals.totalAmount,
    currency: "USD",
    paymentMethod,
    provider: paymentMethod === "online" ? "stripe" : "manual",
    paymentStatus: paid ? "paid" : "unpaid",
    paidAt: paid ? createdAt : undefined,
    transactionReference: paid ? order.orderNumber : "",
  });

  return order;
}

const completedOrderOne = await makeOrder({
  customer: priya,
  items: [
    { name: "Butter Chicken", qty: 1 },
    { name: "Dal Makhani", qty: 1 },
    { name: "Mango Lassi", qty: 2 },
  ],
  orderType: "delivery",
  paymentMethod: "online",
  status: "completed",
  daysAgo: 9,
});

const completedOrderTwo = await makeOrder({
  customer: marcus,
  items: [
    { name: "Saffron Table Burger", qty: 2 },
    { name: "Pomegranate Cooler", qty: 2 },
  ],
  orderType: "pickup",
  paymentMethod: "pay_at_restaurant",
  status: "completed",
  daysAgo: 6,
});

const completedOrderThree = await makeOrder({
  customer: elena,
  items: [
    { name: "Hyderabadi Lamb Biryani", qty: 1 },
    { name: "Gulab Jamun Cheesecake", qty: 1 },
  ],
  orderType: "dine-in",
  paymentMethod: "pay_at_restaurant",
  status: "completed",
  daysAgo: 3,
});

await makeOrder({
  customer: daniel,
  items: [
    { name: "Truffle Mushroom Pizza", qty: 1 },
    { name: "Cacio e Pepe", qty: 1 },
  ],
  orderType: "delivery",
  paymentMethod: "cash",
  status: "preparing",
  daysAgo: 0,
  note: "Ring the bell twice — the gate sticks.",
});

await makeOrder({
  customer: sofia,
  items: [
    { name: "Crispy Cauliflower 65", qty: 1 },
    { name: "Paneer Butter Masala", qty: 1 },
    { name: "Masala Chai", qty: 2 },
  ],
  orderType: "pickup",
  paymentMethod: "pay_at_restaurant",
  status: "ready",
  daysAgo: 0,
});

await makeOrder({
  customer: priya,
  items: [{ name: "Railway Lamb Chops", qty: 1 }],
  orderType: "pickup",
  paymentMethod: "pay_at_restaurant",
  status: "pending",
  daysAgo: 0,
});

await makeOrder({
  customer: marcus,
  items: [{ name: "Paneer Tikka Skewers", qty: 2 }],
  orderType: "delivery",
  paymentMethod: "cash",
  status: "cancelled",
  daysAgo: 1,
});

async function makeReservation({
  customer,
  table,
  daysFromToday,
  startTime,
  guests,
  status,
  requests = "",
}) {
  const duration = Number(settings.reservationDurationMinutes);
  const buffer = Number(settings.reservationBufferMinutes);
  const [h, m] = startTime.split(":").map(Number);
  const startMinutes = h * 60 + m;
  const date = midnight(daysFromToday);

  const reservation = await Reservation.create({
    reservationNumber: generateReference("RES"),
    customer: customer._id,
    table: table._id,
    reservationDate: date,
    startTime,
    endTime: minutesToTime(startMinutes + duration),
    guestCount: guests,
    contactPhone: customer.phone,
    specialRequests: requests,
    reservationStatus: status,
    statusHistory: [
      {
        status: "pending",
        at: new Date(Date.now() - 2 * DAY),
        by: customer._id,
        note: "Request submitted online",
      },
      ...(status !== "pending"
        ? [
            {
              status,
              at: new Date(Date.now() - DAY),
              by: admin._id,
              note: status === "confirmed" ? "Confirmed by the restaurant" : "",
            },
          ]
        : []),
    ],
  });

  if (["pending", "confirmed"].includes(status)) {
    await ReservationSlot.insertMany(
      slotTimes(startTime, duration, buffer).map((time) => ({
        table: table._id,
        date,
        time,
        reservation: reservation._id,
      })),
      { ordered: false }
    );
  }

  return reservation;
}

await makeReservation({
  customer: elena,
  table: tables[1],
  daysFromToday: 1,
  startTime: "18:30",
  guests: 2,
  status: "confirmed",
  requests: "Anniversary — a quiet corner if possible.",
});

await makeReservation({
  customer: priya,
  table: tables[2],
  daysFromToday: 2,
  startTime: "19:00",
  guests: 4,
  status: "confirmed",
});

await makeReservation({
  customer: marcus,
  table: tables[5],
  daysFromToday: 3,
  startTime: "20:00",
  guests: 6,
  status: "pending",
  requests: "One high chair, please.",
});

await makeReservation({
  customer: sofia,
  table: tables[6],
  daysFromToday: 5,
  startTime: "12:30",
  guests: 8,
  status: "pending",
  requests: "Birthday lunch — we may bring a cake.",
});

await makeReservation({
  customer: daniel,
  table: tables[3],
  daysFromToday: -4,
  startTime: "19:30",
  guests: 4,
  status: "completed",
});

await Review.create([
  {
    customer: priya._id,
    menuItem: dishes["Butter Chicken"]._id,
    order: completedOrderOne._id,
    rating: 5,
    comment:
      "The butter chicken is the benchmark — silky, smoky and not too sweet. Delivery arrived hot.",
  },
  {
    customer: priya._id,
    menuItem: dishes["Dal Makhani"]._id,
    order: completedOrderOne._id,
    rating: 5,
    comment: "You can taste the overnight simmer. I order this every single time.",
  },
  {
    customer: marcus._id,
    menuItem: dishes["Saffron Table Burger"]._id,
    order: completedOrderTwo._id,
    rating: 4,
    comment: "Great patty and the saffron aioli is a clever touch. Bun could be a touch softer.",
  },
  {
    customer: elena._id,
    menuItem: dishes["Hyderabadi Lamb Biryani"]._id,
    order: completedOrderThree._id,
    rating: 5,
    comment: "Opened at the table and the whole room smelled of saffron. Worth the wait.",
  },
  {
    customer: elena._id,
    menuItem: dishes["Gulab Jamun Cheesecake"]._id,
    order: completedOrderThree._id,
    rating: 5,
    comment: "Best dessert in the neighbourhood, full stop.",
  },
]);

await Notification.create([
  {
    recipient: priya._id,
    title: "Reservation confirmed",
    message:
      "Your table for 4 is confirmed. We look forward to hosting you — free cancellation up to 3 hours ahead.",
    type: "reservation",
    link: "/customer/reservations",
  },
  {
    recipient: priya._id,
    title: "Order completed",
    message: "Order delivered. Leave a review and tell us how the butter chicken was.",
    type: "order",
    link: `/customer/orders/${completedOrderOne._id}`,
    isRead: true,
  },
]);

console.log("\nSeed complete.\n");
console.log(`  Restaurant   ${settings.restaurantName}`);
console.log(`  Categories   ${Object.keys(categories).length}`);
console.log(`  Dishes       ${Object.keys(dishes).length}`);
console.log(`  Tables       ${tables.length} (${tables.reduce((sum, t) => sum + t.capacity, 0)} seats)`);
console.log(`  Orders       ${await Order.countDocuments()}`);
console.log(`  Bookings     ${await Reservation.countDocuments()}`);
console.log(`  Reviews      ${await Review.countDocuments()}`);
console.log("\nDemo credentials");
console.log("  Admin     admin@saffrontable.com / Admin@12345   (must set a new password on first sign-in)");
console.log("  Staff     staff@saffrontable.com / Staff@12345");
console.log("  Customer  priya@example.com     / Customer@12345");
console.log("  Customer  marcus@example.com    / Customer@12345");
console.log("  Customer  elena@example.com     / Customer@12345");
console.log("  Customer  daniel@example.com    / Customer@12345");
console.log("  Customer  sofia@example.com     / Customer@12345");
console.log("  Staff & admin accounts  staff, admin, and the seed customers are the only accounts.\n");

await mongoose.disconnect();
