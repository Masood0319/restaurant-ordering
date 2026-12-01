import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StaffManager } from "@/components/admin/StaffManager";
import { publicUser } from "@/lib/serialize";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export const metadata = { title: "Staff" };

export default async function AdminStaffPage() {
  const [user, _] = await Promise.all([getSession(), connectDB()]);
  const members = await User.find({ role: { $in: ["staff", "admin"] } })
    .sort({ role: 1, fullName: 1 })
    .lean();

  const team = members.map((member) => publicUser(member));

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Team accounts"
        description="Administrators see everything; staff run the floor, the kitchen queue and table status."
      />
      <StaffManager team={team} currentUserId={user.id} />
    </div>
  );
}
