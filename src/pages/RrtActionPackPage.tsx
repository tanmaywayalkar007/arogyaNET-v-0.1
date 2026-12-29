import { useParams, useSearchParams } from 'react-router-dom';
import { EditorialPageHeader } from '../components/EditorialPrimitives';
import { RrtActionPackPanel } from '../components/RrtActionPackPanel';

export function RrtActionPackPage() {
  const { id } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const initialRecordId = id
    ? decodeURIComponent(id)
    : searchParams.get('record') ?? undefined;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6 lg:py-8">
      <EditorialPageHeader
        index="09"
        accent="teal"
        kicker="Last-mile field dispatch · EN / हिन्दी / मराठी"
        meta="WhatsApp · Compact SMS · A4 Devanagari Action PDF"
        title="Multilingual RRT Action Pack"
        description="Convert any verified IDSP Weeks 1–8 outbreak signal into a district Rapid Response Team field action card with suspected pathogen context, SOP checklist, ASHA advisory, and one-click WhatsApp, SMS, or Devanagari PDF dispatch."
      />

      <div className="mt-6">
        <RrtActionPackPanel initialRecordId={initialRecordId} />
      </div>
    </div>
  );
}
