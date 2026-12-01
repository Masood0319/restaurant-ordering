import { notFound } from "next/navigation";
import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { MenuManager } from "@/components/admin/MenuManager";
import { ButtonLink } from "@/components/ui/Button";
import MenuItem from "@/models/MenuItem";
import Category from "@/models/Category";

export const dynamic = "force-dynamic";

export const metadata = { title: "Menu items" };

function uploadsConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export default async function AdminMenuPage() {
  const settings = await getPublicSettingsSafe();

  let items = [];
  let categories = [];
  try {
    await connectDB();
    const [itemDocs, categoryDocs] = await Promise.all([
      MenuItem.find().sort({ name: 1 }).populate("category", "name").lean(),
      Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
    ]);

    items = itemDocs.map((item) => ({
      id: String(item._id),
      name: item.name,
      description: item.description,
      price: item.price,
      image: item.image || "",
      ingredients: item.ingredients || [],
      preparationTime: item.preparationTime,
      isVegetarian: item.isVegetarian,
      isAvailable: item.isAvailable,
      popularity: item.popularity,
      calories: item.calories,
      category: item.category
        ? { id: String(item.category._id), name: item.category.name }
        : null,
    }));

    categories = categoryDocs.map((category) => ({
      id: String(category._id),
      name: category.name,
    }));
  } catch (error) {
    console.error("[admin menu]", error.message);
    notFound();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Catalogue"
        title="Menu items"
        description="Everything guests can order. Hiding a dish removes it from the public menu without losing its history."
        actions={
          <ButtonLink href="/admin/categories" size="sm" variant="outline">
            Manage categories
          </ButtonLink>
        }
      />

      <MenuManager
        items={items}
        categories={categories}
        currency={settings.currency}
        uploadsEnabled={uploadsConfigured()}
      />
    </div>
  );
}
