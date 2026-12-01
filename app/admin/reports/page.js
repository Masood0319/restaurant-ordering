import { getPublicSettingsSafe } from "@/lib/settings";
import { REPORT_KEYS, REPORT_TYPES } from "@/lib/reports";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ReportView } from "@/components/admin/ReportView";

export const dynamic = "force-dynamic";

export const metadata = { title: "Reports" };

export default async function AdminReportsPage() {
  const settings = await getPublicSettingsSafe();
  const types = REPORT_KEYS.map((key) => ({ key, label: REPORT_TYPES[key].label }));

  return (
    <div>
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        description="Revenue, order, dish, customer, reservation and payment reports built directly from the database. Export any view as CSV."
      />
      <ReportView types={types} currency={settings.currency} />
    </div>
  );
}
