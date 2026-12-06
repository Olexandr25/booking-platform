import { SurfaceShell } from "@booking/ui";
import { AppNav } from "@/components/company/AppNav";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { ReviewsManager } from "@/components/company/ReviewsManager";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyReviewsPage() {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return (
      <SurfaceShell variant="company" title="Reviews">
        <p>Company not found.</p>
      </SurfaceShell>
    );
  }

  return (
    <SurfaceShell
      variant="company"
      title="Reviews"
      subtitle="Feedback from completed bookings."
    >
      <DataModeBanner />
      <AppNav current="/app/reviews" />
      <div className="placeholder-panel">
        <ReviewsManager />
      </div>
    </SurfaceShell>
  );
}
