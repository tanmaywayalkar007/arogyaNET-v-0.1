import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import L from 'leaflet';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Info,
  Layers,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  fetchIndiaDistrictsGeoJson,
  fetchIndiaStatesGeoJson,
  getDistrictCentroids,
  getOutbreakRecordsSync,
  getWeeklySummaries,
} from '../services/surveillanceApi';
import {
  CHOROPLETH_SCALE,
  canonicalGeoState,
  formatIsoDateIST,
  formatNumber,
  getChoroplethColor,
  normalizeGeoName,
} from '../utils/format';
import {
  getWeek26CountForDistrict,
  lookupMaharashtraDistrict,
} from '../services/researchDataService';
import {
  buildEcosystemHref,
  compareRegions,
  computePeriodComparison,
  getAllAtlasLayerProvenance,
} from '../services/provenanceService';
import { DataStatusBadge } from '../components/DataStatusBadge';
import { ProvenanceNote, SeverityLabel } from '../components/SeverityTag';
import { GlossaryTooltip } from '../components/Tooltip';
import { EditorialPageHeader, LegendItem } from '../components/EditorialPrimitives';
import { DepthStage, ScrollReveal } from '../components/MotionPrimitives';
import type { EnrichedOutbreakRecord, MapMetric } from '../types/surveillance';

type BoundaryLevel = 'states' | 'districts';

interface RegionAggregate {
  key: string;
  name: string;
  stateName: string;
  outbreaks: number;
  cases: number;
  deaths: number;
  avgSeverity: number;
  records: EnrichedOutbreakRecord[];
}

const METRIC_OPTIONS: {
  id: MapMetric;
  label: string;
  enabled: boolean;
  reason?: string;
}[] = [
  { id: 'outbreaks', label: 'Outbreak Count (Observed)', enabled: true },
  { id: 'cases', label: 'Reported Cases (Observed)', enabled: true },
  { id: 'deaths', label: 'Reported Deaths (Observed)', enabled: true },
  { id: 'severity_index', label: 'Mean Severity Index (Derived)', enabled: true },
  {
    id: 'incidence_100k',
    label: 'Syndromic Incidence / 100k (Unavailable)',
    enabled: false,
    reason: 'District population denominators are absent from the 2026 IDSP PDF.',
  },
  {
    id: 'admissions',
    label: 'Hospital Admissions (Unavailable)',
    enabled: false,
    reason: 'Inpatient admissions counts are not reported consistently in the source PDF.',
  },
  {
    id: 'completeness',
    label: 'Reporting Completeness % (Unavailable)',
    enabled: false,
    reason: 'Requires total expected reporting facility rosters per district.',
  },
];

