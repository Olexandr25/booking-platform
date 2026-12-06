import { SurfaceShell } from "@booking/ui";

type Props = {
  params: Promise<{ companySlug: string }>;
};

export default async function BookCompanyPage({ params }: Props) {
  const { companySlug } = await params;

  return (
    <SurfaceShell
      variant="client"
      title={companySlug}
      subtitle="Public booking link placeholder — catalog and slots not implemented yet."
    >
      <div className="placeholder-panel">
        <h2>Booking steps (stub)</h2>
        <ul>
          <li>1. Services (multi-select)</li>
          <li>2. Staff or any</li>
          <li>3. Date / slots</li>
          <li>4. Phone + email + consent</li>
        </ul>
      </div>
    </SurfaceShell>
  );
}
