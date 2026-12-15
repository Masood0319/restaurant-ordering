import Category from "../models/Category.js";
import MenuItem from "../models/MenuItem.js";

const categories = [
  { name: "Starters", slug: "starters", description: "Small plates built for sharing.", sortOrder: 1 },
  {
    name: "Tandoor & Grill",
    slug: "tandoor-and-grill",
    description: "Charred over charcoal, finished with butter.",
    sortOrder: 2,
  },
  { name: "Curries", slug: "curries", description: "Slow-cooked and deeply savoury.", sortOrder: 3 },
  {
    name: "Biryani & Rice",
    slug: "biryani-and-rice",
    description: "Layered rice dishes and fragrant sides.",
    sortOrder: 4,
  },
  { name: "Desserts", slug: "desserts", description: "Something sweet to finish.", sortOrder: 5 },
  { name: "Drinks", slug: "drinks", description: "Lassis, coolers and more.", sortOrder: 6 },
];

const dishes = [
  {
    name: "Saffron Chicken Tikka",
    category: "Starters",
    description: "Yoghurt-marinated chicken charred in the tandoor with saffron butter and lime.",
    price: 16.5,
    image: "/images/bbq-ribs.jpg",
    ingredients: ["Chicken", "Yoghurt", "Saffron", "Ginger", "Lime"],
    preparationTime: 18,
    popularity: 86,
  },
  {
    name: "Crispy Cauliflower 65",
    category: "Starters",
    description: "Golden cauliflower tossed with curry leaf, chilli and toasted sesame.",
    price: 12,
    image: "/images/pizza.jpg",
    ingredients: ["Cauliflower", "Curry leaf", "Sesame", "Rice flour", "Chilli"],
    preparationTime: 14,
    isVegetarian: true,
    popularity: 74,
  },
  {
    name: "Lamb Seekh Kebab",
    category: "Tandoor & Grill",
    description: "Hand-minced lamb with mint and coriander, grilled over charcoal.",
    price: 18,
    image: "/images/bbq-ribs.jpg",
    ingredients: ["Lamb", "Mint", "Coriander", "Green chilli", "Garam masala"],
    preparationTime: 20,
    popularity: 69,
  },
  {
    name: "Paneer Tikka Skewers",
    category: "Tandoor & Grill",
    description: "House paneer with peppers and red onion, glazed with mint yoghurt.",
    price: 17.5,
    image: "/images/pizza.jpg",
    ingredients: ["Paneer", "Bell pepper", "Red onion", "Mint yoghurt"],
    preparationTime: 18,
    isVegetarian: true,
    popularity: 66,
  },
  {
    name: "Butter Chicken",
    category: "Curries",
    description: "Tandoori chicken in a silky tomato and cashew gravy with cultured butter.",
    price: 22,
    image: "/images/biryani.jpg",
    ingredients: ["Chicken", "Tomato", "Cashew", "Butter", "Cream", "Fenugreek"],
    preparationTime: 22,
    popularity: 94,
  },
  {
    name: "Dal Makhani",
    category: "Curries",
    description: "Black lentils simmered slowly with smoked butter and a touch of cream.",
    price: 16,
    image: "/images/biryani.jpg",
    ingredients: ["Black lentils", "Kidney beans", "Butter", "Cream", "Ginger"],
    preparationTime: 20,
    isVegetarian: true,
    popularity: 88,
  },
  {
    name: "Hyderabadi Lamb Biryani",
    category: "Biryani & Rice",
    description: "Layered basmati and slow-cooked lamb with saffron, served with raita.",
    price: 27,
    image: "/images/biryani.jpg",
    ingredients: ["Basmati rice", "Lamb", "Saffron", "Fried onion", "Yoghurt"],
    preparationTime: 30,
    popularity: 91,
  },
  {
    name: "Vegetable Dum Biryani",
    category: "Biryani & Rice",
    description: "Seasonal vegetables and saffron rice steamed together with mint.",
    price: 20,
    image: "/images/biryani.jpg",
    ingredients: ["Basmati rice", "Seasonal vegetables", "Saffron", "Shallots", "Mint"],
    preparationTime: 28,
    isVegetarian: true,
    popularity: 63,
  },
  {
    name: "Gulab Jamun Cheesecake",
    category: "Desserts",
    description: "Cardamom cheesecake with rose syrup, pistachio and warm gulab jamun.",
    price: 11.5,
    image: "/images/dessert.jpg",
    ingredients: ["Cream cheese", "Cardamom", "Rose syrup", "Pistachio", "Gulab jamun"],
    preparationTime: 8,
    isVegetarian: true,
    popularity: 83,
  },
  {
    name: "Mango Lassi",
    category: "Drinks",
    description: "Alphonso mango, thick yoghurt and a pinch of cardamom, blended to order.",
    price: 6.5,
    image: "/images/drinks.jpg",
    ingredients: ["Mango", "Yoghurt", "Cardamom", "Honey"],
    preparationTime: 4,
    isVegetarian: true,
    popularity: 92,
  },
];

let initialization;

async function initializeDefaultMenu() {
  if (await MenuItem.exists({})) return;

  const categoryIds = new Map();
  for (const category of categories) {
    const saved = await Category.findOneAndUpdate(
      { slug: category.slug },
      { $setOnInsert: { ...category, isActive: true } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    )
      .select("_id")
      .lean();
    categoryIds.set(category.name, saved._id);
  }

  await MenuItem.bulkWrite(
    dishes.map(({ category, ...dish }) => ({
      updateOne: {
        filter: { name: dish.name },
        update: {
          $setOnInsert: {
            ...dish,
            category: categoryIds.get(category),
            isAvailable: true,
          },
        },
        upsert: true,
      },
    }))
  );
}

export function ensureDefaultMenu() {
  if (!initialization) {
    initialization = initializeDefaultMenu().catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  return initialization;
}
