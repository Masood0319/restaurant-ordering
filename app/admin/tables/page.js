import { connectDB } from "@/lib/mongodb";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TableManager } from "@/components/admin/TableManager";
import RestaurantTable from "@/models/RestaurantTable";

export const dynamic = "force-dynamic";

export const metadata = { title: "Tables" };

export default async function AdminTablesPage() {
  await connectDB();
  const tables = await RestaurantTable.find().sort({ section: 1, tableNumber: 1 }).lean();

  const data = tables.map((table) => ({
    id: String(table._id),
    tableNumber: table.tableNumber,
    capacity: table.capacity,
    section: table.section,
    status: table.status,
    isActive: table.isActive,
    description: table.description || "",
  }));

  const seats = data.filter((table) => table.isActive).reduce((sum, table) => sum + table.capacity, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Service"
        title="Tables"
        description={`${data.filter((table) => table.isActive).length} active tables · ${seats} seats. Capacity decides which parties can book each table.`}
      />
      <TableManager tables={data} />
    </div>
  );
}
