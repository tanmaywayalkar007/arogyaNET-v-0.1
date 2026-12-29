import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EditorialPageHeader } from '../components/EditorialPrimitives';
import { CopilotWorkspace } from '../components/CopilotWorkspace';
import { getExtractionAudit } from '../services/surveillanceApi';
import type { CopilotScope } from '../utils/copilotContext';

export function CopilotPage() {
  const [searchParams] = useSearchParams();
  const audit = getExtractionAudit();

  const initialScope = useMemo<CopilotScope>(() => {
    const recordId = searchParams.get('record') ?? undefined;
    const state = searchParams.get('state') ?? 'all';
    const disease = searchParams.get('disease') ?? 'all';
    const wkRaw = searchParams.get('week');
    const week =
      wkRaw && wkRaw !== 'all' && Number.isInteger(Number(wkRaw))
        ? Number(wkRaw)
        : 'all';

    return recordId ? { recordId } : { week, state, disease };
  }, [searchParams]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6">
      <EditorialPageHeader
        index="08"
        kicker="Grounded surveillance assistant"
        meta={`IDSP Wk 1–8 · ${audit.recordsExtracted} verified records`}
        title="Outbreak Intelligence Copilot"
        description="Synthesize district outbreak alerts, reporting lag patterns, and official MoHFW/IDSP/WHO guidance with strict server-side citation verification against the 2026 dataset."
        actions={
          <>
            <Link to="/evidence" className="an-btn-secondary">
              Evidence Engine
            </Link>
            <Link to="/atlas" className="an-btn-primary">
              Digital Atlas
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </>
        }
      />

      <div className="mt-6">
        <CopilotWorkspace initialScope={initialScope} />
      </div>
    </div>
  );
}
