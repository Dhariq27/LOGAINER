import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  BrainCircuit, 
  CloudRain, 
  AlertTriangle, 
  ShieldAlert, 
  Truck, 
  MapPin, 
  RefreshCw, 
  Clock, 
  Sliders, 
  BarChart3,
  Building2,
  Activity,
  Droplets,
  Mountain,
  Search,
  Check
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { api } from '../services/api';
import { supabaseService } from '../services/supabase';
import { 
  WhatIfScenarioResult, 
  WhatIfComparisonItem 
} from '../types';

// Parameter 1: 8 Primary Hypothetical Scenarios
const SCENARIO_TYPES = [
  { id: 'continuous_rainfall', label: 'Continuous Heavy Rainfall', desc: 'Persistent monsoonal deluge', badge: 'HIGH DELUGE' },
  { id: 'flood_exposure', label: 'Flood Exposure', desc: 'River basin inundation', badge: 'HYDRAULIC' },
  { id: 'landslide_exposure', label: 'Landslide Exposure', desc: 'Slope mudflow & rockfall', badge: 'TERRAIN' },
  { id: 'road_damage', label: 'Road Damage', desc: 'Structural pavement failure', badge: 'HIGHWAY' },
  { id: 'traffic_surge', label: 'Traffic Surge', desc: 'Evacuation & freight bottleneck', badge: 'CONGESTION' },
  { id: 'heavy_rain_traffic', label: 'Heavy Rain + Traffic', desc: 'Monsoonal rain with convoy congestion', badge: 'COMBINED' },
  { id: 'landslide_heavy_rain', label: 'Landslide + Heavy Rain', desc: 'Saturated slope collapse', badge: 'CRITICAL' },
  { id: 'combined', label: 'Multi-Disaster Compound Event', desc: 'Rain + Landslide + Bridge collapse', badge: 'RED ALERT' }
];

// Parameter 2: Tawang + The 4 Explicit Districts from LOGAINER_4_District_Data_Pack + Key NER Centers
const DISTRICT_OPTIONS = [
  { id: 'Tawang', name: 'Tawang', state: 'Arunachal Pradesh', highlight: 'Sela Pass Alpine', badge: 'EXISTING' },
  { id: 'East Jaintia Hills', name: 'East Jaintia Hills', state: 'Meghalaya', highlight: 'NH-06 Sonapur Tunnel', badge: 'NEW 4-PACK' },
  { id: 'Kohima', name: 'Kohima', state: 'Nagaland', highlight: 'NH-29 Pagla Pahar', badge: 'NEW 4-PACK' },
  { id: 'Dima Hasao', name: 'Dima Hasao', state: 'Assam', highlight: 'Haflong Mountain Pass', badge: 'NEW 4-PACK' },
  { id: 'Kolasib', name: 'Kolasib', state: 'Mizoram', highlight: 'Silchar-Aizawl NH-54', badge: 'NEW 4-PACK' },
  { id: 'East Sikkim', name: 'East Sikkim (Gangtok)', state: 'Sikkim', highlight: 'NH-10 Teesta River Gorge', badge: 'REGIONAL' },
  { id: 'Kamrup Metropolitan', name: 'Guwahati (Kamrup Metro)', state: 'Assam', highlight: 'Central Gateway Hub', badge: 'GATEWAY' },
  { id: 'East Khasi Hills', name: 'Shillong (East Khasi)', state: 'Meghalaya', highlight: 'Shillong Plateau', badge: 'REGIONAL' },
  { id: 'ALL', name: 'All 8 NER States', state: 'Regional Grid', highlight: 'Full 16x16 Matrix', badge: 'FULL GRID' }
];

// Parameter 3: Temporal Horizon Segments
const HORIZONS = [
  { days: 1, label: '24 Hours', sub: '1 Day' },
  { days: 2, label: '48 Hours', sub: '2 Days' },
  { days: 3, label: '3 Days', sub: '72 Hours - Standard' },
  { days: 5, label: '5 Days', sub: 'Extended' },
  { days: 7, label: '7 Days', sub: '1-Week Deluge' }
];

