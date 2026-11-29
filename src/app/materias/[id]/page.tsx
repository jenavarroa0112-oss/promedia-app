import React from 'react';
import { SubjectDetailView } from '@/components/subjects/subject-detail-view';

export function generateStaticParams() {
  return [{ id: 'detalle' }];
}

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SubjectDetailView explicitId={id !== 'detalle' ? id : undefined} />;
}
