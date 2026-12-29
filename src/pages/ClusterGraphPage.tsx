import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import { ExternalLink, Minus, Plus, RotateCcw } from 'lucide-react';
import { getOutbreakRecordsSync } from '../services/surveillanceApi';
import { buildKnowledgeGraph } from '../utils/analytics';
import { formatNumber } from '../utils/format';
import { ProvenanceNote, SeverityLabel } from '../components/SeverityTag';
import { GlossaryTooltip } from '../components/Tooltip';
import { EditorialPageHeader } from '../components/EditorialPrimitives';
import type { GraphEdge, GraphNode } from '../types/surveillance';

interface SimNode extends GraphNode, SimulationNodeDatum {}
interface SimLink extends SimulationLinkDatum<SimNode> {
  edge: GraphEdge;
}

const NODE_COLORS: Record<GraphNode['type'], { fill: string; stroke: string; radius: number }> = {
  state: { fill: '#102B3F', stroke: '#102B3F', radius: 13 },
  district: { fill: '#1E4D6B', stroke: '#1E4D6B', radius: 9 },
  disease: { fill: '#247C73', stroke: '#1C635C', radius: 11 },
  outbreak: { fill: '#FFFFFF', stroke: '#C65D3A', radius: 7 },
  institution: { fill: '#7161A8', stroke: '#53438A', radius: 8 },
};

const WIDTH = 880;
const HEIGHT = 560;

