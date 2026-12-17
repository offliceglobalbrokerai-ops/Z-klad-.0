import { AlertTriangle, CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react';
import type {
  ApprovalDecision,
  ModuleStatus,
  OpportunityStatus,
  VerificationStatus,
} from '../shared/types.ts';

// Zero-pill discipline: status indicators render as clean unboxed typographic labels paired with explicit icons

export function VerificationLabel({
  status,
  label,
}: {
  status: VerificationStatus;
  label: string;
}) {
  if (status === 'VERIFIED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'UNVERIFIED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400">
      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function ModuleStatusLabel({ status }: { status: ModuleStatus }) {
  const colorMap: Record<ModuleStatus, string> = {
    DESIGNED: 'text-slate-400',
    IN_PROGRESS: 'text-amber-400',
    IMPLEMENTED: 'text-cyan-400',
    TESTED: 'text-emerald-400',
    APPROVED: 'text-blue-400',
    DISABLED: 'text-rose-400',
  };
  return (
    <span className={`font-mono text-xs font-medium tracking-wide ${colorMap[status]}`}>
      {status}
    </span>
  );
}

export function OpportunityStatusLabel({
  status,
  label,
}: {
  status: OpportunityStatus;
  label: string;
}) {
  const colorMap: Record<OpportunityStatus, string> = {
    DETECTED: 'text-slate-300',
    UNDER_REVIEW: 'text-amber-400',
    QUALIFIED: 'text-cyan-400',
    APPROVED: 'text-emerald-400',
    REJECTED: 'text-rose-400',
    CLOSED: 'text-slate-500',
  };
  return <span className={`text-xs font-medium ${colorMap[status]}`}>{label}</span>;
}

export function ApprovalDecisionLabel({
  decision,
  label,
}: {
  decision: ApprovalDecision;
  label: string;
}) {
  if (decision === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  if (decision === 'REJECTED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
        <XCircle className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
      <Clock className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
