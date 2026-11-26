import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Code2, Copy, Lock, RotateCcw, Search, Shield } from 'lucide-react';

export type RoleId = 'owner' | 'maintainer' | 'editor' | 'viewer';
export type CapabilityGroup = 'Workspace' | 'Security';

export interface CapabilityDef {
  id: string;
  label: string;
  description: string;
  group: CapabilityGroup;
  lockedRoles?: RoleId[];
}

export type RolePermissionState = Record<string, Record<RoleId, boolean>>;

export interface PermissionMatrixProps {
  /** Enforces cascading RBAC inheritance across the role hierarchy */
  enforceHierarchy?: boolean;
  /** Displays the live exported JSON RBAC policy view */
  showJsonPreview?: boolean;
  /** Enables tighter row padding across the permission matrix */
  compact?: boolean;
  /** Primary accent hex color for active capability switches */
  accentColor?: string;
  /** Optional utility classes applied to the outer matrix panel */
  className?: string;
}

const ROLES: { id: RoleId; label: string }[] = [
  { id: 'owner', label: 'Owner' },
  { id: 'maintainer', label: 'Maintainer' },
  { id: 'editor', label: 'Editor' },
  { id: 'viewer', label: 'Viewer' },
];

export const DEFAULT_CAPABILITIES: CapabilityDef[] = [
  {
    id: 'canvas.read',
    label: 'Read Canvas & Specs',
    description: 'Inspect spatial boards, component previews, and live cursors',
    group: 'Workspace',
    lockedRoles: ['owner', 'viewer'],
  },
  {
    id: 'canvas.comment',
    label: 'Drop Review Pins',
    description: 'Create spatial comment pins and resolve feedback threads',
    group: 'Workspace',
    lockedRoles: ['owner'],
  },
  {
    id: 'canvas.edit',
    label: 'Edit Nodes & Props',
    description: 'Mutate shared workspace nodes, branches, and layout tokens',
    group: 'Workspace',
    lockedRoles: ['owner'],
  },
  {
    id: 'release.deploy',
    label: 'Publish Checkpoints',
    description: 'Tag release versions and promote staging previews to edge',
    group: 'Workspace',
    lockedRoles: ['owner'],
  },
  {
    id: 'members.invite',
    label: 'Manage Collaborators',
    description: 'Invite workspace seats and adjust non-owner role grants',
    group: 'Security',
    lockedRoles: ['owner'],
  },
  {
    id: 'audit.export',
    label: 'Export Audit Logs',
    description: 'Download signed immutable workspace activity and IP logs',
    group: 'Security',
    lockedRoles: ['owner'],
  },
  {
    id: 'keys.rotate',
    label: 'Rotate API Tokens',
    description: 'Regenerate webhook signing secrets and service credentials',
    group: 'Security',
    lockedRoles: ['owner'],
  },
  {
    id: 'workspace.delete',
    label: 'Delete Workspace',
    description: 'Irrevocably purge organization data and snapshots',
    group: 'Security',
    lockedRoles: ['owner', 'maintainer', 'editor', 'viewer'],
  },
];

export const DEFAULT_MATRIX_STATE: RolePermissionState = {
  'canvas.read': { owner: true, maintainer: true, editor: true, viewer: true },
  'canvas.comment': { owner: true, maintainer: true, editor: true, viewer: false },
  'canvas.edit': { owner: true, maintainer: true, editor: true, viewer: false },
  'release.deploy': { owner: true, maintainer: true, editor: false, viewer: false },
  'members.invite': { owner: true, maintainer: true, editor: false, viewer: false },
  'audit.export': { owner: true, maintainer: false, editor: false, viewer: false },
  'keys.rotate': { owner: true, maintainer: false, editor: false, viewer: false },
  'workspace.delete': { owner: true, maintainer: false, editor: false, viewer: false },
};

function cloneMatrix(src: RolePermissionState): RolePermissionState {
  const out: RolePermissionState = {};
  for (const [capId, roleMap] of Object.entries(src)) {
    out[capId] = { ...roleMap };
  }
  return out;
}

