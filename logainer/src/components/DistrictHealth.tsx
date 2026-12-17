import React, { useState } from 'react';
import { 
  Building2, 
  Activity, 
  AlertOctagon, 
  CheckCircle2, 
  Fuel, 
  Wheat, 
  Droplet, 
  Plane, 
  Filter,
  Search
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { useLanguage } from '../context/LanguageContext';

export const DistrictHealth: React.FC = () => {
  const { districtsHealth } = useLogistics();
  const { t } = useLanguage();

  const [selectedState, setSelectedState] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filteredDistricts = districtsHealth.filter((d) => {
    const matchesState = selectedState === 'ALL' || d.state.toLowerCase() === selectedState.toLowerCase();
    const matchesSearch = d.name.toLowerCase().includes(searchTerm.toLowerCase()) || d.state.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesState && matchesSearch;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'HEALTHY':
        return { label: 'Optimal Buffer', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' };
      case 'WARNING':
        return { label: 'Moderate Vulnerability', color: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
      case 'ADVISORY':
        return { label: 'Advisory Active', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' };
      case 'CRITICAL_DEFICIT':
        return { label: 'CRITICAL DEFICIT', color: 'bg-rose-600 text-white font-bold animate-pulse' };
      default:
        return { label: 'Monitored', color: 'bg-slate-800 text-slate-300 border-white/10' };
    }
  };

  const criticalCount = districtsHealth.filter(d => d.status === 'CRITICAL_DEFICIT').length;
  const warningCount = districtsHealth.filter(d => d.status === 'WARNING').length;
  const healthyCount = districtsHealth.filter(d => d.status === 'HEALTHY').length;

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
            <Building2 className="w-6 h-6 text-cyan-400" />
            <span>District Connectivity & Essential Supply Index</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time multi-dimensional assessment of district isolation, buffer stocks, and healthcare accessibility across 8 NER states.
          </p>
        </div>

        {/* Quick KPI Stat Chips */}
        <div className="flex items-center space-x-2 font-mono text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-emerald-500/40 text-emerald-400 font-bold">
            {healthyCount} Normal
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-amber-500/40 text-amber-300 font-bold">
            {warningCount} Vulnerable
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-rose-500/40 text-rose-400 font-bold">
            {criticalCount} Critical
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl glass-panel border border-cyan-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-cyan-400" />
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All 8 NER States</option>
            <option value="Arunachal Pradesh">Arunachal Pradesh</option>
            <option value="Assam">Assam</option>
            <option value="Manipur">Manipur</option>
            <option value="Meghalaya">Meghalaya</option>
            <option value="Mizoram">Mizoram</option>
            <option value="Nagaland">Nagaland</option>
            <option value="Sikkim">Sikkim</option>
            <option value="Tripura">Tripura</option>
          </select>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search district, state, headquarters..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-white/10 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* District Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDistricts.map((d) => {
          const badge = getStatusBadge(d.status);
          const isCrit = d.status === 'CRITICAL_DEFICIT';

          return (
            <div
              key={d.district_id}
              className={`p-5 rounded-2xl glass-panel border space-y-4 shadow-sm transition-all hover:border-cyan-500/50 ${
                isCrit ? 'border-rose-500/50 bg-rose-950/20' : 'border-white/10'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-base text-white flex items-center space-x-2">
                    <span>{d.name}</span>
                  </h3>
                  <div className="text-xs text-slate-400 mt-0.5">{d.headquarters}, {d.state}</div>
                </div>

                <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold border ${badge.color}`}>
                  {badge.label}
                </span>
              </div>

              {/* Health Score Metric */}
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Logistics Connectivity Index:</span>
                  <span className="font-mono font-bold text-white text-sm">{d.connectivity_index}%</span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      d.connectivity_index > 70 ? 'bg-emerald-400' :
                      d.connectivity_index > 40 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${d.connectivity_index}%` }}
                  />
                </div>
              </div>

              {/* Supply Reserves Grid */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-white/5 space-y-0.5">
                  <div className="text-[10px] text-slate-400 flex items-center justify-center space-x-1">
                    <Droplet className="w-3 h-3 text-cyan-400" />
                    <span>Oxygen</span>
                  </div>
                  <div className={`font-bold ${d.oxygen_days < 3 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {d.oxygen_days}d buffer
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-white/5 space-y-0.5">
                  <div className="text-[10px] text-slate-400 flex items-center justify-center space-x-1">
                    <Wheat className="w-3 h-3 text-amber-400" />
                    <span>Grains</span>
                  </div>
                  <div className="font-bold text-white">{d.grain_stock_tonnes}T</div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-white/5 space-y-0.5">
                  <div className="text-[10px] text-slate-400 flex items-center justify-center space-x-1">
                    <Fuel className="w-3 h-3 text-emerald-400" />
                    <span>Fuel</span>
                  </div>
                  <div className="font-bold text-white">{d.diesel_reserves_days}d</div>
                </div>
              </div>

              {/* Airlift Recommendation for Isolated Districts */}
              {d.oxygen_days < 2.5 && (
                <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-xs text-rose-300 flex items-center justify-between">
                  <span className="flex items-center space-x-1.5 font-semibold">
                    <Plane className="w-3.5 h-3.5" />
                    <span>Emergency Supply Lift Required</span>
                  </span>
                  <span className="font-mono font-bold text-[10px] uppercase">NDRF ACT</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
