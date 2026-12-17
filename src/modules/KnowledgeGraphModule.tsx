import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiClient } from '../api/client.ts';
import { Modal } from '../components/Modal.tsx';
import { VerificationLabel } from '../components/StatusText.tsx';
import { getTranslations } from '../shared/i18n.ts';
import {
  RELATIONSHIP_TYPES,
  VERIFICATION_STATUSES,
  type EntityRecord,
  type Language,
  type RelationshipRecord,
  type RelationshipType,
  type VerificationStatus,
} from '../shared/types.ts';

interface KnowledgeGraphModuleProps {
  lang: Language;
  onDataChanged: () => void;
}

export function KnowledgeGraphModule({ lang, onDataChanged }: KnowledgeGraphModuleProps) {
  const t = getTranslations(lang);
  const [entities, setEntities] = useState<EntityRecord[]>([]);
  const [relationships, setRelationships] = useState<RelationshipRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [relTypeFilter, setRelTypeFilter] = useState<string>('ALL');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'VISUAL' | 'TABLE'>('VISUAL');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    sourceEntityId: '',
    targetEntityId: '',
    relationshipType: 'PARTNERS_WITH' as RelationshipType,
    description: '',
    confidenceNote: '',
    verificationStatus: 'UNVERIFIED' as VerificationStatus,
  });

  const loadGraph = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ents, rels] = await Promise.all([
        apiClient.listEntities(),
        apiClient.listRelationships({ relationshipType: relTypeFilter }),
      ]);
      setEntities(ents);
      setRelationships(rels);
      if (ents.length >= 2 && !form.sourceEntityId) {
        setForm((prev) => ({
          ...prev,
          sourceEntityId: ents[0].id,
          targetEntityId: ents[1].id,
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorLoading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadGraph();
  }, [relTypeFilter]);

  const displayedRelationships = useMemo(() => {
    if (!selectedNodeId) return relationships;
    return relationships.filter(
      (r) => r.sourceEntityId === selectedNodeId || r.targetEntityId === selectedNodeId
    );
  }, [relationships, selectedNodeId]);

  // Compute deterministic circular coordinates for the SVG knowledge graph
  const graphLayout = useMemo(() => {
    const activeEntityIds = new Set<string>();
    displayedRelationships.forEach((r) => {
      activeEntityIds.add(r.sourceEntityId);
      activeEntityIds.add(r.targetEntityId);
    });
    const nodes =
      activeEntityIds.size > 0
        ? entities.filter((e) => activeEntityIds.has(e.id))
        : entities.slice(0, 10);

    const cx = 420;
    const cy = 220;
    const rx = 300;
    const ry = 155;

    const positioned = nodes.map((node, index) => {
      const angle = (index / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
      return {
        ...node,
        x: Math.round(cx + rx * Math.cos(angle)),
        y: Math.round(cy + ry * Math.sin(angle)),
      };
    });

    const nodeMap = new Map(positioned.map((n) => [n.id, n]));
    return { positioned, nodeMap };
  }, [entities, displayedRelationships]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.createRelationship(form);
      setModalOpen(false);
      await loadGraph();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create relationship');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiClient.deleteRelationship(id);
      await loadGraph();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100">
            {t.graph.title}
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">{t.graph.subtitle}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 rounded-md border border-slate-800 bg-[#0B1221] p-1">
            <button
              type="button"
              onClick={() => setViewMode('VISUAL')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'VISUAL' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {t.graph.viewVisual}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('TABLE')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'TABLE' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {t.graph.viewTable}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>{t.graph.addRelationship}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800/90 bg-[#0B1221] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={relTypeFilter}
            onChange={(e) => setRelTypeFilter(e.target.value)}
            aria-label={t.graph.relationshipType}
            className="rounded-md border border-slate-800 bg-[#060B16] px-3 py-1.5 text-sm text-slate-200 focus:border-cyan-500/60 focus:outline-none"
          >
            <option value="ALL">
              {t.graph.relationshipType}: {t.common.filterAll}
            </option>
            {RELATIONSHIP_TYPES.map((rt) => (
              <option key={rt} value={rt}>
                {rt}
              </option>
            ))}
          </select>

          {selectedNodeId && (
            <button
              type="button"
              onClick={() => setSelectedNodeId(null)}
              className="text-xs text-cyan-400 hover:text-cyan-300 underline"
            >
              Reset node filter ({selectedNodeId})
            </button>
          )}
        </div>

        <div className="font-mono text-xs text-slate-400 tabular-nums">
          {graphLayout.positioned.length} nodes · {displayedRelationships.length} edges
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Visual SVG Graph */}
      {viewMode === 'VISUAL' && (
        <div className="rounded-lg border border-slate-800/90 bg-[#080F1E] p-4 overflow-x-auto">
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-400">{t.common.loading}</div>
          ) : (
            <svg
              viewBox="0 0 840 440"
              className="w-full min-w-[640px] h-auto select-none"
              role="img"
              aria-label="Knowledge graph topology"
            >
              <defs>
                <marker
                  id="arrow-cyan"
                  viewBox="0 0 10 10"
                  refX="22"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" opacity="0.7" />
                </marker>
              </defs>

              {/* Edges */}
              {displayedRelationships.map((rel) => {
                const src = graphLayout.nodeMap.get(rel.sourceEntityId);
                const tgt = graphLayout.nodeMap.get(rel.targetEntityId);
                if (!src || !tgt) return null;
                const midX = (src.x + tgt.x) / 2;
                const midY = (src.y + tgt.y) / 2;
                return (
                  <g key={rel.id}>
                    <line
                      x1={src.x}
                      y1={src.y}
                      x2={tgt.x}
                      y2={tgt.y}
                      stroke="#38bdf8"
                      strokeOpacity="0.45"
                      strokeWidth="1.5"
                      markerEnd="url(#arrow-cyan)"
                    />
                    <rect
                      x={midX - 42}
                      y={midY - 9}
                      width="84"
                      height="18"
                      rx="3"
                      fill="#0B1221"
                      stroke="#1e293b"
                    />
                    <text
                      x={midX}
                      y={midY + 3}
                      textAnchor="middle"
                      fill="#67e8f9"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {rel.relationshipType}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {graphLayout.positioned.map((node) => {
                const isSelected = selectedNodeId === node.id;
                return (
                  <g
                    key={node.id}
                    onClick={() =>
                      setSelectedNodeId((prev) => (prev === node.id ? null : node.id))
                    }
                    className="cursor-pointer"
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isSelected ? 19 : 15}
                      fill={isSelected ? '#0284c7' : '#0f172a'}
                      stroke={isSelected ? '#22d3ee' : '#3b82f6'}
                      strokeWidth={isSelected ? '2.5' : '1.5'}
                    />
                    <text
                      x={node.x}
                      y={node.y + 3}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.entityType.slice(0, 3)}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 30}
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize="11"
                      fontFamily="DM Sans, sans-serif"
                    >
                      {node.name.length > 26 ? `${node.name.slice(0, 24)}…` : node.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      )}

      {/* Relationship Table (always visible below graph or full view in TABLE mode) */}
      <div className="overflow-hidden rounded-lg border border-slate-800/90 bg-[#0B1221]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">ID</th>
                <th className="px-4 py-3 font-medium">{t.graph.sourceEntity}</th>
                <th className="px-4 py-3 font-medium">{t.graph.relationshipType}</th>
                <th className="px-4 py-3 font-medium">{t.graph.targetEntity}</th>
                <th className="px-4 py-3 font-medium">{t.common.verification}</th>
                <th className="px-5 py-3 font-medium text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {displayedRelationships.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.empty}
                  </td>
                </tr>
              ) : (
                displayedRelationships.map((rel) => (
                  <tr key={rel.id} className="hover:bg-slate-800/35">
                    <td className="px-5 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {rel.id}
                    </td>
                    <td className="px-4 py-3 text-slate-200">
                      <div className="font-medium">{rel.sourceEntityName}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {rel.sourceEntityId}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-cyan-400 whitespace-nowrap">
                      {rel.relationshipType}
                    </td>
                    <td className="px-4 py-3 text-slate-200">
                      <div className="font-medium">{rel.targetEntityName}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {rel.targetEntityId}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <VerificationLabel
                        status={rel.verificationStatus}
                        label={t.enums.VERIFICATION[rel.verificationStatus]}
                      />
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleDelete(rel.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                        aria-label={t.common.delete}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Relationship Modal */}
      <Modal
        open={modalOpen}
        title={t.graph.addRelationship}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.graph.sourceEntity}
              </label>
              <select
                value={form.sourceEntityId}
                onChange={(e) => setForm({ ...form, sourceEntityId: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              >
                {entities.map((ent) => (
                  <option key={ent.id} value={ent.id}>
                    {ent.name} ({ent.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.graph.targetEntity}
              </label>
              <select
                value={form.targetEntityId}
                onChange={(e) => setForm({ ...form, targetEntityId: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              >
                {entities.map((ent) => (
                  <option key={ent.id} value={ent.id}>
                    {ent.name} ({ent.id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.graph.relationshipType}
              </label>
              <select
                value={form.relationshipType}
                onChange={(e) =>
                  setForm({ ...form, relationshipType: e.target.value as RelationshipType })
                }
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              >
                {RELATIONSHIP_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.common.verification}
              </label>
              <select
                value={form.verificationStatus}
                onChange={(e) =>
                  setForm({ ...form, verificationStatus: e.target.value as VerificationStatus })
                }
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              >
                {VERIFICATION_STATUSES.map((vs) => (
                  <option key={vs} value={vs}>
                    {t.enums.VERIFICATION[vs]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {t.common.description}
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {t.graph.confidenceNote}
            </label>
            <input
              type="text"
              value={form.confidenceNote}
              onChange={(e) => setForm({ ...form, confidenceNote: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-md border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
