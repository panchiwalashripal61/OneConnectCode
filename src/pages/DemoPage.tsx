import React, { useEffect } from 'react';
import { updatePageMeta } from '../lib/router';
import { useApp } from '../components/AppContext';
import { ReviewWorkspace } from '../components/ReviewWorkspace';

export function DemoPage() {
  const { sampleReview, updateSampleDecision, resetSampleReview } = useApp();

  useEffect(() => {
    updatePageMeta(
      'Sample Release Review — Orbit checkout · ShipCheck',
      'Explore an isolated sample review showing 40/40 controls reviewed with 1 failed P04 transaction check keeping the release Blocked.'
    );
  }, []);

  return (
    <ReviewWorkspace
      review={sampleReview}
      initialTab="overview"
      initialCheckKey="P04"
      onSaveDecision={(controlId, updated, summary) => {
        updateSampleDecision(controlId, updated, summary);
      }}
      onResetSample={resetSampleReview}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Sample review (Orbit checkout)' },
      ]}
    />
  );
}