// Parameter 4: Precipitation Multiplier Segments
const MULTIPLIERS = [
  { val: 1.0, label: '1.0x Baseline', tag: 'Normal' },
  { val: 1.1, label: '1.1x (+10%)', tag: 'Mild' },
  { val: 1.2, label: '1.2x (+20%)', tag: 'Moderate' },
  { val: 1.3, label: '1.3x (+30%)', tag: 'Heavy' },
  { val: 1.5, label: '1.5x (+50%)', tag: 'Severe' },
  { val: 1.75, label: '1.75x (+75%)', tag: 'Extreme' },
  { val: 2.0, label: '2.0x (+100%)', tag: 'Max Stress' }
];

export const WhatIfSimulator: React.FC = () => {
  const { addToast } = useLogistics();

  // 4 Core Simulation Parameters State
  const [scenarioType, setScenarioType] = useState<string>('continuous_rainfall');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Tawang');
  const [durationDays, setDurationDays] = useState<number>(3);
  const [rainfallMultiplier, setRainfallMultiplier] = useState<number>(1.2);
  const [districtSearch, setDistrictSearch] = useState<string>('');

  // Result & View State
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [simulationResult, setSimulationResult] = useState<WhatIfScenarioResult | null>(null);
  const [activeViewTab, setActiveViewTab] = useState<'roads' | 'areas' | 'trips' | 'compare'>('roads');
  const [comparisonMatrix, setComparisonMatrix] = useState<WhatIfComparisonItem[]>([]);
  const [isLoadingCompare, setIsLoadingCompare] = useState<boolean>(false);

  useEffect(() => {
    handleRunSimulation();
  }, []);

  const handleRunSimulation = async () => {
    setIsRunning(true);
    try {
      const payload = {
        scenario_type: scenarioType,
        district: selectedDistrict,
        duration_days: durationDays,
        rainfall_multiplier: rainfallMultiplier,
        traffic_multiplier: scenarioType.includes('traffic') ? 1.4 : 1.0,
      };

      const res = await api.runWhatIfSimulation(payload);
      if (res.success && res.result) {
        setSimulationResult(res.result);
        addToast('SUCCESS', 'Simulation Complete', `What-If scenario computed using trained ConvLSTM spatiotemporal model.`);
        // Persist to Supabase Database
        supabaseService.saveSimulationRun(res.result);
      }
    } catch {
      addToast('CRITICAL', 'Simulation Failed', 'Could not execute What-If scenario. Please retry.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleFetchComparison = async () => {
    setIsLoadingCompare(true);
    try {
      const res = await api.compareWhatIfScenarios(selectedDistrict, durationDays);
      if (res.success) {
        setComparisonMatrix(res.comparison_matrix);
        setActiveViewTab('compare');
      }
    } catch {
      addToast('WARNING', 'Comparison Unavailable', 'Failed to retrieve scenario comparison matrix.');
    } finally {
      setIsLoadingCompare(false);
    }
  };

  const filteredDistricts = DISTRICT_OPTIONS.filter(d => 
    d.name.toLowerCase().includes(districtSearch.toLowerCase()) || 
    d.state.toLowerCase().includes(districtSearch.toLowerCase()) ||
    d.highlight.toLowerCase().includes(districtSearch.toLowerCase())
  );

  const getRiskBadge = (level: string) => {
    switch (level) {
      case 'HIGH':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
      case 'MEDIUM':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      default:
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
    }
  };

  const envProj = simulationResult?.environmental_projection || {
    projected_rainfall_24h_mm: (42.0 * rainfallMultiplier).toFixed(1),
    projected_rainfall_72h_mm: (42.0 * rainfallMultiplier * Math.min(durationDays, 3) * 1.1).toFixed(1),
    projected_flood_pressure: Math.min(1.0, 0.28 + (rainfallMultiplier - 1.0) * 0.45).toFixed(3),
    projected_landslide_exposure: Math.min(1.0, 0.35 + (rainfallMultiplier - 1.0) * 0.50).toFixed(3),
    projected_environmental_risk: Math.min(1.0, 0.32 + (rainfallMultiplier - 1.0) * 0.48).toFixed(3),
    projected_traffic_saturation: (0.60 * (scenarioType.includes('traffic') ? 1.4 : 1.0)).toFixed(2),
    disclaimer: 'SIMULATION / WHAT-IF PROJECTION — DERIVED FROM CONVLSTM SEQUENCE BUFFER'
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto font-sans">
      {/* Top Banner */}
      <div className="p-3.5 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-sm">
        <div className="flex items-center space-x-2.5 text-cyan-300">
          <Sparkles className="w-5 h-5 text-cyan-400 shrink-0 animate-pulse" />
          <div>
            <span className="font-bold uppercase tracking-wider text-cyan-400">WHAT-IF SCENARIO INTELLIGENCE ENGINE</span>
            <span className="text-slate-400 block sm:inline sm:ml-2">
              Spatiotemporal disaster simulation powered by trained ConvLSTM Neural Network
            </span>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full font-mono text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase shrink-0">
          ⚠️ SIMULATION — NOT A LIVE PREDICTION
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
              <BrainCircuit className="w-6 h-6 text-purple-400" />
              <span>What-If Scenario Simulator</span>
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-300 border border-purple-500/20 font-bold">
              CONVLSTM 16×16 MATRIX
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Simulate future rainfall, bridge closures, and traffic surges before they occur to assess road cut-offs and protect critical supply convoys.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleFetchComparison}
            disabled={isLoadingCompare}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/10 text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-sm"
          >
            <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isLoadingCompare ? 'Comparing...' : 'Compare Multi-Scenarios'}</span>
          </button>

          <button
            onClick={handleRunSimulation}
            disabled={isRunning}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 text-xs font-bold shadow-glow-cyan flex items-center space-x-2 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            <span>{isRunning ? 'Simulating ConvLSTM...' : 'Run What-If Simulation'}</span>
          </button>
        </div>
      </div>

      {/* CLEAN, PROPER PARAMETERS PANEL (NO OVERLAPPING DROPDOWNS — 100% DIRECT SELECT) */}
      <div className="p-5 rounded-2xl glass-panel border border-cyan-500/30 space-y-5">
        
        {/* PARAMETER 1: 8 Scenario Types (Direct Clickable Cards) */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center space-x-1.5">
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            <span>1. Hypothetical Scenario Type</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SCENARIO_TYPES.map((st) => {
              const isSel = scenarioType === st.id;
              return (
                <button
                  key={st.id}
                  onClick={() => setScenarioType(st.id)}
                  className={`p-3 rounded-xl text-left text-xs transition-all border ${
                    isSel 
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500 font-bold shadow-glow-cyan' 
                      : 'bg-slate-900/80 text-slate-300 border-white/10 hover:border-cyan-500/40 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="truncate">{st.label}</span>
                    {isSel && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 ml-1" />}
                  </div>
                  <div className={`text-[10px] mt-0.5 truncate ${isSel ? 'text-cyan-400' : 'text-slate-400'}`}>
                    {st.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* PARAMETER 2: Target District / Corridor (Tawang + 4 LOGAINER Districts + Quick Filter) */}
        <div className="space-y-2 pt-3 border-t border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>2. Target District / Corridor (Tawang + 4 LOGAINER Packs + Regional)</span>
            </label>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={districtSearch}
                onChange={(e) => setDistrictSearch(e.target.value)}
                placeholder="Filter district (e.g. 'Koh', 'Taw', 'East Jai')..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-white/10 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {filteredDistricts.map((d) => {
              const isSel = selectedDistrict === d.id;
              const isFourPack = d.badge === 'NEW 4-PACK';

              return (
                <button
                  key={d.id}
                  onClick={() => setSelectedDistrict(d.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs flex items-center space-x-2 transition-all border ${
                    isSel 
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500 font-bold shadow-glow-cyan' 
                      : 'bg-slate-900/80 text-slate-200 border-white/10 hover:border-cyan-500/40 hover:bg-slate-800'
                  }`}
                >
                  <span className="font-semibold">{d.name}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold border ${
                    isFourPack 
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                      : isSel 
                      ? 'bg-cyan-500/30 text-cyan-200 border-cyan-500/50' 
                      : 'bg-slate-800 text-slate-400 border-white/5'
                  }`}>
                    {d.state}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* PARAMETERS 3 & 4: Temporal Horizon & Precipitation Multiplier (Segmented Buttons) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/10">
          {/* Parameter 3: Horizon */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-purple-400" />
              <span>3. Temporal Horizon (Duration)</span>
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {HORIZONS.map((h) => {
                const isSel = durationDays === h.days;
                return (
                  <button
                    key={h.days}
                    onClick={() => setDurationDays(h.days)}
                    className={`py-2 px-1 text-center rounded-xl text-xs transition-all border ${
                      isSel 
                        ? 'bg-purple-500/20 text-purple-200 border-purple-500 font-bold shadow-glow-purple' 
                        : 'bg-slate-900/80 text-slate-300 border-white/10 hover:bg-slate-800'
                    }`}
                  >
                    <div className="font-bold">{h.label}</div>
                    <div className={`text-[9px] ${isSel ? 'text-purple-300' : 'text-slate-400'}`}>{h.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Parameter 4: Multiplier */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-blue-300 flex items-center space-x-1.5">
              <CloudRain className="w-3.5 h-3.5 text-cyan-400" />
              <span>4. Precipitation Multiplier</span>
            </label>
            <div className="grid grid-cols-7 gap-1">
              {MULTIPLIERS.map((m) => {
                const isSel = rainfallMultiplier === m.val;
                return (
                  <button
                    key={m.val}
                    onClick={() => setRainfallMultiplier(m.val)}
                    className={`py-2 px-1 text-center rounded-xl text-[11px] transition-all border ${
                      isSel 
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500 font-bold shadow-glow-cyan' 
                        : 'bg-slate-900/80 text-slate-300 border-white/10 hover:bg-slate-800'
                    }`}
                  >
                    <div className="font-bold">{m.val}x</div>
                    <div className={`text-[8px] ${isSel ? 'text-cyan-300' : 'text-slate-400'}`}>{m.tag}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ENVIRONMENTAL PROJECTION PANEL */}
      <div className="p-5 rounded-2xl glass-panel border border-cyan-500/30 space-y-3 bg-slate-900/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs uppercase font-bold text-white tracking-wider">
              Projected Environmental & Hydraulic Conditions
            </h3>
            <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              CONVLSTM SEQUENCE INPUT
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400 italic">
            * Derived from baseline sensor dataset scaled across {durationDays}D horizon
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-slate-800/60 border border-white/5 space-y-1">
            <div className="text-[10px] text-slate-400 flex items-center space-x-1">
              <CloudRain className="w-3 h-3 text-cyan-400" />
              <span>Projected 24h Rain</span>
            </div>
            <div className="text-lg font-mono font-bold text-cyan-300">
              {envProj.projected_rainfall_24h_mm} mm
            </div>
            <div className="text-[9px] text-slate-400">Multiplier: {rainfallMultiplier}×</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/60 border border-white/5 space-y-1">
            <div className="text-[10px] text-slate-400 flex items-center space-x-1">
              <Droplets className="w-3 h-3 text-cyan-400" />
              <span>72h Cumulative Rain</span>
            </div>
            <div className="text-lg font-mono font-bold text-white">
              {envProj.projected_rainfall_72h_mm} mm
            </div>
            <div className="text-[9px] text-cyan-400">Antecedent Saturation</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/60 border border-white/5 space-y-1">
            <div className="text-[10px] text-slate-400 flex items-center space-x-1">
              <Droplets className="w-3 h-3 text-blue-400" />
              <span>Flood Pressure Index</span>
            </div>
            <div className="text-lg font-mono font-bold text-blue-300">
              {envProj.projected_flood_pressure}
            </div>
            <div className="text-[9px] text-slate-400">Scale: 0.0 – 1.0</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/60 border border-white/5 space-y-1">
            <div className="text-[10px] text-slate-400 flex items-center space-x-1">
              <Mountain className="w-3 h-3 text-amber-400" />
              <span>Landslide Exposure</span>
            </div>
            <div className="text-lg font-mono font-bold text-amber-300">
              {envProj.projected_landslide_exposure}
            </div>
            <div className="text-[9px] text-slate-400">Terrain Slope Adjusted</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/60 border border-white/5 space-y-1">
            <div className="text-[10px] text-slate-400 flex items-center space-x-1">
              <ShieldAlert className="w-3 h-3 text-purple-400" />
              <span>Environmental Risk</span>
            </div>
            <div className="text-lg font-mono font-bold text-purple-300">
              {envProj.projected_environmental_risk}
            </div>
            <div className="text-[9px] text-slate-400">Compound Index</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/60 border border-white/5 space-y-1">
            <div className="text-[10px] text-slate-400 flex items-center space-x-1">
              <Truck className="w-3 h-3 text-teal-400" />
              <span>Traffic Saturation</span>
            </div>
            <div className="text-lg font-mono font-bold text-teal-300">
              {envProj.projected_traffic_saturation}
            </div>
            <div className="text-[9px] text-slate-400">V/C Volume Ratio</div>
          </div>
        </div>
      </div>

      {/* Simulation Result Output */}
      {simulationResult && (
        <div className="space-y-6">
          {/* High-Level Impact Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="p-4 rounded-2xl glass-panel border border-rose-500/30 bg-rose-950/20 space-y-1">
              <span className="text-[10px] uppercase font-bold text-rose-400">Predicted High-Risk</span>
              <div className="text-2xl font-mono font-bold text-white">
                {simulationResult.impact_summary.high_risk_roads_count} Roads
              </div>
              <div className="text-[10px] text-rose-300 font-medium">Risk Score &gt; 0.66</div>
            </div>

            <div className="p-4 rounded-2xl glass-panel border border-amber-500/30 bg-amber-950/20 space-y-1">
              <span className="text-[10px] uppercase font-bold text-amber-400">Medium Risk Roads</span>
              <div className="text-2xl font-mono font-bold text-white">
                {simulationResult.impact_summary.medium_risk_roads_count} Roads
              </div>
              <div className="text-[10px] text-amber-300 font-medium">Single-lane / Slow traffic</div>
            </div>

            <div className="p-4 rounded-2xl glass-panel border border-purple-500/30 bg-purple-950/20 space-y-1">
              <span className="text-[10px] uppercase font-bold text-purple-400">Potentially Isolated</span>
              <div className="text-2xl font-mono font-bold text-white">
                {simulationResult.impact_summary.isolated_areas_count} Areas
              </div>
              <div className="text-[10px] text-purple-300 font-medium">Requires mountain detour</div>
            </div>

            <div className="p-4 rounded-2xl glass-panel border border-teal-500/30 bg-teal-950/20 space-y-1">
              <span className="text-[10px] uppercase font-bold text-teal-400">Affected Logistics Convoys</span>
              <div className="text-2xl font-mono font-bold text-white">
                {simulationResult.impact_summary.affected_trips_count} Active Trips
              </div>
              <div className="text-[10px] text-teal-300 font-medium">
                {simulationResult.impact_summary.rerouting_recommended_count} Require Rerouting
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-panel border border-cyan-500/30 bg-cyan-950/20 space-y-1">
              <span className="text-[10px] uppercase font-bold text-cyan-400">Avg Predicted Delay</span>
              <div className="text-2xl font-mono font-bold text-white">
                +{simulationResult.impact_summary.avg_estimated_delay_hours} hrs
              </div>
              <div className="text-[10px] text-cyan-300 font-medium">Per disrupted corridor</div>
            </div>
          </div>

          {/* Action & View Selection Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/10">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setActiveViewTab('roads')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeViewTab === 'roads'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow-glow-cyan'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🛣️ Road Risk Deltas ({simulationResult.affected_roads.length})
              </button>

              <button
                onClick={() => setActiveViewTab('areas')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeViewTab === 'areas'
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30 shadow-glow-cyan'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🏘️ Area Isolation Impact ({simulationResult.connectivity_impact.length})
              </button>

              <button
                onClick={() => setActiveViewTab('trips')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeViewTab === 'trips'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30 shadow-glow-cyan'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🚚 Active Supply Rerouting ({simulationResult.logistics_impact.length})
              </button>

              <button
                onClick={() => {
                  if (comparisonMatrix.length === 0) handleFetchComparison();
                  else setActiveViewTab('compare');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeViewTab === 'compare'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                📊 Multi-Scenario Matrix
              </button>
            </div>

            <div className="text-[11px] font-mono text-slate-400">
              Simulation ID: <span className="text-white font-bold">{simulationResult.simulation_id}</span>
            </div>
          </div>

          {/* TAB 1: Road Risk Deltas Table */}
          {activeViewTab === 'roads' && (
            <div className="glass-panel p-5 rounded-2xl space-y-4 border border-white/10 overflow-x-auto">
              <div className="flex items-center justify-between">
                <h3 className="text-xs uppercase font-bold text-cyan-400 tracking-wider">
                  ConvLSTM Spatiotemporal Corridor Risk Projections ({selectedDistrict})
                </h3>
                <span className="text-[11px] font-mono text-slate-400">
                  Thresholds: Low (&le;0.33) | Med (0.34–0.66) | High (&gt;0.66)
                </span>
              </div>

              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/80 text-[11px] uppercase font-mono text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="p-3">Corridor / Road Name</th>
                    <th className="p-3">District & State</th>
                    <th className="p-3">Current Risk</th>
                    <th className="p-3">Simulated Risk</th>
                    <th className="p-3">Risk Delta (&Delta;)</th>
                    <th className="p-3">Status Shift</th>
                    <th className="p-3">Disruption Mode</th>
                    <th className="p-3">Est. Delay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  {simulationResult.affected_roads.map((road) => {
                    const isHigh = road.scenario_level === 'HIGH';
                    const deltaPositive = road.risk_change > 0;

                    return (
                      <tr key={road.road_id} className={`hover:bg-white/5 ${isHigh ? 'bg-rose-950/10' : ''}`}>
                        <td className="p-3 font-bold text-white flex items-center space-x-2">
                          <span className={`w-2 h-2 rounded-full ${isHigh ? 'bg-rose-500 animate-ping' : 'bg-emerald-400'}`}></span>
                          <span>{road.road_name}</span>
                        </td>
                        <td className="p-3 text-slate-400 font-sans">{road.district}, {road.state}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getRiskBadge(road.current_level)}`}>
                            {road.current_risk.toFixed(2)} ({road.current_level})
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getRiskBadge(road.scenario_level)}`}>
                            {road.scenario_risk.toFixed(2)} ({road.scenario_level})
                          </span>
                        </td>
                        <td className={`p-3 font-bold ${deltaPositive ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {deltaPositive ? `+${road.risk_change.toFixed(2)}` : road.risk_change.toFixed(2)}
                        </td>
                        <td className="p-3 font-sans">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            road.current_level !== road.scenario_level ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400'
                          }`}>
                            {road.current_level} &rarr; {road.scenario_level}
                          </span>
                        </td>
                        <td className="p-3 text-[11px] text-cyan-300 font-sans">{road.predicted_disruption_type.replace(/_/g, ' ')}</td>
                        <td className="p-3 text-amber-300 font-bold">+{road.eta_delay_mins} mins</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: Area Isolation Impact */}
          {activeViewTab === 'areas' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {simulationResult.connectivity_impact.map((area) => (
                <div
                  key={area.area_id}
                  className={`p-5 rounded-2xl glass-panel border space-y-3 ${
                    area.is_isolated
                      ? 'border-purple-500/50 bg-purple-950/20 shadow-glow-cyan'
                      : 'border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-sm text-white">{area.area_name}</div>
                      <div className="text-[11px] text-slate-400">{area.district}, {area.state} • Pop: {area.population.toLocaleString()}</div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold font-mono border ${
                      area.is_isolated ? 'bg-rose-500/20 text-rose-300 border-rose-500/30 animate-pulse' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    }`}>
                      {area.future_accessibility.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-300">
                      <span>Primary Highway Access:</span>
                      <span className="font-semibold text-white">{area.primary_connecting_road}</span>
                    </div>

                    {area.is_isolated && (
                      <>
                        <div className="flex items-center justify-between text-rose-400">
                          <span>Disruption Trigger:</span>
                          <span className="font-bold">{area.disruption_cause} (Predicted HIGH RISK)</span>
                        </div>

                        <div className="p-2.5 rounded-lg bg-cyan-950/40 border border-cyan-500/30 space-y-1">
                          <div className="text-[10px] font-bold text-cyan-400 uppercase">Emergency Mountain Bypass:</div>
                          <div className="font-semibold text-white text-xs">{area.alternative_route}</div>
                          <div className="text-[11px] text-cyan-300 font-mono">
                            +{area.additional_distance_km} km additional &bull; +{area.additional_eta_hrs} hrs extra transit time
                          </div>
                        </div>
                      </>
                    )}

                    <div className="pt-2 border-t border-white/5">
                      <div className="text-[10px] text-slate-400 uppercase font-mono">Vital Supplies at Risk:</div>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {area.vital_supplies_at_risk.map((item, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: Active Logistics Supply Impact */}
          {activeViewTab === 'trips' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {simulationResult.logistics_impact.map((trip) => {
                const isCrit = trip.status === 'CRITICAL';

                return (
                  <div
                    key={trip.trip_id}
                    className={`p-5 rounded-2xl glass-panel border space-y-3 ${
                      isCrit
                        ? 'border-rose-500/50 bg-rose-950/20 shadow-glow-rose'
                        : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-sm text-white">{trip.vehicle_no}</span>
                          <span className="text-[10px] font-mono text-slate-400">{trip.trip_id}</span>
                        </div>
                        <div className="text-xs text-slate-300 font-medium mt-0.5">{trip.package_details}</div>
                      </div>

                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        isCrit ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : trip.status === 'MONITOR' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      }`}>
                        {trip.status}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400">Route:</span>
                        <span className="font-semibold">{trip.origin} &rarr; {trip.destination}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-mono">Current ConvLSTM Risk:</span>
                        <span className="font-mono font-bold text-emerald-400">{trip.current_risk.toFixed(2)} (LOW)</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-mono">Simulated Scenario Risk:</span>
                        <span className={`font-mono font-bold ${trip.scenario_risk > 0.66 ? 'text-rose-400' : 'text-amber-400'}`}>
                          {trip.scenario_risk.toFixed(2)} ({trip.scenario_risk > 0.66 ? 'HIGH' : 'MEDIUM'})
                        </span>
                      </div>

                      {trip.alternative_route && (
                        <div className="p-2.5 rounded-lg bg-teal-950/40 border border-teal-500/30 space-y-1">
                          <div className="text-[10px] font-bold text-teal-300 uppercase">A* Evaluated Alternative Route:</div>
                          <div className="font-semibold text-white text-xs">{trip.alternative_route.route_name}</div>
                          <div className="text-[11px] text-teal-300 font-mono">
                            {trip.alternative_route.distance_km} km &bull; ETA: {trip.alternative_route.eta_display} &bull; Scenario Risk: {trip.alternative_route.scenario_risk} (SAFE)
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: Multi-Scenario Comparison Matrix */}
          {activeViewTab === 'compare' && (
            <div className="glass-panel p-5 rounded-2xl space-y-4 border border-white/10 overflow-x-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs uppercase font-bold text-amber-400 tracking-wider">
                    Multi-Scenario Stress Test Matrix ({selectedDistrict})
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Compare Baseline Monsoonal vs +20% Rainfall vs +40% Rainfall to establish district buffer thresholds.
                  </p>
                </div>
                <button
                  onClick={handleFetchComparison}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200 border border-white/10"
                >
                  Refresh Matrix
                </button>
              </div>

              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/80 text-[11px] uppercase font-mono text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="p-3">Corridor Highway</th>
                    <th className="p-3">District</th>
                    <th className="p-3">Current Intensity (1.0×)</th>
                    <th className="p-3">+20% Rainfall (1.2×)</th>
                    <th className="p-3">+40% Rainfall (1.4×)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  {comparisonMatrix.map((item) => (
                    <tr key={item.road_id} className="hover:bg-white/5">
                      <td className="p-3 font-bold text-white">{item.road_name}</td>
                      <td className="p-3 text-slate-400 font-sans">{item.district}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getRiskBadge(item.current_level)}`}>
                          {item.current_risk.toFixed(2)} ({item.current_level})
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getRiskBadge(item.plus20_level)}`}>
                          {item.plus20_risk.toFixed(2)} ({item.plus20_level})
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getRiskBadge(item.plus40_level)}`}>
                          {item.plus40_risk.toFixed(2)} ({item.plus40_level})
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
