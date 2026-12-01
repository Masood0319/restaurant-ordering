import { LayoutGrid } from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { TableStatusBoard } from "@/components/staff/TableStatusBoard";
import RestaurantTable from "@/models/RestaurantTable";

export const dynamic = "force-dynamic";

export const metadata = { title: "Floor plan" };

export default async function StaffTablesPage() {
  await connectDB();
  const tables = await RestaurantTable.find({ isActive: true })
    .sort({ section: 1, tableNumber: 1 })
    .lean();

  const data = tables.map((table) => ({
    id: String(table._id),
    tableNumber: table.tableNumber,
    capacity: table.capacity,
    section: table.section,
    status: table.status,
  }));

  const count = (status) => data.filter((table) => table.status === status).length;

  return (
    <div>
      <PageHeader
        eyebrow="Front of house"
        title="Floor plan"
        description="Tap a status the moment the room changes. Guests booking online see availability from the reservation slots, so keep statuses honest."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Available" value={count("available")} tone="green" />
        <StatCard label="Occupied" value={count("occupied")} tone="burgundy" />
        <StatCard label="Reserved" value={count("reserved")} tone="gold" />
        <StatCard label="Cleaning" value={count("cleaning")} tone="blue" />
      </div>

      {data.length ? (
        <TableStatusBoard tables={data} />
      ) : (
        <EmptyState
          icon={LayoutGrid}
          title="No active tables"
          description="An administrator can add tables in the admin workspace."
        />
      )}
    </div>
  );
}