export function ClusterGraphPage() {
  const allRecords = getOutbreakRecordsSync();
  const [diseaseFilter, setDiseaseFilter] = useState<string>('Measles');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [maxOutbreaks, setMaxOutbreaks] = useState<number>(36);
  const [includeDerived, setIncludeDerived] = useState<boolean>(true);
  const [includeHypothesized, setIncludeHypothesized] = useState<boolean>(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Zoom & pan state
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const diseaseOptions = useMemo(
    () => [...new Set(allRecords.map(r => r.disease))].sort(),
    [allRecords]
  );
  const stateOptions = useMemo(
    () => [...new Set(allRecords.map(r => r.state))].sort(),
    [allRecords]
  );

  // Deterministic finite-tick d3-force layout inside useMemo (no runaway animation loops)
  const { nodes, links, rawEdges } = useMemo(() => {
    const graph = buildKnowledgeGraph(allRecords, {
      diseaseFilter,
      stateFilter,
      includeDerived,
      includeHypothesized,
      maxOutbreaks,
    });

    const simNodes: SimNode[] = graph.nodes.map((n, idx) => {
      // Seed deterministically on a circle so layout never jumps randomly
      const angle = (idx / Math.max(1, graph.nodes.length)) * Math.PI * 2;
      const r = n.type === 'state' ? 110 : n.type === 'disease' ? 60 : 190;
      return {
        ...n,
        x: WIDTH / 2 + Math.cos(angle) * r,
        y: HEIGHT / 2 + Math.sin(angle) * r,
      };
    });

    const nodeById = new Map(simNodes.map(n => [n.id, n]));
    const simLinks: SimLink[] = graph.edges
      .filter(e => nodeById.has(e.source) && nodeById.has(e.target))
      .map(e => ({
        source: nodeById.get(e.source)!,
        target: nodeById.get(e.target)!,
        edge: e,
      }));

    if (simNodes.length > 0) {
      const sim = forceSimulation<SimNode>(simNodes)
        .force(
          'link',
          forceLink<SimNode, SimLink>(simLinks)
            .id(d => d.id)
            .distance(l => (l.edge.kind === 'confirmed_source' ? 58 : 88))
            .strength(l => (l.edge.kind === 'confirmed_source' ? 0.55 : 0.08))
        )
        .force('charge', forceManyBody<SimNode>().strength(-140))
        .force('center', forceCenter(WIDTH / 2, HEIGHT / 2))
        .force('x', forceX<SimNode>(WIDTH / 2).strength(0.06))
        .force('y', forceY<SimNode>(HEIGHT / 2).strength(0.09))
        .force('collide', forceCollide<SimNode>().radius(d => NODE_COLORS[d.type].radius + 24).iterations(3))
        .stop();

      for (let i = 0; i < 260; i++) sim.tick();
      sim.stop();

      // Auto-fit node bounding box inside canvas padding so outer nodes never stack on edges
      const padX = 76;
      const padTop = 36;
      const padBottom = 46;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const n of simNodes) {
        const nx = n.x ?? WIDTH / 2;
        const ny = n.y ?? HEIGHT / 2;
        if (nx < minX) minX = nx;
        if (nx > maxX) maxX = nx;
        if (ny < minY) minY = ny;
        if (ny > maxY) maxY = ny;
      }
      const spanX = Math.max(1, maxX - minX);
      const spanY = Math.max(1, maxY - minY);
      const availW = WIDTH - padX * 2;
      const availH = HEIGHT - padTop - padBottom;
      const scale = Math.min(1.05, availW / spanX, availH / spanY);
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      for (const n of simNodes) {
        n.x = WIDTH / 2 + ((n.x ?? midX) - midX) * scale;
        n.y = (padTop + HEIGHT - padBottom) / 2 + ((n.y ?? midY) - midY) * scale;
      }
    }

    return { nodes: simNodes, links: simLinks, rawEdges: graph.edges };
  }, [allRecords, diseaseFilter, stateFilter, includeDerived, includeHypothesized, maxOutbreaks]);

  const selectedNode = useMemo(
    () => nodes.find(n => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  // Connected neighbor IDs for highlight dimming
  const connected = useMemo(() => {
    if (!selectedNodeId) return null;
    const set = new Set<string>([selectedNodeId]);
    for (const l of links) {
      const s = (l.source as SimNode).id;
      const t = (l.target as SimNode).id;
      if (s === selectedNodeId || t === selectedNodeId) {
        set.add(s);
        set.add(t);
      }
    }
    return set;
  }, [selectedNodeId, links]);

  const selectedEdges = useMemo(() => {
    if (!selectedNodeId) return [];
    return rawEdges.filter(e => e.source === selectedNodeId || e.target === selectedNodeId);
  }, [selectedNodeId, rawEdges]);

  const edgeCounts = useMemo(() => {
    let confirmed = 0, derived = 0, hypothesized = 0;
    for (const e of rawEdges) {
      if (e.kind === 'confirmed_source') confirmed++;
      else if (e.kind === 'derived_association') derived++;
      else hypothesized++;
    }
    return { confirmed, derived, hypothesized };
  }, [rawEdges]);

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedNodeId(null);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6 lg:py-8">
      <EditorialPageHeader
        index="05"
        kicker="Relational & spatio-temporal linkage"
        title="Cluster identification & knowledge graph"
        description="Solid lines denote confirmed IDSP source hierarchy (State → District → Outbreak → Disease). Dashed and dotted lines denote analytical co-occurrence or unconfirmed spatio-temporal hypotheses — never lab-proven transmission."
        accent="research"
        actions={
          <button
            type="button"
            onClick={handleResetView}
            className="an-btn-secondary min-h-[44px]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset graph view
          </button>
        }
      />

      {/* Controls */}
      <section aria-label="Graph filter controls" className="an-depth-1 mt-5 grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="graph-disease" className="block text-[12px] font-semibold text-[var(--an-ink-muted)]">
            Disease Focus
          </label>
          <select
            id="graph-disease"
            value={diseaseFilter}
            onChange={e => {
              setDiseaseFilter(e.target.value);
              setSelectedNodeId(null);
            }}
            className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] text-[var(--an-ink)]"
          >
            <option value="all">All Diseases (top severity cap)</option>
            {diseaseOptions.map(d => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="graph-state" className="block text-[12px] font-semibold text-[var(--an-ink-muted)]">
            State / UT
          </label>
          <select
            id="graph-state"
            value={stateFilter}
            onChange={e => {
              setStateFilter(e.target.value);
              setSelectedNodeId(null);
            }}
            className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] text-[var(--an-ink)]"
          >
            <option value="all">All States/UTs</option>
            {stateOptions.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="graph-cap" className="block text-[12px] font-semibold text-[var(--an-ink-muted)]">
            Max Outbreaks: <span className="font-mono font-bold text-[var(--an-ink)]">{maxOutbreaks}</span>
          </label>
          <div className="mt-1.5 flex min-h-[44px] items-center rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3">
            <input
              id="graph-cap"
              type="range"
              min={10}
              max={65}
              step={5}
              value={maxOutbreaks}
              onChange={e => setMaxOutbreaks(Number(e.target.value))}
              className="h-6 w-full cursor-pointer accent-[var(--an-brand)]"
            />
          </div>
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 self-end rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--an-ink)] transition-colors hover:border-[var(--an-control-border)]">
          <input
            type="checkbox"
            checked={includeDerived}
            onChange={e => setIncludeDerived(e.target.checked)}
            className="h-4 w-4 shrink-0 accent-[#7161A8]"
          />
          <span>Derived repeat-district links ({edgeCounts.derived})</span>
        </label>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 self-end rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--an-ink)] transition-colors hover:border-[var(--an-control-border)]">
          <input
            type="checkbox"
            checked={includeHypothesized}
            onChange={e => setIncludeHypothesized(e.target.checked)}
            className="h-4 w-4 shrink-0 accent-[#415263]"
          />
          <span>Hypothesized ≤10d links ({edgeCounts.hypothesized})</span>
        </label>
      </section>

      {/* Main Graph + Inspector */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
        <div className="an-depth-1 p-3">
          <div className="relative overflow-hidden rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)]">
            {/* Zoom Controls */}
            <div className="an-depth-3 absolute right-3 top-3 z-10 flex items-center gap-1 rounded-[10px] border-[var(--an-control-border)] bg-[var(--an-surface)]/95 p-1">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom(z => Math.max(0.55, +(z - 0.15).toFixed(2)))}
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[8px] text-[var(--an-ink)] transition-colors hover:bg-[var(--an-sidebar)]"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="px-1.5 font-mono text-[12px] font-semibold tabular-nums text-[var(--an-ink-muted)]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom(z => Math.min(2.2, +(z + 0.15).toFixed(2)))}
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[8px] text-[var(--an-ink)] transition-colors hover:bg-[var(--an-sidebar)]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {nodes.length === 0 ? (
              <div className="flex h-[520px] items-center justify-center px-4 text-center text-sm text-[var(--an-ink-muted)]">
                No outbreaks match this disease and state combination. Try choosing &ldquo;All States/UTs&rdquo;.
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                role="img"
                aria-label="Interactive outbreak cluster knowledge graph"
                className={`h-[520px] w-full select-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                onMouseDown={e => {
                  setDragging({ startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y });
                }}
                onMouseMove={e => {
                  if (!dragging) return;
                  setPan({
                    x: dragging.origX + (e.clientX - dragging.startX),
                    y: dragging.origY + (e.clientY - dragging.startY),
                  });
                }}
                onMouseUp={() => setDragging(null)}
                onMouseLeave={() => setDragging(null)}
              >
                <g transform={`translate(${pan.x} ${pan.y}) translate(${WIDTH / 2} ${HEIGHT / 2}) scale(${zoom}) translate(${-WIDTH / 2} ${-HEIGHT / 2})`}>
                  {/* Edges */}
                  {links.map(l => {
                    const s = l.source as SimNode;
                    const t = l.target as SimNode;
                    const active =
                      !selectedNodeId || s.id === selectedNodeId || t.id === selectedNodeId;
                    const stroke =
                      l.edge.kind === 'confirmed_source'
                        ? '#9DA6AE'
                        : l.edge.kind === 'derived_association'
                          ? '#7161A8'
                          : '#586979';
                    const dash =
                      l.edge.kind === 'confirmed_source'
                        ? undefined
                        : l.edge.kind === 'derived_association'
                          ? '5 4'
                          : '2 4';
                    return (
                      <line
                        key={l.edge.id}
                        x1={s.x ?? 0}
                        y1={s.y ?? 0}
                        x2={t.x ?? 0}
                        y2={t.y ?? 0}
                        stroke={stroke}
                        strokeWidth={l.edge.kind === 'derived_association' ? 1.8 : 1.1}
                        strokeDasharray={dash}
                        opacity={active ? (l.edge.kind === 'confirmed_source' ? 0.65 : 0.9) : 0.14}
                      />
                    );
                  })}

                  {/* Nodes */}
                  {nodes.map(n => {
                    const cfg = NODE_COLORS[n.type];
                    const isSelected = n.id === selectedNodeId;
                    const isDimmed = connected !== null && !connected.has(n.id);
                    const strokeColor =
                      n.type === 'outbreak' && n.metrics.severity === 'critical'
                        ? '#A52A35'
                        : isSelected
                          ? '#102B3F'
                          : cfg.stroke;

                    return (
                      <g
                        key={n.id}
                        transform={`translate(${n.x ?? 0} ${n.y ?? 0})`}
                        opacity={isDimmed ? 0.22 : 1}
                        style={{ cursor: 'pointer' }}
                        onClick={e => {
                          e.stopPropagation();
                          setSelectedNodeId(prev => (prev === n.id ? null : n.id));
                        }}
                      >
                        <circle
                          r={isSelected ? cfg.radius + 3 : cfg.radius}
                          fill={cfg.fill}
                          stroke={strokeColor}
                          strokeWidth={isSelected ? 3 : n.type === 'outbreak' ? 2 : 1.2}
                        />
                        <text
                          y={cfg.radius + 11}
                          textAnchor="middle"
                          fontSize={n.type === 'outbreak' ? 8.5 : 10}
                          fontWeight={n.type === 'state' || n.type === 'disease' || isSelected ? 700 : 500}
                          fill="#14283A"
                          stroke="#F7F6F2"
                          strokeWidth={3.5}
                          strokeLinejoin="round"
                          style={{ paintOrder: 'stroke' }}
                          fontFamily={n.type === 'outbreak' ? 'IBM Plex Mono, monospace' : 'Space Grotesk, sans-serif'}
                        >
                          {n.label.length > 18 ? `${n.label.slice(0, 16)}…` : n.label}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            )}
          </div>

          {/* Graph Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-2 pb-1 text-[12.5px] text-[var(--an-ink)]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="inline-block h-3 w-3 rounded-full bg-[#102B3F]" /> State/UT
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="inline-block h-3 w-3 rounded-full bg-[#1E4D6B]" /> District
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="inline-block h-3 w-3 rounded-full bg-[#247C73]" /> Disease
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="inline-block h-3 w-3 rounded-full border-2 border-[#C65D3A] bg-white" /> Outbreak
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-mono text-[11.5px] text-[var(--an-ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <svg width="22" height="6" aria-hidden="true">
                  <line x1="0" y1="3" x2="22" y2="3" stroke="#9DA6AE" strokeWidth="1.5" />
                </svg>
                Source ({edgeCounts.confirmed})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <svg width="22" height="6" aria-hidden="true">
                  <line x1="0" y1="3" x2="22" y2="3" stroke="#7161A8" strokeWidth="2" strokeDasharray="5 3" />
                </svg>
                Derived ({edgeCounts.derived})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <svg width="22" height="6" aria-hidden="true">
                  <line x1="0" y1="3" x2="22" y2="3" stroke="#586979" strokeWidth="1.5" strokeDasharray="2 3" />
                </svg>
                Hypothesized ({edgeCounts.hypothesized})
              </span>
            </div>
          </div>
        </div>

        {/* Right Inspector */}
        <aside aria-label="Selected graph entity details" className="an-depth-1 flex flex-col gap-4 p-5">
          {selectedNode ? (
            <>
              <div className="border-b border-[var(--an-border-ink)] pb-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <ProvenanceNote
                      kind="observed"
                      text={selectedNode.type.charAt(0).toUpperCase() + selectedNode.type.slice(1)}
                    />
                    <h2 className="mt-1.5 font-editorial text-lg font-bold text-[var(--an-ink)]">
                      {selectedNode.outbreakId ?? selectedNode.label}
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[var(--an-ink-muted)]">{selectedNode.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(null)}
                    className="min-h-[36px] rounded-[8px] px-2.5 text-[12px] font-semibold text-[var(--an-brand)] hover:bg-[var(--an-brand-tint)] hover:underline"
                  >
                    Clear
                  </button>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-center">
                  {selectedNode.metrics.cases !== undefined && (
                    <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] py-2.5">
                      <div className="font-mono text-lg font-bold tabular-nums text-[var(--an-ink)]">
                        {formatNumber(selectedNode.metrics.cases)}
                      </div>
                      <div className="text-[11px] text-[var(--an-ink-muted)]">Reported Cases</div>
                    </div>
                  )}
                  <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] py-2.5">
                    <div
                      className={`font-mono text-lg font-bold tabular-nums ${
                        (selectedNode.metrics.deaths ?? 0) > 0 ? 'text-[var(--an-crimson-ink)]' : 'text-[var(--an-ink)]'
                      }`}
                    >
                      {selectedNode.metrics.deaths ?? 0}
                    </div>
                    <div className="text-[11px] text-[var(--an-ink-muted)]">Deaths</div>
                  </div>
                </div>

                {selectedNode.metrics.severity && (
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-[var(--an-ink-muted)]">Derived Severity:</span>
                    <SeverityLabel tier={selectedNode.metrics.severity} />
                  </div>
                )}

                {selectedNode.outbreakId && (
                  <Link
                    to={`/investigation/${encodeURIComponent(selectedNode.outbreakId)}`}
                    className="an-btn-primary mt-3.5 min-h-[44px] w-full"
                  >
                    Open investigation brief <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>

              <div className="flex-1 overflow-hidden">
                <h3 className="text-[12px] font-semibold text-[var(--an-ink-muted)]">
                  Connected edges ({selectedEdges.length})
                </h3>
                <ul className="mt-2.5 max-h-72 space-y-2 overflow-y-auto pr-1">
                  {selectedEdges.map(edge => (
                    <li
                      key={edge.id}
                      className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--an-ink)]">{edge.label}</span>
                        <ProvenanceNote
                          kind={
                            edge.kind === 'confirmed_source'
                              ? 'observed'
                              : edge.kind === 'derived_association'
                                ? 'derived'
                                : 'illustrative'
                          }
                          text={
                            edge.kind === 'confirmed_source'
                              ? 'Source'
                              : edge.kind === 'derived_association'
                                ? 'Derived'
                                : 'Hypothesis'
                          }
                        />
                      </div>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--an-ink-muted)]">
                        {edge.explanation}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <>
              <div>
                <h2 className="flex items-center gap-1.5 font-editorial text-lg font-bold text-[var(--an-ink)]">
                  Entity Inspector
                  <GlossaryTooltip
                    term="Confirmed vs Hypothesized Edges"
                    definition="Source edges mirror explicit administrative columns in the IDSP PDF. Derived edges link repeat district–disease alerts across weeks. Hypothesized edges flag same-state alerts within 10 days for analyst verification."
                  />
                </h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--an-ink-muted)]">
                  Click any node to isolate its immediate neighborhood and inspect why edges exist. Drag the background to pan.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="font-mono text-xl font-bold tabular-nums text-[var(--an-ink)]">
                    {nodes.length}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[var(--an-ink-muted)]">Nodes rendered</div>
                </div>
                <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="font-mono text-xl font-bold tabular-nums text-[var(--an-ink)]">
                    {rawEdges.length}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[var(--an-ink-muted)]">Total edges</div>
                </div>
              </div>
              <div className="mt-auto rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-sidebar)]/70 p-3.5 text-[12px] leading-relaxed text-[var(--an-ink-muted)]">
                <strong className="text-[var(--an-ink)]">Data boundary:</strong> Hospital names, laboratory referral links, and contact-tracing chains are not modeled as graph nodes because they are reported inconsistently in free-text comments.
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