export function RiskMapPage() {
  const allRecords = getOutbreakRecordsSync();
  const weeklySummaries = getWeeklySummaries();
  const centroids = getDistrictCentroids();
  const [searchParams, setSearchParams] = useSearchParams();

  const [level, setLevel] = useState<BoundaryLevel>(() =>
    searchParams.get('district') ? 'districts' : 'states'
  );
  const [metric, setMetric] = useState<MapMetric>('cases');
  const [weekFilter, setWeekFilter] = useState<string>('all');
  const [diseaseFilter, setDiseaseFilter] = useState<string>(() => searchParams.get('disease') || 'all');
  const [showMarkers, setShowMarkers] = useState<boolean>(true);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [selectedFeatureInfo, setSelectedFeatureInfo] = useState<{ label: string; stateLabel: string } | null>(null);
  const [geoQuery, setGeoQuery] = useState<string>('');
  const [geoDropdownOpen, setGeoDropdownOpen] = useState<boolean>(false);
  const [infoOpen, setInfoOpen] = useState<boolean>(false);
  const [compareOpen, setCompareOpen] = useState<boolean>(false);
  const [filtersExpanded, setFiltersExpanded] = useState<boolean>(true);
  const [compareA, setCompareA] = useState<string>('Maharashtra::Nagpur');
  const [compareB, setCompareB] = useState<string>('Maharashtra::Satara');
  const [focusStateName, setFocusStateName] = useState<string | null>(() =>
    searchParams.get('state') || (searchParams.get('focus') === 'maharashtra' ? 'Maharashtra' : null)
  );

  const [statesGeo, setStatesGeo] = useState<GeoJSON.FeatureCollection | null>(null);
  const [districtsGeo, setDistrictsGeo] = useState<GeoJSON.FeatureCollection | null>(null);
  const [geoLoading, setGeoLoading] = useState<boolean>(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [tileErrorCount, setTileErrorCount] = useState<number>(0);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const diseaseOptions = useMemo(
    () => [...new Set(allRecords.map(r => r.disease))].sort(),
    [allRecords]
  );

  // Filtered outbreak records
  const filteredRecords = useMemo(() => {
    return allRecords.filter(r => {
      if (weekFilter !== 'all' && String(r.weekNumber) !== weekFilter) return false;
      if (diseaseFilter !== 'all' && r.disease !== diseaseFilter) return false;
      return true;
    });
  }, [allRecords, weekFilter, diseaseFilter]);

  // Build district-name lookup via centroids file so GeoJSON district names match source names
  const districtGeoToCanonical = useMemo(() => {
    const map = new Map<string, string>();
    for (const [key, c] of Object.entries(centroids)) {
      const [srcState, srcDist] = key.split('::');
      const gKey = `${canonicalGeoState(c.geoState)}::${normalizeGeoName(c.geoDistrict)}`;
      map.set(gKey, `${canonicalGeoState(srcState)}::${normalizeGeoName(srcDist)}`);
      map.set(`${canonicalGeoState(srcState)}::${normalizeGeoName(srcDist)}`, `${canonicalGeoState(srcState)}::${normalizeGeoName(srcDist)}`);
    }
    // Simplified GeoJSON ships Delhi as one merged polygon rather than 11 reorganized districts.
    map.set('delhi::delhi', 'delhi::southeast');
    return map;
  }, [centroids]);

  // Aggregate by state or district
  const aggregates = useMemo(() => {
    const map = new Map<string, RegionAggregate>();
    for (const r of filteredRecords) {
      const key =
        level === 'states'
          ? canonicalGeoState(r.state)
          : `${canonicalGeoState(r.state)}::${normalizeGeoName(r.district)}`;
      const existing = map.get(key);
      if (existing) {
        existing.outbreaks += 1;
        existing.cases += r.cases ?? 0;
        existing.deaths += r.deaths ?? 0;
        existing.records.push(r);
      } else {
        map.set(key, {
          key,
          name: level === 'states' ? r.state : r.district,
          stateName: r.state,
          outbreaks: 1,
          cases: r.cases ?? 0,
          deaths: r.deaths ?? 0,
          avgSeverity: r.severityScore,
          records: [r],
        });
      }
    }
    for (const agg of map.values()) {
      agg.avgSeverity =
        agg.records.reduce((s, x) => s + x.severityScore, 0) / agg.records.length;
    }
    return map;
  }, [filteredRecords, level]);

  const metricValue = (agg: RegionAggregate | undefined): number => {
    if (!agg) return 0;
    if (metric === 'outbreaks') return agg.outbreaks;
    if (metric === 'cases') return agg.cases;
    if (metric === 'deaths') return agg.deaths;
    if (metric === 'severity_index') return Math.round(agg.avgSeverity);
    return 0;
  };

  const maxMetricVal = useMemo(() => {
    let max = 0;
    for (const agg of aggregates.values()) {
      const v = metricValue(agg);
      if (v > max) max = v;
    }
    return max;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aggregates, metric]);

  // Lazy-load GeoJSON boundary assets
  useEffect(() => {
    let cancelled = false;
    if (level === 'states' && !statesGeo) {
      setGeoLoading(true);
      setGeoError(null);
      fetchIndiaStatesGeoJson()
        .then(data => {
          if (!cancelled) setStatesGeo(data);
        })
        .catch(err => {
          if (!cancelled) setGeoError(err instanceof Error ? err.message : 'Could not load state map.');
        })
        .finally(() => {
          if (!cancelled) setGeoLoading(false);
        });
    } else if (level === 'districts' && !districtsGeo) {
      setGeoLoading(true);
      setGeoError(null);
      fetchIndiaDistrictsGeoJson()
        .then(data => {
          if (!cancelled) setDistrictsGeo(data);
        })
        .catch(err => {
          if (!cancelled) setGeoError(err instanceof Error ? err.message : 'Could not load district map.');
        })
        .finally(() => {
          if (!cancelled) setGeoLoading(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [level, statesGeo, districtsGeo]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [22.5, 79.0],
      zoom: 5,
      minZoom: 4,
      maxZoom: 11,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    // Dedicated panes guarantee centroid markers never render behind reloaded district polygons.
    const choroplethPane = map.createPane('choroplethPane');
    choroplethPane.style.zIndex = '350';
    const markersPane = map.createPane('markersPane');
    markersPane.style.zIndex = '450';

    const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    });
    tileLayer.on('tileerror', () => {
      setTileErrorCount(c => c + 1);
    });
    tileLayer.addTo(map);

    // Inject SVG diagonal hatch pattern inside the choropleth pane SVG defs for zero-report regions
    const ensureHatchPattern = () => {
      const svg = map.getPane('choroplethPane')?.querySelector('svg');
      if (!svg || svg.querySelector('#aarogynet-hatch')) return;
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      const pattern = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
      pattern.setAttribute('id', 'aarogynet-hatch');
      pattern.setAttribute('width', '8');
      pattern.setAttribute('height', '8');
      pattern.setAttribute('patternUnits', 'userSpaceOnUse');
      pattern.setAttribute('patternTransform', 'rotate(45)');

      const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg.setAttribute('width', '8');
      bg.setAttribute('height', '8');
      bg.setAttribute('fill', '#F4F1EB');

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', '0');
      line.setAttribute('y1', '0');
      line.setAttribute('x2', '0');
      line.setAttribute('y2', '8');
      line.setAttribute('stroke', '#CFC8BC');
      line.setAttribute('stroke-width', '1.5');

      pattern.appendChild(bg);
      pattern.appendChild(line);
      defs.appendChild(pattern);
      svg.insertBefore(defs, svg.firstChild);
    };

    map.on('layeradd', ensureHatchPattern);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(mapContainerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      geoLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Re-render choropleth layer when data, level, metric, or selection changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeGeo = level === 'states' ? statesGeo : districtsGeo;
    if (geoLayerRef.current) {
      map.removeLayer(geoLayerRef.current);
      geoLayerRef.current = null;
    }

    if (!activeGeo) return;

    const getKeyForFeature = (feat: GeoJSON.Feature): { key: string; label: string; stateLabel: string } => {
      const props = (feat.properties || {}) as Record<string, string>;
      if (level === 'states') {
        const stRaw = props.STNAME_SH || props.STNAME || 'Unknown';
        return {
          key: canonicalGeoState(props.STNAME || stRaw),
          label: stRaw,
          stateLabel: stRaw,
        };
      }
      const rawDist = (props.district || '').trim();
      const stRaw = props.st_nm || '';
      const distRaw = rawDist || (stRaw ? `Unlabeled border polygon (${stRaw})` : 'Unlabeled border polygon');
      const rawKey = `${canonicalGeoState(stRaw)}::${normalizeGeoName(rawDist || 'unlabeled_enclave')}`;
      const mapped = rawDist ? (districtGeoToCanonical.get(rawKey) || rawKey) : rawKey;
      return {
        key: mapped,
        label: distRaw,
        stateLabel: stRaw,
      };
    };

    const layer = L.geoJSON(activeGeo, {
      pane: 'choroplethPane',
      style: feat => {
        if (!feat) return {};
        const { key } = getKeyForFeature(feat);
        const agg = aggregates.get(key);
        const val = metricValue(agg);
        const isSelected = selectedKey === key;

        if (!agg || agg.outbreaks === 0) {
          return {
            fillColor: '#F4F1EB',
            fillOpacity: 0.50,
            color: isSelected ? '#1E4D6B' : '#B5BDC4',
            weight: isSelected ? 2 : 0.6,
            className: 'hatch-region',
          };
        }

        return {
          fillColor: getChoroplethColor(val, maxMetricVal),
          fillOpacity: 0.88,
          color: isSelected ? '#102B3F' : '#5E6872',
          weight: isSelected ? 2.4 : level === 'states' ? 1 : 0.65,
        };
      },
      onEachFeature: (feat, lyr) => {
        const info = getKeyForFeature(feat);
        const agg = aggregates.get(info.key);
        const val = metricValue(agg);

        const tooltipHtml =
          agg && agg.outbreaks > 0
            ? `<div style="min-width:168px">
                <div style="font-weight:700;color:#14283A">${agg.name}</div>
                <div style="font-size:11px;color:#415263;margin-bottom:4px">${level === 'districts' ? agg.stateName : 'State / UT'}</div>
                <div style="font-family:IBM Plex Mono,monospace;font-size:11px;font-weight:600;color:#1E4D6B">${metric === 'cases' ? `${formatNumber(val)} cases` : metric === 'deaths' ? `${formatNumber(val)} deaths` : metric === 'outbreaks' ? `${val} outbreaks` : `Severity ${val}/100`}</div>
                <div style="font-size:11px;color:#415263">${agg.outbreaks} alerts · ${formatNumber(agg.cases)} cases · ${agg.deaths} deaths</div>
              </div>`
            : `<div>
                <div style="font-weight:700;color:#14283A">${info.label}</div>
                <div style="font-size:11px;color:#415263">No reported outbreaks in current filter.<br/><em>Do not interpret as low risk.</em></div>
              </div>`;

        lyr.bindTooltip(tooltipHtml, { sticky: true });

        // Apply SVG hatch fill to zero-report polygons
        lyr.on('add', () => {
          if (!agg || agg.outbreaks === 0) {
            const pathEl = (lyr as L.Path).getElement?.();
            if (pathEl) pathEl.setAttribute('fill', 'url(#aarogynet-hatch)');
          }
        });

        lyr.on('click', () => {
          setSelectedKey(info.key);
          setSelectedFeatureInfo({ label: info.label, stateLabel: info.stateLabel });
        });
      },
    }).addTo(map);

    // Ensure hatch pattern applied immediately on the choropleth pane SVG
    const svg = map.getPane('choroplethPane')?.querySelector('svg');
    if (svg && !svg.querySelector('#aarogynet-hatch')) {
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      const pattern = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
      pattern.setAttribute('id', 'aarogynet-hatch');
      pattern.setAttribute('width', '8');
      pattern.setAttribute('height', '8');
      pattern.setAttribute('patternUnits', 'userSpaceOnUse');
      pattern.setAttribute('patternTransform', 'rotate(45)');
      const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg.setAttribute('width', '8');
      bg.setAttribute('height', '8');
      bg.setAttribute('fill', '#F4F1EB');
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', '0');
      line.setAttribute('y1', '0');
      line.setAttribute('x2', '0');
      line.setAttribute('y2', '8');
      line.setAttribute('stroke', '#CFC8BC');
      line.setAttribute('stroke-width', '1.5');
      pattern.appendChild(bg);
      pattern.appendChild(line);
      defs.appendChild(pattern);
      svg.insertBefore(defs, svg.firstChild);
    }
    layer.eachLayer(lyr => {
      const pathEl = (lyr as L.Path).getElement?.();
      if (pathEl && pathEl.classList.contains('hatch-region')) {
        pathEl.setAttribute('fill', 'url(#aarogynet-hatch)');
      }
    });

    geoLayerRef.current = layer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statesGeo, districtsGeo, level, aggregates, metric, maxMetricVal, selectedKey, districtGeoToCanonical]);

  // Proportional centroid markers for outbreaks
  useEffect(() => {
    const group = markersLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showMarkers) return;

    // Group by centroid coordinate so overlapping alerts show combined circle
    const byCoord = new Map<string, { lat: number; lng: number; records: EnrichedOutbreakRecord[] }>();
    for (const r of filteredRecords) {
      if (r.lat === null || r.lng === null) continue;
      const k = `${r.state}::${r.district}`;
      const cur = byCoord.get(k);
      if (cur) cur.records.push(r);
      else byCoord.set(k, { lat: r.lat, lng: r.lng, records: [r] });
    }

    for (const entry of byCoord.values()) {
      const totalCases = entry.records.reduce((s, r) => s + (r.cases ?? 0), 0);
      const totalDeaths = entry.records.reduce((s, r) => s + (r.deaths ?? 0), 0);
      const hasCritical = entry.records.some(r => r.severity === 'critical');
      const radius = Math.min(18, Math.max(4, Math.sqrt(Math.max(1, totalCases)) * 0.72));
      const first = entry.records[0];

      const marker = L.circleMarker([entry.lat, entry.lng], {
        pane: 'markersPane',
        radius,
        fillColor: totalDeaths > 0 ? '#881C24' : hasCritical ? '#9A3412' : '#1E4D6B',
        fillOpacity: 0.86,
        color: '#FFFFFF',
        weight: 1.4,
      });

      marker.bindPopup(
        `<div style="min-width:190px">
          <div style="font-weight:700;color:#14283A">${first.district}, ${first.state}</div>
          <div style="font-size:11px;color:#415263;margin:2px 0 6px">${entry.records.length} alert(s) · ${formatNumber(totalCases)} cases · ${totalDeaths} deaths</div>
          <div style="font-size:11px;color:#415263">Top: ${first.disease} (${first.id})</div>
          <div style="font-size:10px;color:#586979;margin-top:4px">District centroid — not household location.</div>
        </div>`
      );
      marker.on('click', () => {
        setSelectedKey(
          level === 'states'
            ? canonicalGeoState(first.state)
            : `${canonicalGeoState(first.state)}::${normalizeGeoName(first.district)}`
        );
      });
      marker.addTo(group);
    }
  }, [filteredRecords, showMarkers, level]);

  const selectedAggregate = selectedKey ? aggregates.get(selectedKey) : undefined;

  const selectedWeeklyTrend = useMemo(() => {
    if (!selectedAggregate) return [];
    return [1, 2, 3, 4, 5, 6, 7, 8].map(wk => {
      const sub = selectedAggregate.records.filter(r => r.weekNumber === wk);
      return {
        label: `W${wk}`,
        cases: sub.reduce((s, r) => s + (r.cases ?? 0), 0),
        alerts: sub.length,
      };
    });
  }, [selectedAggregate]);

  const topRegions = useMemo(() => {
    return [...aggregates.values()]
      .sort((a, b) => metricValue(b) - metricValue(a))
      .slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aggregates, metric]);

  const locationIndex = useMemo(() => {
    const states = [...new Set(allRecords.map(r => r.state))].sort().map(state => ({
      type: 'state' as const,
      label: state,
      sublabel: 'State / UT',
      state,
      key: canonicalGeoState(state),
    }));
    const seenDist = new Set<string>();
    const districts: {
      type: 'district';
      label: string;
      sublabel: string;
      state: string;
      district: string;
      key: string;
    }[] = [];
    for (const r of allRecords) {
      const k = `${canonicalGeoState(r.state)}::${normalizeGeoName(r.district)}`;
      if (seenDist.has(k)) continue;
      seenDist.add(k);
      districts.push({
        type: 'district',
        label: r.district,
        sublabel: r.state,
        state: r.state,
        district: r.district,
        key: k,
      });
    }
    districts.sort((a, b) => a.label.localeCompare(b.label));
    return [...states, ...districts];
  }, [allRecords]);

  const geoSuggestions = useMemo(() => {
    const q = geoQuery.trim().toLowerCase();
    if (!q) return locationIndex.slice(0, 8);
    return locationIndex
      .filter(item => `${item.label} ${item.sublabel}`.toLowerCase().includes(q))
      .slice(0, 10);
  }, [geoQuery, locationIndex]);

  const zoomToKey = (targetLevel: BoundaryLevel, key: string, stateName?: string) => {
    const map = mapRef.current;
    if (!map) return;

    if (targetLevel === 'states' && statesGeo) {
      const feat = statesGeo.features.find(f => {
        const props = (f.properties || {}) as Record<string, string>;
        return canonicalGeoState(props.STNAME || props.STNAME_SH || '') === key;
      });
      if (feat) {
        const bounds = L.geoJSON(feat).getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [28, 28], maxZoom: 7 });
          return;
        }
      }
    }

    if (targetLevel === 'districts' && districtsGeo) {
      const feat = districtsGeo.features.find(f => {
        const props = (f.properties || {}) as Record<string, string>;
        const rawKey = `${canonicalGeoState(props.st_nm || '')}::${normalizeGeoName(props.district || '')}`;
        const mapped = districtGeoToCanonical.get(rawKey) || rawKey;
        return mapped === key;
      });
      if (feat) {
        const bounds = L.geoJSON(feat).getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [36, 36], maxZoom: 9 });
          return;
        }
      }
    }

    // Fallback to matching centroid point(s)
    const pts = allRecords
      .filter(r =>
        targetLevel === 'states'
          ? canonicalGeoState(r.state) === key
          : `${canonicalGeoState(r.state)}::${normalizeGeoName(r.district)}` === key
      )
      .filter(r => r.lat !== null && r.lng !== null)
      .map(r => [r.lat as number, r.lng as number] as [number, number]);
    if (pts.length === 1) {
      map.setView(pts[0], targetLevel === 'districts' ? 8 : 6);
    } else if (pts.length > 1) {
      map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: targetLevel === 'districts' ? 8 : 7 });
    } else if (stateName && statesGeo) {
      zoomToKey('states', canonicalGeoState(stateName));
    }
  };

  // Sync URL ?state=...&district=...&focus=maharashtra deep links
  useEffect(() => {
    const stParam = searchParams.get('state');
    const distParam = searchParams.get('district');
    const focusParam = searchParams.get('focus');
    if (focusParam === 'maharashtra' && !stParam && !distParam) {
      setLevel('districts');
      setFocusStateName('Maharashtra');
      setSelectedKey(null);
      setSelectedFeatureInfo(null);
      if (districtsGeo && mapRef.current) {
        const mhFeatures = districtsGeo.features.filter(
          f => canonicalGeoState(((f.properties || {}) as Record<string, string>).st_nm || '') === 'maharashtra'
        );
        if (mhFeatures.length > 0) {
          const b = L.geoJSON({ type: 'FeatureCollection', features: mhFeatures } as GeoJSON.FeatureCollection).getBounds();
          if (b.isValid()) {
            mapRef.current.fitBounds(b, { padding: [26, 26], maxZoom: 7 });
            return;
          }
        }
      }
      mapRef.current?.fitBounds([[15.6, 72.6], [22.1, 80.9]], { padding: [24, 24] });
      return;
    }
    if (!stParam && !distParam) return;
    if (distParam && stParam) {
      const k = `${canonicalGeoState(stParam)}::${normalizeGeoName(distParam)}`;
      setLevel('districts');
      setFocusStateName(stParam);
      setSelectedKey(k);
      window.setTimeout(() => zoomToKey('districts', k, stParam), 180);
    } else if (stParam) {
      const k = canonicalGeoState(stParam);
      setLevel('states');
      setFocusStateName(stParam);
      setSelectedKey(k);
      window.setTimeout(() => zoomToKey('states', k, stParam), 180);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, statesGeo, districtsGeo]);

  const handleResetView = () => {
    mapRef.current?.setView([22.5, 79.0], 5);
    setSelectedKey(null);
    setSelectedFeatureInfo(null);
    setFocusStateName(null);
    setGeoQuery('');
    setSearchParams({}, { replace: true });
  };

  const handleFocusMaharashtra = () => {
    setLevel('districts');
    setFocusStateName('Maharashtra');
    setSelectedKey(null);
    setSelectedFeatureInfo(null);
    setSearchParams({ focus: 'maharashtra' }, { replace: true });
    if (districtsGeo && mapRef.current) {
      const mhFeatures = districtsGeo.features.filter(
        f => canonicalGeoState(((f.properties || {}) as Record<string, string>).st_nm || '') === 'maharashtra'
      );
      if (mhFeatures.length > 0) {
        const b = L.geoJSON({ type: 'FeatureCollection', features: mhFeatures } as GeoJSON.FeatureCollection).getBounds();
        if (b.isValid()) {
          mapRef.current.fitBounds(b, { padding: [26, 26], maxZoom: 7 });
          return;
        }
      }
    }
    mapRef.current?.fitBounds([[15.6, 72.6], [22.1, 80.9]], { padding: [24, 24] });
  };

  const selectedMhDistrictContext = useMemo(() => {
    if (level !== 'districts') return null;
    const candidateName = selectedAggregate?.stateName === 'Maharashtra'
      ? selectedAggregate.name
      : selectedFeatureInfo && canonicalGeoState(selectedFeatureInfo.stateLabel) === 'maharashtra'
        ? selectedFeatureInfo.label
        : null;
    if (!candidateName) return null;
    const meta = lookupMaharashtraDistrict(candidateName);
    const w26 = getWeek26CountForDistrict(candidateName);
    return { name: candidateName, meta, w26 };
  }, [level, selectedAggregate, selectedFeatureInfo]);

  const atlasLayerProvenance = useMemo(() => getAllAtlasLayerProvenance(), []);

  const districtChoices = useMemo(() => {
    const map = new Map<string, { state: string; district: string; label: string }>();
    for (const r of allRecords) {
      const k = `${r.state}::${r.district}`;
      if (!map.has(k)) {
        map.set(k, { state: r.state, district: r.district, label: `${r.district} (${r.state})` });
      }
    }
    return Array.from(map.entries())
      .map(([key, v]) => ({ key, ...v }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [allRecords]);

  const activePeriodComparison = useMemo(() => {
    const st = selectedAggregate
      ? selectedAggregate.stateName
      : selectedFeatureInfo
        ? selectedFeatureInfo.stateLabel
        : focusStateName;
    const dist =
      level === 'districts' && selectedAggregate ? selectedAggregate.name : null;
    return computePeriodComparison(
      allRecords,
      st || null,
      dist,
      diseaseFilter !== 'all' ? diseaseFilter : null
    );
  }, [allRecords, selectedAggregate, selectedFeatureInfo, focusStateName, level, diseaseFilter]);

  const districtComparison = useMemo(() => {
    const [stateA, distA] = compareA.split('::');
    const [stateB, distB] = compareB.split('::');
    if (!stateA || !distA || !stateB || !distB) return null;
    return compareRegions(
      allRecords,
      { state: stateA, district: distA },
      { state: stateB, district: distB }
    );
  }, [allRecords, compareA, compareB]);

  const quickDiseases = [
    { id: 'all', label: 'All Alerts' },
    { id: 'Acute Diarrhoeal Disease', label: 'Diarrhoeal (ADD)' },
    { id: 'Suspected Food Poisoning', label: 'Food Poisoning' },
    { id: 'Measles', label: 'Measles' },
    { id: 'Chickenpox', label: 'Chickenpox' },
    { id: 'Hepatitis A', label: 'Hepatitis A' },
    { id: 'Dengue', label: 'Dengue' },
    { id: 'Malaria', label: 'Malaria' },
  ];

  const handleDrillToDistricts = (stateName: string) => {
    setFocusStateName(stateName);
    setLevel('districts');
    setSelectedKey(null);
    setSelectedFeatureInfo(null);
    const stKey = canonicalGeoState(stateName);
    const pts = allRecords
      .filter(r => canonicalGeoState(r.state) === stKey && r.lat !== null && r.lng !== null)
      .map(r => [r.lat as number, r.lng as number] as [number, number]);
    if (pts.length > 0 && mapRef.current) {
      mapRef.current.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 7 });
    }
  };

  const activeMetricLabel =
    METRIC_OPTIONS.find(m => m.id === metric)?.label.replace(' (Observed)', '').replace(' (Derived)', '') ?? 'Cases';

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-4 lg:px-6 lg:py-5">
      <EditorialPageHeader
        index="01"
        kicker="Geospatial atlas"
        accent="teal"
        meta="State & district surveillance · 760 simplified polygons"
        title="India public health digital atlas"
        description="Explore verified IDSP 2026 outbreak density by State/UT or district, compare reporting windows and districts side-by-side, inspect layer provenance, and jump straight into Evidence & Stories."
        actions={
          <>
            <button
              type="button"
              onClick={() => setCompareOpen(v => !v)}
              aria-expanded={compareOpen}
              className={`min-h-[44px] ${compareOpen ? 'an-btn-primary' : 'an-btn-secondary'}`}
            >
              Compare periods &amp; districts
            </button>
            <button
              type="button"
              onClick={() => setInfoOpen(v => !v)}
              aria-expanded={infoOpen}
              className={`an-btn-secondary min-h-[44px] ${
                infoOpen
                  ? 'border-[var(--an-brand)] bg-[var(--an-brand-tint)] text-[var(--an-brand)]'
                  : ''
              }`}
            >
              <Info className="h-4 w-4" aria-hidden="true" />
              Layer provenance
            </button>
            <button
              type="button"
              onClick={handleFocusMaharashtra}
              className="an-btn-secondary min-h-[44px] border-[var(--an-teal)] text-[var(--an-teal-ink)] hover:bg-[var(--an-teal-tint)]"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Focus Maharashtra
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="an-btn-secondary min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          </>
        }
      />

      {/* Collapsible Layer Provenance & Availability Panel */}
      {infoOpen && (
        <section
          aria-label="Atlas layer provenance and data availability"
          className="an-panel-soft mt-4 p-4 sm:p-5 text-xs"
        >
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                Verified Layer Provenance &amp; Data Availability Register
              </h2>
              <p className="mt-0.5 text-[13px] text-[var(--an-ink-muted)]">
                Unavailable or restricted layers remain explicitly flagged and are never rendered as populated data.
              </p>
            </div>
            <Link
              to="/data-quality"
              className="inline-flex min-h-[36px] items-center font-semibold text-[var(--an-brand)] underline underline-offset-4 hover:text-[var(--an-brand-hover)]"
            >
              Open Full Data Quality Audit
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {atlasLayerProvenance.map(layer => (
              <div
                key={layer.layerId}
                className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] p-3.5 shadow-[var(--an-shadow-1)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-editorial text-[14px] font-bold text-[var(--an-ink)]">
                    {layer.layerLabel}
                  </div>
                  <DataStatusBadge status={layer.dataStatus} compact />
                </div>
                <div className="mt-1.5 font-mono text-[11px] text-[var(--an-brand)]">{layer.datasetId}</div>
                <div className="mt-1.5 text-[12.5px] text-[var(--an-ink-muted)]">
                  <strong className="text-[var(--an-ink)]">Source:</strong> {layer.sourceOrganization}
                </div>
                <div className="mt-0.5 text-[12.5px] text-[var(--an-ink-muted)]">
                  <strong className="text-[var(--an-ink)]">Period:</strong> {layer.referencePeriod} · Verified{' '}
                  <span className="font-mono">{layer.lastVerified}</span>
                </div>
                <div className="mt-1.5 text-[12px] leading-snug text-[var(--an-ink-muted)]">
                  {layer.completenessNote}
                </div>
                <a
                  href={layer.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--an-brand)] hover:underline underline-offset-2"
                >
                  Official source <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Collapsible Period & District Comparison Panel */}
      {compareOpen && (
        <section
          aria-label="Reporting period and district comparison"
          className="an-depth-1 mt-4 grid grid-cols-1 gap-4 p-4 sm:p-5 text-xs lg:grid-cols-2"
        >
          <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                Period Comparison (Wk 1–4 vs Wk 5–8)
              </h2>
              <span className="font-mono text-[11px] text-[var(--an-ink-muted)]">
                {selectedAggregate
                  ? selectedAggregate.name
                  : focusStateName || 'All India'}
                {diseaseFilter !== 'all' ? ` · ${diseaseFilter}` : ''}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] p-2.5">
                <div className="font-mono text-[11px] text-[var(--an-ink-muted)]">Wk 1–4</div>
                <div className="mt-1 font-mono text-[15px] font-bold tabular-nums text-[var(--an-ink)]">
                  {activePeriodComparison.early.alerts} alerts
                </div>
                <div className="mt-0.5 text-[11.5px] tabular-nums text-[var(--an-ink-muted)]">
                  {formatNumber(activePeriodComparison.early.cases)} cases · {activePeriodComparison.early.deaths} deaths
                </div>
              </div>
              <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] p-2.5">
                <div className="font-mono text-[11px] text-[var(--an-ink-muted)]">Wk 5–8</div>
                <div className="mt-1 font-mono text-[15px] font-bold tabular-nums text-[var(--an-ink)]">
                  {activePeriodComparison.late.alerts} alerts
                </div>
                <div className="mt-0.5 text-[11.5px] tabular-nums text-[var(--an-ink-muted)]">
                  {formatNumber(activePeriodComparison.late.cases)} cases · {activePeriodComparison.late.deaths} deaths
                </div>
              </div>
              <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] p-2.5">
                <div className="font-mono text-[11px] text-[var(--an-ink-muted)]">Change</div>
                <div className="mt-1 font-mono text-[15px] font-bold tabular-nums text-[var(--an-brand)]">
                  {activePeriodComparison.alertsDelta >= 0 ? '+' : ''}
                  {activePeriodComparison.alertsDelta} alerts
                </div>
                <div className="mt-0.5 text-[11.5px] tabular-nums text-[var(--an-ink-muted)]">
                  {activePeriodComparison.casesDelta >= 0 ? '+' : ''}
                  {formatNumber(activePeriodComparison.casesDelta)} cases
                </div>
              </div>
            </div>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-[var(--an-ink-muted)]">
              {activePeriodComparison.directionNote}
            </p>
          </div>

          <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-4">
            <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
              Side-by-Side District Comparison
            </h2>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="text-[12px] font-semibold text-[var(--an-ink-muted)]">
                District A
                <select
                  value={compareA}
                  onChange={e => setCompareA(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-2.5 py-1.5 text-[13px] font-normal text-[var(--an-ink)]"
                >
                  {districtChoices.map(c => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
              </label>
              <label className="text-[12px] font-semibold text-[var(--an-ink-muted)]">
                District B
                <select
                  value={compareB}
                  onChange={e => setCompareB(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-2.5 py-1.5 text-[13px] font-normal text-[var(--an-ink)]"
                >
                  {districtChoices.map(c => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
              </label>
            </div>
            {districtComparison && (
              <>
                <div className="mt-3 overflow-x-auto rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-3 py-2">
                  <table className="w-full border-collapse text-[12.5px]">
                    <thead>
                      <tr className="border-b border-[var(--an-border-ink)] text-left text-[var(--an-ink-muted)]">
                        <th className="py-1.5 font-semibold">Metric</th>
                        <th className="py-1.5 text-right font-semibold">{districtComparison.a.district}</th>
                        <th className="py-1.5 text-right font-semibold">{districtComparison.b.district}</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono tabular-nums">
                      <tr className="border-b border-[var(--an-border-ink)]/60">
                        <td className="py-1.5 font-sans text-[var(--an-ink-muted)]">Alerts (Wk 1–8)</td>
                        <td className="py-1.5 text-right font-semibold text-[var(--an-ink)]">{districtComparison.a.alerts}</td>
                        <td className="py-1.5 text-right font-semibold text-[var(--an-ink)]">{districtComparison.b.alerts}</td>
                      </tr>
                      <tr className="border-b border-[var(--an-border-ink)]/60">
                        <td className="py-1.5 font-sans text-[var(--an-ink-muted)]">Reported Cases</td>
                        <td className="py-1.5 text-right font-semibold text-[var(--an-ink)]">{formatNumber(districtComparison.a.cases)}</td>
                        <td className="py-1.5 text-right font-semibold text-[var(--an-ink)]">{formatNumber(districtComparison.b.cases)}</td>
                      </tr>
                      <tr className="border-b border-[var(--an-border-ink)]/60">
                        <td className="py-1.5 font-sans text-[var(--an-ink-muted)]">Median Lag (days)</td>
                        <td className="py-1.5 text-right text-[var(--an-ink)]">{districtComparison.a.medianLagDays ?? 'NR'}</td>
                        <td className="py-1.5 text-right text-[var(--an-ink)]">{districtComparison.b.medianLagDays ?? 'NR'}</td>
                      </tr>
                      <tr>
                        <td className="py-1.5 font-sans text-[var(--an-ink-muted)]">Top Disease</td>
                        <td className="py-1.5 text-right font-sans text-[var(--an-ink)]">{districtComparison.a.topDisease ?? 'None'}</td>
                        <td className="py-1.5 text-right font-sans text-[var(--an-ink)]">{districtComparison.b.topDisease ?? 'None'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-[12px] leading-snug text-[var(--an-ink-muted)]">
                  {districtComparison.note}
                </p>
              </>
            )}
          </div>
        </section>
      )}

      {/* Disease Quick-Layer Switcher */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick disease layer switcher">
        <span className="mr-1 font-mono text-[12px] font-medium text-[var(--an-ink-muted)]">
          Quick layers:
        </span>
        {quickDiseases.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => setDiseaseFilter(item.id)}
            aria-pressed={diseaseFilter === item.id}
            className={`min-h-[38px] rounded-[10px] border px-2.5 py-1 text-[12.5px] font-medium transition-colors duration-150 ${
              diseaseFilter === item.id
                ? 'border-[var(--an-brand)] bg-[var(--an-brand)] text-white shadow-[var(--an-shadow-1)]'
                : 'border-[var(--an-border-ink)] bg-[var(--an-surface)] text-[var(--an-ink-muted)] hover:border-[var(--an-brand)] hover:text-[var(--an-brand)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Interactive Drill-Down Breadcrumb + Geographic Search */}
      <div className="an-depth-1 mt-3 flex flex-col gap-2.5 px-4 py-2 md:flex-row md:items-center md:justify-between">
        <nav aria-label="Map drill-down breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px]">
          <button
            type="button"
            onClick={handleResetView}
            className={`inline-flex min-h-[36px] items-center rounded-[8px] px-1.5 font-semibold hover:text-[var(--an-brand)] ${
              !selectedAggregate && !focusStateName
                ? 'text-[var(--an-brand)]'
                : 'text-[var(--an-ink-muted)] underline underline-offset-4'
            }`}
          >
            India
          </button>
          {(focusStateName || selectedAggregate) && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--an-ink-subtle)]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => {
                  const st = selectedAggregate?.stateName ?? focusStateName;
                  if (st) {
                    setLevel('states');
                    setFocusStateName(st);
                    const k = canonicalGeoState(st);
                    setSelectedKey(k);
                    zoomToKey('states', k, st);
                  }
                }}
                className="inline-flex min-h-[36px] items-center rounded-[8px] px-1.5 font-semibold text-[var(--an-brand)] hover:underline underline-offset-4"
              >
                {selectedAggregate?.stateName ?? focusStateName}
              </button>
            </>
          )}
          {level === 'districts' && selectedAggregate && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--an-ink-subtle)]" aria-hidden="true" />
              <span className="font-semibold text-[var(--an-ink)]">{selectedAggregate.name}</span>
              <span className="font-mono text-[12px] text-[var(--an-ink-muted)]">
                ({selectedAggregate.outbreaks} {selectedAggregate.outbreaks === 1 ? 'outbreak' : 'outbreaks'})
              </span>
            </>
          )}
        </nav>

        <div className="relative w-full md:w-80">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--an-ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={geoQuery}
            onFocus={() => setGeoDropdownOpen(true)}
            onBlur={() => window.setTimeout(() => setGeoDropdownOpen(false), 160)}
            onChange={e => {
              setGeoQuery(e.target.value);
              setGeoDropdownOpen(true);
            }}
            placeholder="Find state or district on map..."
            aria-label="Search state or district on map"
            className="min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-canvas)] py-1.5 pl-9 pr-10 text-[13.5px] text-[var(--an-ink)] placeholder:text-[var(--an-ink-subtle)] focus:bg-[var(--an-surface)]"
          />
          {geoQuery && (
            <button
              type="button"
              onClick={() => setGeoQuery('')}
              aria-label="Clear location search"
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[8px] text-[var(--an-ink-muted)] hover:text-[var(--an-ink)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {geoDropdownOpen && (
            <ul
              role="listbox"
              aria-label="Geographic search suggestions"
              className="an-depth-3 absolute right-0 top-full z-[600] mt-1.5 max-h-64 w-full overflow-y-auto py-1"
            >
              {geoSuggestions.length === 0 ? (
                <li className="px-3.5 py-2.5 text-[13px] text-[var(--an-ink-muted)]">
                  No matching locations in dataset.
                </li>
              ) : (
                geoSuggestions.map(item => (
                  <li key={`${item.type}-${item.key}`}>
                    <button
                      type="button"
                      onMouseDown={e => {
                        e.preventDefault();
                        setGeoQuery(item.label);
                        setGeoDropdownOpen(false);
                        setFocusStateName(item.state);
                        setLevel(item.type === 'state' ? 'states' : 'districts');
                        setSelectedKey(item.key);
                        window.setTimeout(
                          () => zoomToKey(item.type === 'state' ? 'states' : 'districts', item.key, item.state),
                          80
                        );
                      }}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-[13px] hover:bg-[var(--an-brand-tint)]"
                    >
                      <span className="truncate font-semibold text-[var(--an-ink)]">{item.label}</span>
                      <span className="shrink-0 font-mono text-[11px] text-[var(--an-ink-muted)]">{item.sublabel}</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      </div>

      {/* Collapsible Controls Bar */}
      <section aria-label="Map controls" className="an-depth-1 mt-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-4 py-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px]">
            <SlidersHorizontal className="h-4 w-4 text-[var(--an-brand)]" aria-hidden="true" />
            <span className="font-editorial font-bold text-[var(--an-ink)]">Map filters</span>
            <span className="hidden font-mono text-[12px] text-[var(--an-ink-muted)] sm:inline">
              · {level === 'states' ? 'States / UTs' : 'Districts'} · {activeMetricLabel} ·{' '}
              {weekFilter === 'all' ? 'Wk 1–8' : `Week ${weekFilter}`} ·{' '}
              {diseaseFilter === 'all' ? 'All diseases' : diseaseFilter}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFiltersExpanded(v => !v)}
            aria-expanded={filtersExpanded}
            aria-controls="atlas-controls-grid"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-3 py-1 text-[12.5px] font-semibold text-[var(--an-ink)] hover:border-[var(--an-brand)] hover:text-[var(--an-brand)]"
          >
            {filtersExpanded ? 'Hide filters' : 'Show filters'}
            {filtersExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {filtersExpanded && (
          <div
            id="atlas-controls-grid"
            className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div>
              <span id="map-level-label" className="block text-[12px] font-semibold text-[var(--an-ink-muted)]">
                Boundary Level
              </span>
              <div
                role="group"
                aria-labelledby="map-level-label"
                className="mt-1.5 flex min-h-[44px] rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-canvas)] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setLevel('states');
                    setSelectedKey(null);
                  }}
                  aria-pressed={level === 'states'}
                  className={`flex-1 rounded-[8px] px-2.5 py-1.5 text-[13px] font-semibold transition-colors ${
                    level === 'states'
                      ? 'bg-[var(--an-brand)] text-white'
                      : 'text-[var(--an-ink-muted)] hover:text-[var(--an-ink)]'
                  }`}
                >
                  States / UTs
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLevel('districts');
                    setSelectedKey(null);
                  }}
                  aria-pressed={level === 'districts'}
                  className={`flex-1 rounded-[8px] px-2.5 py-1.5 text-[13px] font-semibold transition-colors ${
                    level === 'districts'
                      ? 'bg-[var(--an-brand)] text-white'
                      : 'text-[var(--an-ink-muted)] hover:text-[var(--an-ink)]'
                  }`}
                >
                  Districts
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="map-metric" className="flex items-center gap-1 text-[12px] font-semibold text-[var(--an-ink-muted)]">
                Metric
                <GlossaryTooltip
                  term="Unavailable Map Metrics"
                  definition="Metrics requiring district population denominators, inpatient admission registries, or expected reporting unit lists are intentionally disabled rather than estimated or shown as zero."
                />
              </label>
              <select
                id="map-metric"
                value={metric}
                onChange={e => setMetric(e.target.value as MapMetric)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] text-[var(--an-ink)]"
              >
                {METRIC_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id} disabled={!opt.enabled}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="map-week" className="block text-[12px] font-semibold text-[var(--an-ink-muted)]">
                Time Period
              </label>
              <select
                id="map-week"
                value={weekFilter}
                onChange={e => setWeekFilter(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] text-[var(--an-ink)]"
              >
                <option value="all">All weeks (Wk 1–8)</option>
                {weeklySummaries.map(w => (
                  <option key={w.weekNumber} value={String(w.weekNumber)}>
                    Week {w.weekNumber} ({w.extractedCount} alerts)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="map-disease" className="block text-[12px] font-semibold text-[var(--an-ink-muted)]">
                Disease / Illness
              </label>
              <select
                id="map-disease"
                value={diseaseFilter}
                onChange={e => setDiseaseFilter(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] text-[var(--an-ink)]"
              >
                <option value="all">All Diseases ({diseaseOptions.length})</option>
                {diseaseOptions.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3 py-2 text-[13px] font-medium text-[var(--an-ink)] hover:border-[var(--an-brand)]">
                <input
                  type="checkbox"
                  checked={showMarkers}
                  onChange={e => setShowMarkers(e.target.checked)}
                  className="h-4 w-4 accent-[var(--an-brand)]"
                />
                <MapPin className="h-4 w-4 text-[var(--an-brand)]" aria-hidden="true" />
                Centroid Markers
              </label>
            </div>
          </div>
        )}
      </section>

      {/* Degraded tile warning */}
      {tileErrorCount > 3 && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2.5 rounded-[12px] border border-[var(--an-amber)]/50 bg-[var(--an-amber-tint)] px-4 py-2.5 text-[13px] text-[var(--an-amber-ink)]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          Base OpenStreetMap tiles could not load (offline or restricted network). Local India GeoJSON boundaries remain fully interactive.
        </div>
      )}

      {geoError && (
        <div
          role="alert"
          className="mt-4 rounded-[12px] border border-[var(--an-crimson)]/40 bg-[var(--an-crimson-tint)] px-4 py-3 text-[13px] text-[var(--an-crimson-ink)]"
        >
          {geoError}
        </div>
      )}

      {/* Map + Inspector Grid */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_360px]">
        {/* Map Frame: Level 1 outer housing; Level 0 strictly flat Leaflet viewport */}
        <div className="an-depth-1 p-3 sm:p-4">
          <div className="relative isolate z-0 h-[440px] sm:h-[540px] lg:h-[580px] w-full overflow-hidden rounded-[12px] border border-[var(--an-border-ink)] bg-[#EAE6DC]">
            <div ref={mapContainerRef} className="h-full w-full" aria-label="Interactive India outbreak map" />
            {geoLoading && (
              <div className="absolute inset-0 z-[500] flex items-center justify-center bg-[var(--an-surface)]/85 text-[13px] font-semibold text-[var(--an-brand)]">
                <Layers className="mr-2 h-4 w-4" aria-hidden="true" />
                Loading {level === 'states' ? 'State/UT' : 'District'} boundaries...
              </div>
            )}
          </div>

          {/* Sequential & Semantic Legend */}
          <div className="mt-3.5 space-y-2.5 rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3.5 py-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold text-[var(--an-ink)]">
                  Scale ({metric === 'outbreaks' ? 'Alerts' : metric === 'cases' ? 'Cases' : metric === 'deaths' ? 'Deaths' : 'Severity'}, sq. root):
                </span>
                <div className="flex items-center gap-1">
                  <span className="font-mono text-[11px] text-[var(--an-ink-muted)]">Low</span>
                  {CHOROPLETH_SCALE.map(hex => (
                    <span
                      key={hex}
                      className="inline-block h-3.5 w-6 first:rounded-l-[3px] last:rounded-r-[3px] border border-[var(--an-border-ink)]"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <span className="font-mono text-[11px] tabular-nums text-[var(--an-ink-muted)]">
                    {formatNumber(maxMetricVal)}
                  </span>
                </div>
              </div>
              <div className="font-mono text-[11px] text-[var(--an-ink-muted)]">
                Boundaries: simplified 2011+ India GeoJSON · Markers: district centroids
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--an-border-ink)] pt-2.5">
              <LegendItem swatchColor="#247C73" label="Baseline" />
              <LegendItem swatchColor="#E6A23C" label="Watchlist" />
              <LegendItem swatchColor="#C65D3A" label="Elevated" />
              <LegendItem swatchColor="#A52A35" label="Critical" />
              <LegendItem patternClassName="hatch-pattern-bg" label="Missing / no report (not safe)" />
              <LegendItem swatchColor="#7161A8" label="Research context" />
            </div>
          </div>
        </div>

        {/* Right-side Inspector Panel */}
        <aside aria-label="Selected region details" className="an-depth-1 flex flex-col gap-4 p-4 sm:p-5">
          {selectedAggregate ? (
            <>
              <div className="border-b border-[var(--an-border-ink)] pb-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <ProvenanceNote kind="observed" text={level === 'states' ? 'State / UT' : selectedAggregate.stateName} />
                    <h2 className="mt-1.5 font-editorial text-xl font-bold text-[var(--an-ink)]">
                      {selectedAggregate.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedKey(null)}
                    className="inline-flex min-h-[36px] items-center rounded-[8px] px-2 text-[12px] font-semibold text-[var(--an-brand)] hover:bg-[var(--an-brand-tint)] hover:underline"
                  >
                    Clear
                  </button>
                </div>
                <div className="mt-3.5 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] py-2.5">
                    <div className="font-mono text-base font-bold tabular-nums text-[var(--an-ink)]">
                      {selectedAggregate.outbreaks}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--an-ink-muted)]">Alerts</div>
                  </div>
                  <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] py-2.5">
                    <div className="font-mono text-base font-bold tabular-nums text-[var(--an-ink)]">
                      {formatNumber(selectedAggregate.cases)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--an-ink-muted)]">Cases</div>
                  </div>
                  <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] py-2.5">
                    <div
                      className={`font-mono text-base font-bold tabular-nums ${
                        selectedAggregate.deaths > 0 ? 'text-[var(--an-crimson-ink)]' : 'text-[var(--an-ink)]'
                      }`}
                    >
                      {selectedAggregate.deaths}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--an-ink-muted)]">Deaths</div>
                  </div>
                </div>
                {level === 'states' && (
                  <button
                    type="button"
                    onClick={() => handleDrillToDistricts(selectedAggregate.stateName)}
                    className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[12px] border border-[var(--an-brand)] bg-[var(--an-brand-tint)] px-3 py-2 text-[13px] font-semibold text-[var(--an-brand)] transition-colors hover:bg-[var(--an-brand)] hover:text-white"
                  >
                    Inspect Districts in {selectedAggregate.name}
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                {/* Cross-Flagship Ecosystem Actions */}
                <div className="mt-2.5 grid grid-cols-1 gap-2">
                  <Link
                    to={buildEcosystemHref('evidence', {
                      state: selectedAggregate.stateName,
                      district: level === 'districts' ? selectedAggregate.name : null,
                      disease: diseaseFilter !== 'all' ? diseaseFilter : null,
                      period: 'w1-w8',
                    })}
                    className="an-btn-primary min-h-[44px] w-full justify-center"
                  >
                    Explore evidence &amp; solutions
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to={buildEcosystemHref('stories', {
                      state: selectedAggregate.stateName,
                      district: level === 'districts' ? selectedAggregate.name : null,
                      disease: diseaseFilter !== 'all' ? diseaseFilter : null,
                      period: 'w1-w8',
                    })}
                    className="an-btn-secondary min-h-[44px] w-full justify-center border-[var(--an-teal)] text-[var(--an-teal-ink)] hover:bg-[var(--an-teal-tint)]"
                  >
                    Create public health story
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div>
                <h3 className="text-[13px] font-semibold text-[var(--an-ink-muted)]">
                  Weekly reported cases (W1–W8)
                </h3>
                <div className="mt-2 h-28 w-full rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={selectedWeeklyTrend} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#415263' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#415263' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #586979',
                          borderRadius: '8px',
                          fontSize: '11px',
                          color: '#14283A',
                        }}
                      />
                      <Bar dataKey="cases" fill="#1E4D6B" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="flex-1 overflow-hidden">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--an-ink-muted)]">
                  Reported Records ({selectedAggregate.records.length})
                </h3>
                <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {selectedAggregate.records
                    .slice()
                    .sort((a, b) => b.severityScore - a.severityScore)
                    .map(r => (
                      <li
                        key={r.id}
                        className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11.5px] font-semibold text-[var(--an-brand)]">
                            {r.id}
                          </span>
                          <SeverityLabel tier={r.severity} />
                        </div>
                        <div className="mt-1 text-[13px] font-medium text-[var(--an-ink)]">
                          {r.disease} · {r.district}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[12px] text-[var(--an-ink-muted)]">
                          <span className="font-mono tabular-nums">
                            {formatNumber(r.cases)} cases, {r.deaths ?? 0} deaths
                          </span>
                          <span className="font-mono text-[11px]">{formatIsoDateIST(r.startDateIso)}</span>
                        </div>
                        <Link
                          to={`/investigation/${encodeURIComponent(r.id)}`}
                          className="mt-1.5 inline-flex min-h-[32px] items-center gap-1 text-[12px] font-semibold text-[var(--an-brand)] hover:underline underline-offset-2"
                        >
                          Open brief <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
              {selectedMhDistrictContext && (selectedMhDistrictContext.meta.matched || selectedMhDistrictContext.w26.alertCount > 0) && (
                <div className="rounded-[12px] border border-[var(--an-brand)]/30 bg-[var(--an-brand-tint)]/70 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold uppercase text-[var(--an-brand)]">
                      MH Pilot Context
                    </span>
                    <DataStatusBadge status="Historical data" compact />
                  </div>
                  {selectedMhDistrictContext.meta.matched && (
                    <div className="mt-2 space-y-1 text-[12px] text-[var(--an-ink)]">
                      <div>
                        <strong>Official:</strong> {selectedMhDistrictContext.meta.officialName}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--an-ink-muted)]">
                        LGD {selectedMhDistrictContext.meta.records.map(r => r.lgdCode).join(' / ')}
                        {selectedMhDistrictContext.meta.combinedPopulation2011 !== null
                          ? ` · 2011 Pop: ${formatNumber(selectedMhDistrictContext.meta.combinedPopulation2011)}`
                          : ' · 2011 Pop: NR'}
                      </div>
                      {selectedMhDistrictContext.meta.caveats[0] && (
                        <div className="text-[11px] leading-snug text-[var(--an-amber-ink)]">
                          {selectedMhDistrictContext.meta.caveats[0]}
                        </div>
                      )}
                    </div>
                  )}
                  {selectedMhDistrictContext.w26.alertCount > 0 && (
                    <div className="mt-2.5 border-t border-[var(--an-brand)]/25 pt-2 text-[12px]">
                      <div className="font-semibold text-[var(--an-brand)]">
                        Week 26 Pilot (Separate): {selectedMhDistrictContext.w26.alertCount} alert(s) · {selectedMhDistrictContext.w26.totalCases} cases · {selectedMhDistrictContext.w26.totalDeaths} deaths
                      </div>
                      <Link to="/environment" className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--an-brand)] hover:underline">
                        View Week 26 table <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : selectedFeatureInfo && canonicalGeoState(selectedFeatureInfo.stateLabel) === 'maharashtra' ? (
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2 border-b border-[var(--an-border-ink)] pb-3">
                <div>
                  <span className="font-mono text-[11px] uppercase text-[var(--an-ink-muted)]">Maharashtra · Zero W1–8 Alerts</span>
                  <h2 className="mt-0.5 font-editorial text-xl font-bold text-[var(--an-ink)]">
                    {selectedMhDistrictContext?.meta.officialName ?? selectedFeatureInfo.label}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedKey(null);
                    setSelectedFeatureInfo(null);
                  }}
                  className="inline-flex min-h-[36px] items-center rounded-[8px] px-2 text-[12px] font-semibold text-[var(--an-brand)] hover:bg-[var(--an-brand-tint)] hover:underline"
                >
                  Clear
                </button>
              </div>
              <p className="text-[13px] leading-relaxed text-[var(--an-ink-muted)]">
                No reported alerts in IDSP Weeks 1–8. Hatched fill means no report — not low risk.
              </p>
              {selectedMhDistrictContext?.meta.matched && (
                <div className="space-y-1.5 rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold uppercase text-[var(--an-ink-muted)]">Census 2011 / LGD</span>
                    <DataStatusBadge status="Historical data" compact />
                  </div>
                  <div className="font-mono text-[12px] font-semibold text-[var(--an-brand)]">
                    LGD {selectedMhDistrictContext.meta.records.map(r => r.lgdCode).join(' / ')}
                  </div>
                  <div className="text-[12px] text-[var(--an-ink)]">
                    2011 Population:{' '}
                    <span className="font-mono">
                      {selectedMhDistrictContext.meta.combinedPopulation2011 !== null
                        ? formatNumber(selectedMhDistrictContext.meta.combinedPopulation2011)
                        : 'Not reported'}
                    </span>
                  </div>
                  {selectedMhDistrictContext.meta.caveats.map((c, i) => (
                    <div key={i} className="text-[11px] leading-snug text-[var(--an-amber-ink)]">{c}</div>
                  ))}
                </div>
              )}
              {selectedMhDistrictContext && selectedMhDistrictContext.w26.alertCount > 0 && (
                <div className="rounded-[12px] border border-[var(--an-amber)]/50 bg-[var(--an-amber-tint)] p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold uppercase text-[var(--an-amber-ink)]">IDSP Wk 26 Pilot (Separate)</span>
                    <DataStatusBadge status="Partially verified" compact />
                  </div>
                  <div className="mt-1.5 font-semibold text-[var(--an-ink)]">
                    {selectedMhDistrictContext.w26.alertCount} alert(s) · {selectedMhDistrictContext.w26.totalCases} cases · {selectedMhDistrictContext.w26.totalDeaths} deaths
                  </div>
                  <ul className="mt-1.5 space-y-1 text-[12px] text-[var(--an-amber-ink)]">
                    {selectedMhDistrictContext.w26.records.map(rec => (
                      <li key={rec.record_id}>
                        <span className="font-mono text-[11px]">{rec.record_id}</span> · {rec.disease_name} ({rec.reported_cases}/{rec.reported_deaths})
                      </li>
                    ))}
                  </ul>
                  <Link to="/environment" className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--an-brand)] hover:underline">
                    Open Maharashtra Pilot <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              )}
              <div className="grid grid-cols-1 gap-2 pt-1">
                <Link
                  to={buildEcosystemHref('evidence', {
                    state: 'Maharashtra',
                    district: selectedMhDistrictContext?.meta.officialName ?? selectedFeatureInfo.label,
                    disease: diseaseFilter !== 'all' ? diseaseFilter : null,
                    period:
                      selectedMhDistrictContext && selectedMhDistrictContext.w26.alertCount > 0
                        ? 'w26-pilot'
                        : 'w1-w8',
                  })}
                  className="an-btn-primary min-h-[44px] w-full justify-center"
                >
                  Explore Evidence &amp; Solutions
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to={buildEcosystemHref('stories', {
                    state: 'Maharashtra',
                    district: selectedMhDistrictContext?.meta.officialName ?? selectedFeatureInfo.label,
                    period:
                      selectedMhDistrictContext && selectedMhDistrictContext.w26.alertCount > 0
                        ? 'w26-pilot'
                        : 'w1-w8',
                  })}
                  className="an-btn-secondary min-h-[44px] w-full justify-center border-[var(--an-teal)] text-[var(--an-teal-ink)] hover:bg-[var(--an-teal-tint)]"
                >
                  Create Public Health Story
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h2 className="font-editorial text-lg font-bold text-[var(--an-ink)]">
                  Region Inspector
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--an-ink-muted)]">
                  Click any shaded {level === 'states' ? 'State/UT' : 'district'} or centroid marker on the map to inspect its outbreak alerts, weekly trend, and source PDF links.
                </p>
              </div>
              <div className="border-t border-[var(--an-border-ink)] pt-3.5">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--an-ink-muted)]">
                  Highest Reported ({level === 'states' ? 'States/UTs' : 'Districts'})
                </h3>
                <ul className="mt-2.5 space-y-2">
                  {topRegions.map(reg => (
                    <li key={reg.key}>
                      <button
                        type="button"
                        onClick={() => setSelectedKey(reg.key)}
                        className="flex min-h-[44px] w-full items-center justify-between rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3 py-2 text-left text-[13px] transition-colors hover:border-[var(--an-brand)] hover:bg-[var(--an-brand-tint)]/60"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="truncate font-semibold text-[var(--an-ink)]">{reg.name}</div>
                          {level === 'districts' && (
                            <div className="truncate text-[11px] text-[var(--an-ink-muted)]">{reg.stateName}</div>
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums text-[var(--an-brand)]">
                          {formatNumber(metricValue(reg))}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-auto rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-sidebar)]/70 p-3.5 text-[12px] leading-relaxed text-[var(--an-ink-muted)]">
                <strong className="text-[var(--an-ink)]">Provenance note:</strong> Choropleth fills represent reported observations (or derived mean severity). 760 simplified district polygons include documented HQ centroids for post-2011 carved districts.
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Decorative Atlas Layer Architecture Band (Role B artwork; flat geographic truth stays above) */}
      <ScrollReveal className="mt-8">
        <section
          aria-label="Atlas layer architecture"
          className="an-depth-1 overflow-hidden p-5 sm:p-7"
        >
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="font-mono text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--an-teal-ink)]">
                Multi-layer cartographic model
              </div>
              <h2 className="mt-1.5 font-editorial text-[clamp(22px,2.5vw,28px)] font-bold leading-tight text-[var(--an-ink)]">
                How boundaries, IDSP observations, and centroids align
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
                The interactive map above stays strictly flat and un-distorted while combining four transparent surveillance layers:
              </p>
              <dl className="mt-4 space-y-2.5 border-t border-[var(--an-border-ink)] pt-4 text-[13.5px]">
                <div className="flex items-baseline gap-2.5">
                  <dt className="shrink-0 font-mono text-[12px] font-semibold text-[var(--an-brand)]">01 · Boundaries</dt>
                  <dd className="text-[var(--an-ink-muted)]">Verified 2011+ India State/UT and 760 district GeoJSON polygons.</dd>
                </div>
                <div className="flex items-baseline gap-2.5">
                  <dt className="shrink-0 font-mono text-[12px] font-semibold text-[var(--an-teal-ink)]">02 · Choropleth</dt>
                  <dd className="text-[var(--an-ink-muted)]">Square-root density fill across reported W1–8 alerts, cases, deaths, or severity.</dd>
                </div>
                <div className="flex items-baseline gap-2.5">
                  <dt className="shrink-0 font-mono text-[12px] font-semibold text-[var(--an-brand)]">03 · Centroids</dt>
                  <dd className="text-[var(--an-ink-muted)]">Proportional district HQ markers (never household locations).</dd>
                </div>
                <div className="flex items-baseline gap-2.5">
                  <dt className="shrink-0 font-mono text-[12px] font-semibold text-[var(--an-amber-ink)]">04 · Nulls</dt>
                  <dd className="text-[var(--an-ink-muted)]">Zero-report regions remain hatched; missing denominators stay explicitly disabled.</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7">
              <DepthStage enableTilt maxTiltDeg={4}>
                <div className="overflow-hidden rounded-[14px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <img
                    src="/assets/aistudio/Layered_Topographic_Data_Map_pg_3_research_97bb27ac.png"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    width={1408}
                    height={768}
                    className="an-scroll-float h-auto w-full rounded-[10px] object-cover"
                  />
                </div>
              </DepthStage>
              <p className="mt-2 text-right font-mono text-[11px] text-[var(--an-ink-subtle)]">
                Illustrative layer diagram — geographic boundaries on map are strictly GeoJSON-verified.
              </p>
            </div>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}
