import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { getBestSellerIds, getTestimonials, listCategories } from "@/lib/queries";
import { ensureDefaultMenu } from "@/lib/default-menu";
import { reviewStats } from "@/lib/reports";
import { SetupState } from "@/components/common/SetupState";
import {
  BestSellersSection,
  CategoriesSection,
  HeroSection,
  PopularSection,
  StorySection,
  TestimonialsSection,
  VisitSection,
  WhyChooseSection,
} from "@/components/home/Sections";
import MenuItem from "@/models/MenuItem";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Delicious Food, Exceptional Experiences",
  description:
    "Modern Indian kitchen and grill in San Francisco. Explore the menu, order online, or reserve a table at Saffron Table.",
};

function serializeMenuItem(item) {
  return {
    ...item,
    _id: String(item._id),
    category: item.category
      ? {
          _id: String(item.category._id),
          name: item.category.name,
          slug: item.category.slug,
        }
      : null,
  };
}

async function getHomeData() {
  await connectDB();
  await ensureDefaultMenu();

  const [settings, categories, popularDocs, testimonials, rating] = await Promise.all([
    getPublicSettingsSafe(),
    listCategories(),
    MenuItem.find({ isAvailable: true })
      .sort({ popularity: -1, createdAt: -1 })
      .limit(6)
      .populate("category", "name slug")
      .lean(),
    getTestimonials(6),
    reviewStats(),
  ]);

  const popular = popularDocs.map(serializeMenuItem);

  const sellerRows = await getBestSellerIds(4);
  let bestSellers = [];

  if (sellerRows.length) {
    const sellerDocs = await MenuItem.find({ _id: { $in: sellerRows.map((row) => row._id) } })
      .populate("category", "name slug")
      .lean();
    const byId = new Map(sellerDocs.map((doc) => [String(doc._id), doc]));
    bestSellers = sellerRows
      .map((row) => byId.get(String(row._id)))
      .filter(Boolean)
      .map(serializeMenuItem);
  }

  if (bestSellers.length < 4) {
    const seen = new Set(bestSellers.map((item) => item._id));
    for (const item of popular) {
      if (bestSellers.length >= 4) break;
      if (!seen.has(item._id)) bestSellers.push(item);
    }
  }

  return { settings, categories, popular, bestSellers, testimonials, rating };
}

export default async function HomePage() {
  let data;

  try {
    data = await getHomeData();
  } catch (error) {
    console.error("[home] unable to load restaurant data:", error.message);
    return <SetupState />;
  }

  const { settings, categories, popular, bestSellers, testimonials, rating } = data;
  const currency = settings.currency;

  return (
    <>
      <HeroSection settings={settings} rating={rating} />
      <CategoriesSection categories={categories} />
      <PopularSection items={popular} currency={currency} />
      <BestSellersSection items={bestSellers} currency={currency} />
      <StorySection settings={settings} />
      <WhyChooseSection />
      <TestimonialsSection testimonials={testimonials} />
      <VisitSection settings={settings} />
    </>
  );
}
