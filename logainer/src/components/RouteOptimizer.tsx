import React, { useState, useEffect } from 'react';
import { 
  Navigation, 
  MapPin, 
  ShieldCheck, 
  AlertTriangle, 
  Clock, 
  Zap, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles,
  Package,
  Layers,
  Activity,
  Truck,
  UserCheck,
  Fuel,
  XCircle,
  Building,
  Radio,
  Send,
  Eye
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { CandidateRoute, SafeHaltLocation, TripItem } from '../types';

export const RouteOptimizer: React.FC = () => {
  const { hubs, chokepoints, setActiveRouteResult, addToast } = useLogistics();
  const { t } = useLanguage();

  // Route Query State
  const [originId, setOriginId] = useState<string>('GHY');
  const [destId, setDestId] = useState<string>('TWG');
  const [commodityType, setCommodityType] = useState<string>('ESSENTIAL_MEDICINES');
  const [packageDetails, setPackageDetails] = useState<string>('1000 Units Emergency Vaccine Cold Packs');
  const [driverId, setDriverId] = useState<string>('DRV-102');
  const [driverName, setDriverName] = useState<string>('Driver 102 (Tenzing Norbu)');
  const [vehicleId, setVehicleId] = useState<string>('TRUCK-TN-402');
  const [vehicleNo, setVehicleNo] = useState<string>('Truck TN-XX-XXXX');
  const [priorityLevel, setPriorityLevel] = useState<'NORMAL' | 'HIGH' | 'EMERGENCY'>('EMERGENCY');
  const [avoidChokepoints, setAvoidChokepoints] = useState<string[]>(['CP-01', 'CP-02']);
  
  const [isComputing, setIsComputing] = useState<boolean>(false);
  const [candidateRoutes, setCandidateRoutes] = useState<CandidateRoute[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('ROUTE-B');
  const [recommendationJustification, setRecommendationJustification] = useState<string>('');
  
  // Trip & Driver Flow State
  const [activeTrip, setActiveTrip] = useState<TripItem | null>(null);
  const [isCreatingTrip, setIsCreatingTrip] = useState<boolean>(false);
  const [driverStatus, setDriverStatus] = useState<'PENDING' | 'ACCEPTED' | 'REJECTED'>('PENDING');
  const [safeHalts, setSafeHalts] = useState<SafeHaltLocation[]>([]);
  const [selectedHalt, setSelectedHalt] = useState<SafeHaltLocation | null>(null);

  const handleComputeRoutes = async () => {
    if (originId === destId) {
      addToast('WARNING', 'Invalid Destination', 'Origin and Destination logistics hubs cannot be identical.');
      return;
    }

    setIsComputing(true);
    try {
      const res = await api.optimizeRoute(
        originId, 
        destId, 
        avoidChokepoints, 
        priorityLevel === 'EMERGENCY',
        commodityType,
        priorityLevel
      );
      
      const routes = res.routes;
      if (routes && routes.candidate_routes) {
        setCandidateRoutes(routes.candidate_routes);
        const best = routes.candidate_routes.find(r => r.is_recommended) || routes.candidate_routes[0];
        if (best) setSelectedRouteId(best.route_id);
        setRecommendationJustification(routes.recommendation_justification || '');
        setActiveRouteResult(routes);
        addToast('SUCCESS', 'Candidate Routes Generated', 'ConvLSTM Spatiotemporal model evaluated 3 feasible corridors.');
      }
    } catch (e: any) {
      addToast('CRITICAL', 'Computation Error', e.message || 'Failed to compute candidate routes.');
    } finally {
      setIsComputing(false);
    }
  };

  const handleCreateAndAssignTrip = async () => {
    setIsCreatingTrip(true);
    try {
      const res = await api.createTrip({
        origin_id: originId,
        destination_id: destId,
        commodity_type: commodityType,
        package_details: packageDetails,
        driver_id: driverId,
        driver_name: driverName,
        vehicle_id: vehicleId,
        vehicle_no: vehicleNo,
        priority: priorityLevel,
        assigned_route_id: selectedRouteId
      });

      if (res && res.trip) {
        setActiveTrip(res.trip);
        setDriverStatus('PENDING');
        setSafeHalts([]);
        setSelectedHalt(null);
        addToast('SUCCESS', 'Trip Created & Assigned', `Trip ${res.trip.trip_id} assigned to ${driverName}. Awaiting driver response in Driver App.`);
      }
    } catch (e: any) {
      addToast('CRITICAL', 'Trip Creation Failed', e.message || 'Unable to create trip.');
    } finally {
      setIsCreatingTrip(false);
    }
  };

  const handleSimulateDriverDecision = async (decision: 'ACCEPT' | 'REJECT') => {
    if (!activeTrip) return;
    try {
      const res = await api.driverDecision(activeTrip.trip_id, decision, {
        driver_lat: 26.8500,
        driver_lng: 92.6500,
        reason: decision === 'REJECT' ? 'Severe rainfall & active rockfall hazard observed on ascent' : undefined
      });

      if (decision === 'ACCEPT') {
        setDriverStatus('ACCEPTED');
        setActiveTrip(res.trip);
        addToast('SUCCESS', 'Driver Accepted Route', 'Navigation started. Live GPS tracking active on Admin Fleet Console.');
      } else {
        setDriverStatus('REJECTED');
        setActiveTrip(res.trip);
        setSafeHalts(res.safe_halt_locations || []);
        addToast('WARNING', 'Driver Rejected Suggested Route', 'Displaying nearby certified safe halt locations for driver selection.');
      }
    } catch (e: any) {
      addToast('CRITICAL', 'Driver Action Failed', e.message || 'Unable to update driver response.');
    }
  };

  const handleSelectHalt = (halt: SafeHaltLocation) => {
    setSelectedHalt(halt);
    addToast('INFO', 'Safe Halt Confirmed', `Driver routed to secure halt: ${halt.name} (${halt.district}).`);
  };

  useEffect(() => {
    handleComputeRoutes();
  }, []);

  const selectedCandidate = candidateRoutes.find(r => r.route_id === selectedRouteId) || candidateRoutes[0];

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
              <Navigation className="w-6 h-6 text-cyan-400" />
              <span>Real-Time Route & Trip Management Center</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">
              ConvLSTM + OSRM INTELLIGENCE
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Generate multiple candidate routes, compare ConvLSTM risk scores & ETA, assign trips to drivers, and manage safe halts.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleComputeRoutes}
            disabled={isComputing}
            className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-glow-cyan flex items-center space-x-2 transition-all disabled:opacity-50"
          >
            <Sparkles className={`w-4 h-4 ${isComputing ? 'animate-spin' : ''}`} />
            <span>{isComputing ? 'Evaluating Candidates...' : 'Generate Candidate Routes'}</span>
          </button>
        </div>
      </div>

      {/* Trip Creation Form & Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Trip Creation Form (Left Column) */}
        <div className="lg:col-span-5 bg-slate-900/60 backdrop-blur-md rounded-2xl border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Package className="w-4 h-4 text-cyan-400" />
              <span>Admin Create Trip & Assignment</span>
            </h3>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
              STEP 1: TRIP SETUP
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">Source / Pickup</label>
              <select
                value={originId}
                onChange={(e) => setOriginId(e.target.value)}
                className="w-full bg-slate-800 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="GHY">Guwahati Terminal (Kamrup)</option>
                <option value="TEZ">Tezpur Transit Depot (Sonitpur)</option>
                <option value="SHL">Shillong Hub (Meghalaya)</option>
                <option value="SLG">Siliguri Gateway (West Bengal)</option>
                <option value="JOR">Jorhat Supply Depot (Assam)</option>
                <option value="DMP">Dimapur Railhead (Nagaland)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">Destination / Drop</label>
              <select
                value={destId}
                onChange={(e) => setDestId(e.target.value)}
                className="w-full bg-slate-800 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="TWG">Tawang Forward Base (Arunachal)</option>
                <option value="AZL">Aizawl Terminal (Mizoram)</option>
                <option value="GTK">Gangtok Central Hub (Sikkim)</option>
                <option value="IMP">Imphal Valley Depot (Manipur)</option>
                <option value="KHM">Kohima Station (Nagaland)</option>
                <option value="SIL">Silchar Barak Hub (Assam)</option>
              </select>
            </div>
          </div>

          {/* Commodity Details */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">Commodity Type</label>
              <select
                value={commodityType}
                onChange={(e) => setCommodityType(e.target.value)}
                className="w-full bg-slate-800 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="ESSENTIAL_MEDICINES">Essential Medicines & Cold-Chain</option>
                <option value="FOOD_GRAINS">Food Grains & PDS Rations</option>
                <option value="AGRICULTURAL_PRODUCE">Agricultural Produce & Perishables</option>
                <option value="CONSTRUCTION_MATERIALS">Construction Materials & Cement</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">Trip Priority</label>
              <select
                value={priorityLevel}
                onChange={(e) => setPriorityLevel(e.target.value as any)}
                className="w-full bg-slate-800 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-bold"
              >
                <option value="NORMAL" className="text-slate-200">Standard Freight (Normal)</option>
                <option value="HIGH" className="text-amber-400">High Priority Corridor</option>
                <option value="EMERGENCY" className="text-rose-400">🚨 Emergency Lifeline Protocol</option>
              </select>
            </div>
          </div>

          {/* Package Details */}
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1">Package / Consignment Description</label>
            <input
              type="text"
              value={packageDetails}
              onChange={(e) => setPackageDetails(e.target.value)}
              className="w-full bg-slate-800 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              placeholder="e.g. 1000 Units Emergency Vaccine Cold Packs"
            />
          </div>

          {/* Driver & Vehicle Selection */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">Assigned Driver</label>
              <select
                value={driverId}
                onChange={(e) => {
                  setDriverId(e.target.value);
                  setDriverName(e.target.options[e.target.selectedIndex].text);
                }}
                className="w-full bg-slate-800 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="DRV-102">Driver 102 (Tenzing Norbu)</option>
                <option value="DRV-105">Driver 105 (Rajesh Gogoi)</option>
                <option value="DRV-108">Driver 108 (Lalthanzama)</option>
                <option value="DRV-112">Driver 112 (Bikash Debbarma)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">Assigned Vehicle</label>
              <select
                value={vehicleId}
                onChange={(e) => {
                  setVehicleId(e.target.value);
                  setVehicleNo(e.target.options[e.target.selectedIndex].text);
                }}
                className="w-full bg-slate-800 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="TRUCK-TN-402">Truck TN-XX-XXXX (All-Weather Heavy)</option>
                <option value="TRUCK-AS-101">Truck AS-01-EC-9081 (Cold-Reefer)</option>
                <option value="TRUCK-ML-204">Truck ML-05-D-4412 (4x4 Mountain Axle)</option>
                <option value="TRUCK-AR-303">Truck AR-02-B-1189 (Emergency Recovery)</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={handleCreateAndAssignTrip}
              disabled={isCreatingTrip}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-500/20 flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isCreatingTrip ? 'Assigning Trip...' : 'Create Trip & Assign to Driver'}</span>
            </button>
          </div>
        </div>

        {/* Candidate Routes Comparison Table (Right Column) */}
        <div className="lg:col-span-7 bg-slate-900/60 backdrop-blur-md rounded-2xl border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Layers className="w-4 h-4 text-purple-400" />
              <span>Multi-Candidate Route Ranking & ConvLSTM Safety Scoring</span>
            </h3>
            <span className="text-[10px] font-mono text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
              STEP 2: ROUTE SELECTION
            </span>
          </div>

          {/* Justification Banner */}
          {recommendationJustification && (
            <div className="p-3 rounded-xl bg-slate-800/80 border border-cyan-500/30 text-xs text-slate-200 flex items-start space-x-2.5">
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-cyan-300">Decision Engine Rationale: </span>
                <span>{recommendationJustification}</span>
              </div>
            </div>
          )}

          {/* Candidate Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 text-[11px] uppercase tracking-wider font-bold">
                  <th className="py-2.5 px-3">Route</th>
                  <th className="py-2.5 px-3">Distance</th>
                  <th className="py-2.5 px-3">ETA</th>
                  <th className="py-2.5 px-3">ConvLSTM Risk</th>
                  <th className="py-2.5 px-3">Road / Bridge Status</th>
                  <th className="py-2.5 px-3">Recommendation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {candidateRoutes.map((route) => {
                  const isSelected = route.route_id === selectedRouteId;
                  const isRec = route.recommendation === 'RECOMMENDED';
                  const isAvoid = route.recommendation === 'AVOID';

                  return (
                    <tr 
                      key={route.route_id}
                      onClick={() => setSelectedRouteId(route.route_id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected 
                          ? 'bg-cyan-500/15 border-l-4 border-l-cyan-400' 
                          : 'hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-3 px-3">
                        <div className="font-bold text-white flex items-center space-x-1.5">
                          <span>{route.name}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">{route.route_id}</span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-200">
                        {route.distance_km} km
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-cyan-300">
                        {route.eta_display}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          route.risk_level === 'HIGH' 
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' 
                            : route.risk_level === 'MEDIUM'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}>
                          {route.risk_score} ({route.risk_level})
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-300 text-[11px]">
                        {route.road_bridge_status}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center space-x-1 ${
                          isRec 
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' 
                            : isAvoid
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                        }`}>
                          <span>{route.recommendation_badge}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Selected Route Waypoints Preview */}
          {selectedCandidate && (
            <div className="p-3.5 rounded-xl bg-slate-800/50 border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300 flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Selected Corridor Waypoints: {selectedCandidate.name}</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  Elevation Gain: {selectedCandidate.elevation_gain_m}m | Fuel Est: {selectedCandidate.fuel_estimate_litres} L
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedCandidate.waypoints?.map((wp, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded bg-slate-700/60 border border-white/5 text-[10px] text-slate-200 font-mono flex items-center space-x-1">
                    <span>{wp.name}</span>
                    {idx < (selectedCandidate.waypoints?.length || 0) - 1 && <ArrowRight className="w-2.5 h-2.5 text-slate-500 ml-1" />}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Driver Decision Flow & Safe Halt Locations Section */}
      {activeTrip && (
        <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-cyan-500/30 p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <Truck className="w-5 h-5 text-cyan-400" />
                  <span>Active Trip Dispatched: {activeTrip.trip_id}</span>
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Assigned Route: <strong className="text-cyan-300">{activeTrip.assigned_route_name}</strong> | Driver: <strong>{activeTrip.driver_name}</strong> | Vehicle: <strong>{activeTrip.vehicle_no}</strong>
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold font-mono ${
                driverStatus === 'ACCEPTED' 
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                  : driverStatus === 'REJECTED'
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse'
              }`}>
                DRIVER STATUS: {driverStatus}
              </span>
            </div>
          </div>

          {/* Driver Simulation Action Triggers */}
          <div className="p-4 rounded-xl bg-slate-800/60 border border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-white flex items-center space-x-2">
                <Radio className="w-4 h-4 text-cyan-400" />
                <span>Separate Driver Mobile App Signal Simulator</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Simulate driver accepting recommended route (starts navigation) or rejecting route (system finds nearby safe halt locations).
              </p>
            </div>

            <div className="flex items-center space-x-3 shrink-0">
              <button
                onClick={() => handleSimulateDriverDecision('ACCEPT')}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-lg shadow-emerald-500/20 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Driver Accepts Route</span>
              </button>

              <button
                onClick={() => handleSimulateDriverDecision('REJECT')}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-lg shadow-rose-500/20 transition-all"
              >
                <XCircle className="w-4 h-4" />
                <span>Driver Rejects Route</span>
              </button>
            </div>
          </div>

          {/* If Driver Accepted */}
          {driverStatus === 'ACCEPTED' && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold text-sm text-emerald-300">Driver Accepted Route — Navigation Active</div>
                <p className="text-slate-300">
                  GPS telemetry is streaming via WebSockets. Convoy speed is 42 km/h. Live route progress and mid-trip disruption monitoring active on the GIS Map and Live Fleet Monitoring consoles.
                </p>
              </div>
            </div>
          )}

          {/* If Driver Rejected -> Display Nearby Safe Halt Locations */}
          {driverStatus === 'REJECTED' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm text-rose-300">Route Rejected by Driver — Nearby Safe Halt Locations Located</div>
                  <p className="text-slate-300 mt-0.5">
                    The driver reported terrain hazards and rejected the suggested path. As per safety protocols, the system does not automatically select another route; instead, nearby certified safe halts have been identified below.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {safeHalts.map((halt) => {
                  const isHaltSelected = selectedHalt?.id === halt.id;
                  return (
                    <div 
                      key={halt.id}
                      onClick={() => handleSelectHalt(halt)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer ${
                        isHaltSelected
                          ? 'bg-cyan-500/20 border-cyan-400 ring-2 ring-cyan-400/30'
                          : 'bg-slate-800/80 border-white/10 hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                        <div className="flex items-center space-x-2">
                          <Building className="w-4 h-4 text-cyan-400" />
                          <span className="font-bold text-white text-xs">{halt.name}</span>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-700 text-slate-300">
                          {halt.distance_from_vehicle_km} km away
                        </span>
                      </div>

                      <div className="mt-2 space-y-1.5 text-[11px] text-slate-300">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Location:</span>
                          <span className="font-semibold">{halt.district}, {halt.state}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Capacity:</span>
                          <span className="font-mono text-cyan-300">{halt.capacity_trucks} Trucks</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Safety Rating:</span>
                          <span className="font-mono font-bold text-emerald-400">{halt.safety_rating}/100</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">ETA to Halt:</span>
                          <span className="font-mono font-bold text-amber-300">{halt.eta_minutes} mins</span>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-white/5 flex flex-wrap gap-1">
                        {halt.amenities?.map((amenity, aIdx) => (
                          <span key={aIdx} className="px-1.5 py-0.5 rounded bg-slate-900/60 text-[9px] text-slate-400 font-mono">
                            {amenity}
                          </span>
                        ))}
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectHalt(halt);
                        }}
                        className={`w-full mt-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          isHaltSelected
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                        }`}
                      >
                        {isHaltSelected ? 'Selected Safe Halt' : 'Direct Driver to This Halt'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
