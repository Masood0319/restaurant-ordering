import { getSession } from "@/lib/auth";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ProfileForm } from "@/components/customer/ProfileForm";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Profile" };

export default async function CustomerProfilePage() {
  const user = await getSession();

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="Your details"
        title="Profile"
        description="Keep your contact details current so the kitchen and our reservation team can reach you."
      />

      <Card>
        <CardHeader
          title="Account details"
          description={`Member since ${formatDate(user.createdAt)}`}
        />
        <CardBody>
          <ProfileForm user={user} />
        </CardBody>
      </Card>
    </div>
  );
}
