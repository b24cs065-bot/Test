import React from 'react';
import {
  Clock,
  CheckCircle2,
  Loader2,
  HelpCircle,
  XCircle,
  ShieldAlert,
  Flag,
} from 'lucide-react';

export function StatusBadge({ status }) {
  const map = {
    'Pending Review': { cls: 'badge-pending', Icon: Clock },
    Approved: { cls: 'badge-approved', Icon: CheckCircle2 },
    'In Progress': { cls: 'badge-progress', Icon: Loader2 },
    'Awaiting Information': { cls: 'badge-awaiting', Icon: HelpCircle },
    Resolved: { cls: 'badge-resolved', Icon: CheckCircle2 },
    Rejected: { cls: 'badge-rejected', Icon: XCircle },
  };
  const cfg = map[status] || { cls: 'badge-neutral', Icon: Clock };
  const Icon = cfg.Icon;

  return (
    <span className={`badge ${cfg.cls}`}>
      <Icon size={12} />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const map = {
    Low: 'badge-neutral',
    Medium: 'badge-approved',
    High: 'badge-awaiting',
    Critical: 'badge-rejected',
  };
  return <span className={`badge ${map[priority] || 'badge-neutral'}`}>{priority}</span>;
}

export function ModerationBadge({ moderationStatus }) {
  if (!moderationStatus || moderationStatus === 'Clean') {
    return <span className="badge badge-resolved">Clean</span>;
  }
  if (moderationStatus === 'Flagged') {
    return (
      <span className="badge badge-rejected">
        <Flag size={11} /> Flagged
      </span>
    );
  }
  return (
    <span className="badge badge-approved">
      <ShieldAlert size={11} /> Reviewed
    </span>
  );
}