export const PermissionMatrix: React.FC<PermissionMatrixProps> = ({
  enforceHierarchy = true,
  showJsonPreview = false,
  compact = false,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const [matrix, setMatrix] = useState<RolePermissionState>(() =>
    cloneMatrix(DEFAULT_MATRIX_STATE),
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [groupFilter, setGroupFilter] = useState<'All' | CapabilityGroup>('All');
  const [jsonMode, setJsonMode] = useState<boolean>(showJsonPreview);
  const [copiedJson, setCopiedJson] = useState<boolean>(false);

  const copyTimerRef = useRef<number>(0);

  useEffect(() => {
    setJsonMode(showJsonPreview);
  }, [showJsonPreview]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const filteredCapabilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DEFAULT_CAPABILITIES.filter((cap) => {
      if (groupFilter !== 'All' && cap.group !== groupFilter) return false;
      if (!q) return true;
      return (
        cap.label.toLowerCase().includes(q) ||
        cap.id.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, groupFilter]);

  const roleGrantCounts = useMemo(() => {
    const counts: Record<RoleId, number> = {
      owner: 0,
      maintainer: 0,
      editor: 0,
      viewer: 0,
    };
    for (const cap of DEFAULT_CAPABILITIES) {
      const row = matrix[cap.id];
      if (!row) continue;
      for (const role of ROLES) {
        if (row[role.id]) counts[role.id] += 1;
      }
    }
    return counts;
  }, [matrix]);

  const isInheritedFromLower = (cap: CapabilityDef, roleIdx: number): boolean => {
    if (!enforceHierarchy) return false;
    const row = matrix[cap.id];
    if (!row || !row[ROLES[roleIdx].id]) return false;
    for (let i = roleIdx + 1; i < ROLES.length; i += 1) {
      if (row[ROLES[i].id]) return true;
    }
    return false;
  };

  const handleToggle = (cap: CapabilityDef, roleIdx: number) => {
    const targetRole = ROLES[roleIdx].id;
    if (cap.lockedRoles?.includes(targetRole)) return;

    setMatrix((prev) => {
      const currentRow = { ...prev[cap.id] };
      const nextValue = !currentRow[targetRole];

      if (!enforceHierarchy) {
        currentRow[targetRole] = nextValue;
        return { ...prev, [cap.id]: currentRow };
      }

      if (nextValue) {
        // Granting to a lower role cascades upward to higher roles
        for (let i = 0; i <= roleIdx; i += 1) {
          const roleId = ROLES[i].id;
          if (!cap.lockedRoles?.includes(roleId) || currentRow[roleId]) {
            currentRow[roleId] = true;
          }
        }
      } else {
        // Revoking from a higher role cascades downward to lower roles unless locked
        for (let i = roleIdx; i < ROLES.length; i += 1) {
          const roleId = ROLES[i].id;
          if (!cap.lockedRoles?.includes(roleId)) {
            currentRow[roleId] = false;
          }
        }
      }

      return { ...prev, [cap.id]: currentRow };
    });
  };

  const policyJson = useMemo(() => {
    const payload = {
      version: 'rbac.v2',
      hierarchyEnforced: enforceHierarchy,
      roles: ROLES.reduce<Record<string, string[]>>((acc, role) => {
        acc[role.id] = DEFAULT_CAPABILITIES.filter((cap) => matrix[cap.id]?.[role.id]).map(
          (cap) => cap.id,
        );
        return acc;
      }, {}),
    };
    return JSON.stringify(payload, null, 2);
  }, [matrix, enforceHierarchy]);

  const handleCopyJson = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(policyJson).catch(() => {});
    }
    setCopiedJson(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedJson(false), 1600);
  };

  const handleReset = () => {
    setMatrix(cloneMatrix(DEFAULT_MATRIX_STATE));
    setSearchQuery('');
    setGroupFilter('All');
  };

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Matrix Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Shield className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold tracking-tight text-[#ECEEF2]">
                RBAC Permission Matrix
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6]">
                {enforceHierarchy ? 'Cascading' : 'Independent'}
              </span>
            </div>
            <p className="font-mono text-[10px] text-[#636875]">
              Role-based access controls with policy locks &amp; inherited grants
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setJsonMode((m) => !m)}
            style={
              jsonMode
                ? { borderColor: `${accentColor}66`, color: '#ECEEF2', backgroundColor: '#161922' }
                : undefined
            }
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              jsonMode
                ? 'border-[#3B82F6]/60'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" style={{ color: jsonMode ? accentColor : undefined }} strokeWidth={1.5} />
            <span>JSON Policy</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset policy defaults"
            aria-label="Reset policy defaults"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Search & Group Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D12] px-4 py-2">
        <div className="relative min-w-[180px] flex-1 max-w-xs">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#636875]"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter capabilities..."
            className="h-7 w-full rounded-md border border-[#2A2F40] bg-[#161922] pl-8 pr-2.5 text-[11.5px] text-[#ECEEF2] placeholder-[#636875] outline-none focus:border-[#3B82F6]"
          />
        </div>

        <div className="inline-flex rounded-md border border-[#2A2F40] bg-[#161922] p-0.5">
          {(['All', 'Workspace', 'Security'] as const).map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(grp)}
              className={`rounded px-2.5 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer ${
                groupFilter === grp
                  ? 'bg-[#232838] text-[#ECEEF2]'
                  : 'text-[#9499A6] hover:text-[#ECEEF2]'
              }`}
            >
              {grp}
            </button>
          ))}
        </div>
      </div>

      {jsonMode ? (
        <div className="bg-[#0A0B0E] p-4">
          <div className="flex items-center justify-between rounded-t-lg border border-b-0 border-[#1E2230] bg-[#0F1117] px-3 py-2">
            <span className="font-mono text-[10.5px] text-[#9499A6]">
              rbac-policy.json · {DEFAULT_CAPABILITIES.length} capabilities
            </span>
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
            >
              {copiedJson ? (
                <>
                  <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                  <span>Copy JSON</span>
                </>
              )}
            </button>
          </div>
          <pre className="max-h-[300px] overflow-auto rounded-b-lg border border-[#1E2230] bg-[#0B0D12] p-3 font-mono text-[11px] leading-relaxed text-[#9499A6]">
            {policyJson}
          </pre>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#1E2230] bg-[#0D0F15]">
                <th className="px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-[#636875]">
                  Capability
                </th>
                {ROLES.map((role) => (
                  <th key={role.id} className="w-[88px] px-2 py-2.5 text-center">
                    <div className="text-[11.5px] font-semibold text-[#ECEEF2]">{role.label}</div>
                    <div className="font-mono text-[9.5px] tabular-nums text-[#636875]">
                      {roleGrantCounts[role.id]}/{DEFAULT_CAPABILITIES.length}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2230]/80">
              {filteredCapabilities.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-[12px] text-[#636875]"
                  >
                    No capabilities match "{searchQuery}".
                  </td>
                </tr>
              ) : (
                filteredCapabilities.map((cap) => {
                  const row = matrix[cap.id];
                  return (
                    <tr
                      key={cap.id}
                      className="transition-colors hover:bg-[#161922]/40"
                    >
                      <td className={`px-4 ${compact ? 'py-2' : 'py-2.5'}`}>
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] font-medium text-[#ECEEF2]">
                            {cap.label}
                          </span>
                          <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[9px] text-[#636875]">
                            {cap.id}
                          </span>
                        </div>
                        {!compact && (
                          <p className="mt-0.5 text-[10.5px] text-[#636875]">
                            {cap.description}
                          </p>
                        )}
                      </td>

                      {ROLES.map((role, roleIdx) => {
                        const checked = Boolean(row?.[role.id]);
                        const locked = Boolean(cap.lockedRoles?.includes(role.id));
                        const inherited = !locked && isInheritedFromLower(cap, roleIdx);

                        return (
                          <td key={role.id} className="px-2 py-2 text-center align-middle">
                            <div className="inline-flex flex-col items-center gap-1">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={checked}
                                aria-label={`${cap.label} for ${role.label}${
                                  locked ? ' (policy locked)' : inherited ? ' (inherited)' : ''
                                }`}
                                disabled={locked}
                                onClick={() => handleToggle(cap, roleIdx)}
                                style={{
                                  backgroundColor: checked ? accentColor : '#161922',
                                  borderColor: checked ? accentColor : '#2A2F40',
                                }}
                                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                                  locked
                                    ? 'cursor-not-allowed opacity-70'
                                    : 'cursor-pointer hover:brightness-110'
                                }`}
                              >
                                <span
                                  className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#ECEEF2] transition-transform ${
                                    checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
                                  }`}
                                >
                                  {locked && (
                                    <Lock
                                      className="h-2 w-2 text-[#0A0B0E]"
                                      strokeWidth={2.2}
                                    />
                                  )}
                                </span>
                              </button>

                              {inherited && (
                                <span
                                  title="Inherited from lower role in hierarchy"
                                  className="inline-flex items-center gap-0.5 font-mono text-[8.5px] text-[#636875]"
                                >
                                  <Lock className="h-2 w-2" strokeWidth={1.8} />
                                  <span>inh</span>
                                </span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
