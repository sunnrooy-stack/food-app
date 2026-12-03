import { KYC_DOC_META } from '@utils/constants';

export function mapKycState(raw) {
  const docs = raw?.documents || [];
  const docByType = {};
  for (const d of docs) {
    docByType[d.doc_type] = d;
  }

  const checklist = KYC_DOC_META.map((meta) => {
    const record = docByType[meta.type] || null;
    const status = record?.status || 'MISSING';
    const isVerified = status === 'VERIFIED' || status === 'APPROVED';
    return {
      ...meta,
      record,
      status,
      isVerified,
      rejection_note: record?.rejection_note || '',
    };
  });

  const verifiedCount = checklist.filter((c) => c.isVerified).length;
  const totalRequired = KYC_DOC_META.length;
  const allFourVerified = verifiedCount === totalRequired;
  const progressPct = Math.round((verifiedCount / totalRequired) * 100);
  const rejectedCount = checklist.filter((c) => c.status === 'REJECTED' || c.status === 'FAILED').length;

  return {
    kyc_status: raw?.kyc_status || 'NOT_SUBMITTED',
    rejection_reason: raw?.rejection_reason || '',
    documents: docs,
    checklist,
    uploadedCount: verifiedCount,
    verifiedCount,
    totalRequired,
    allFourVerified,
    progressPct,
    rejectedCount,
    bankAccount: raw?.bankAccount || null,
    vehicle: raw?.vehicle || {},
  };
}
