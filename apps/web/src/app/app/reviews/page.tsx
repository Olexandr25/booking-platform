import { AppNav } from "@/components/company/AppNav";
import { CompanyShell } from "@/components/company/CompanyShell";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { ReviewsManager } from "@/components/company/ReviewsManager";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyReviewsPage() {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return (
      <CompanyShell title="Reviews">
        <p>Company not found.</p>
      </CompanyShell>
    );
  }

  return (
    <CompanyShell
      title="Reviews"
      subtitle="Feedback from completed bookings."
    >
      <DataModeBanner />
      <AppNav current="/app/reviews" />
      <div className="placeholder-panel">
        <ReviewsManager />
      </div>
    </CompanyShell>
  );
}
