import { connectDB } from "@/lib/mongodb";
import { listCategories } from "@/lib/queries";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { ButtonLink } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export const metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  await connectDB();
  const docs = await listCategories({ includeInactive: true });

  const categories = docs.map((category) => ({
    id: category._id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
    sortOrder: category.sortOrder,
    isActive: category.isActive,
    itemCount: category.itemCount,
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Catalogue"
        title="Categories"
        description="Group the menu. Category order controls how the public menu filters are listed."
        actions={
          <ButtonLink href="/admin/menu" size="sm" variant="outline">
            Back to dishes
          </ButtonLink>
        }
      />
      <CategoryManager categories={categories} />
    </div>
  );
}
