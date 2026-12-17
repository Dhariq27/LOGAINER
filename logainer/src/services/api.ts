import { 
  LogisticsHub, 
  Chokepoint, 
  DistrictHealth, 
  FleetVehicle, 
  Incident, 
  MLPrediction, 
  OptimizedRoute, 
  CandidateRoute,
  SafeHaltLocation,
  TripItem,
  WeatherStation,
  NERGDI_Assessment,
  CorridorInfo,
  SatelliteMetadata,
  WhatIfScenarioResult,
  WhatIfComparisonItem
} from '../types';

const API_BASE = '/api/v1';

export const api = {
  // Authentication
  login: async (username: string, password: string) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) throw new Error('Authentication failed');
    return res.json();
  },

  // Routes & Network
  getHubs: async (): Promise<LogisticsHub[]> => {
    const res = await fetch(`${API_BASE}/routes/hubs`);
    return res.json();
  },

  getNodes: async () => {
    const res = await fetch(`${API_BASE}/routes/nodes`);
    return res.json();
  },

  // What-If Scenario Simulation
  runWhatIfSimulation: async (payload: {
    scenario_type: string;
    district: string;
    duration_days: number;
    rainfall_multiplier: number;
    traffic_multiplier?: number;
    blocked_road_ids?: string[];
    blocked_bridge_ids?: string[];
  }): Promise<{ success: boolean; message: string; result: WhatIfScenarioResult }> => {
    const res = await fetch(`${API_BASE}/what-if/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  getWhatIfScenarios: async (limit = 10) => {
    const res = await fetch(`${API_BASE}/what-if/scenarios?limit=${limit}`);
    return res.json();
  },

  compareWhatIfScenarios: async (district = 'Tawang', durationDays = 3): Promise<{ success: boolean; comparison_matrix: WhatIfComparisonItem[] }> => {
    const res = await fetch(`${API_BASE}/what-if/compare?district=${encodeURIComponent(district)}&duration_days=${durationDays}`, {
      method: 'POST'
    });
    return res.json();
  },

  getChokepoints: async (): Promise<Chokepoint[]> => {
    const res = await fetch(`${API_BASE}/routes/chokepoints`);
    return res.json();
  },

  updateChokepointStatus: async (cpId: string, status: string, description?: string) => {
    const res = await fetch(`${API_BASE}/routes/chokepoints/${cpId}/status?new_status=${status}${description ? `&description=${encodeURIComponent(description)}` : ''}`, {
      method: 'POST'
    });
    return res.json();
  },

  optimizeRoute: async (
    originId: string, 
    destId: string, 
    avoidChokepoints: string[] = [], 
    isEmergency = false,
    cargoType = 'ESSENTIAL_MEDICINES_COLD_CHAIN',
    priorityLevel = 'EMERGENCY'
  ): Promise<{ 
    routes: { 
      candidate_routes: CandidateRoute[];
      primary_route: OptimizedRoute; 
      ai_optimized_route: OptimizedRoute; 
      emergency_green_route: OptimizedRoute; 
      origin: any; 
      destination: any;
      recommended_route_id?: string;
      recommendation_justification?: string;
      attribution?: string;
      convlstm_model_version?: string;
    } 
  }> => {
    const res = await fetch(`${API_BASE}/routes/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin_id: originId,
        destination_id: destId,
        avoid_chokepoints: avoidChokepoints,
        cargo_type: cargoType,
        priority_level: priorityLevel
      })
    });
    if (!res.ok) throw new Error('Route optimization computation failed');
    return res.json();
  },

  // Trip Management & Safe Halts
  createTrip: async (tripData: {
    origin_id: string;
    destination_id: string;
    commodity_type: string;
    package_details: string;
    driver_id: string;
    driver_name: string;
    vehicle_id: string;
    vehicle_no: string;
    priority: string;
    assigned_route_id?: string;
  }): Promise<{ success: boolean; message: string; trip: TripItem }> => {
    const res = await fetch(`${API_BASE}/routes/trips`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tripData)
    });
    if (!res.ok) throw new Error('Trip creation failed');
    return res.json();
  },

  listTrips: async (status?: string): Promise<{ success: boolean; count: number; trips: TripItem[] }> => {
    const query = status ? `?status=${status}` : '';
    const res = await fetch(`${API_BASE}/routes/trips${query}`);
    return res.json();
  },

  driverDecision: async (tripId: string, decision: 'ACCEPT' | 'REJECT', params?: { driver_lat?: number; driver_lng?: number; reason?: string; selected_halt_id?: string }) => {
    const res = await fetch(`${API_BASE}/routes/trips/${tripId}/driver-response`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision,
        ...params
      })
    });
    return res.json();
  },

  getSafeHalts: async (lat?: number, lng?: number, radiusKm = 150): Promise<SafeHaltLocation[]> => {
    const query = (lat !== undefined && lng !== undefined) ? `?lat=${lat}&lng=${lng}&radius_km=${radiusKm}` : '';
    const res = await fetch(`${API_BASE}/routes/safe-halts${query}`);
    return res.json();
  },

  // AI/ML ConvLSTM Risk Prediction
  predictRisk: async (features: Record<string, any>): Promise<{ 
    status?: string;
    model?: string;
    model_version?: string;
    confidence?: number;
    prediction: MLPrediction; 
    history?: any[];
    model_metadata?: any; 
  }> => {
    const res = await fetch(`${API_BASE}/ml/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(features)
    });
    return res.json();
  },

  getPredictionHistory: async () => {
    const res = await fetch(`${API_BASE}/predictions/history`);
    return res.json();
  },

  getModelStats: async () => {
    const res = await fetch(`${API_BASE}/predictions/model-stats`);
    return res.json();
  },

  submitFeedback: async (feedback: { prediction_id: string; actual_outcome: string; verified_incident_id?: string; notes?: string }) => {
    const res = await fetch(`${API_BASE}/predictions/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(feedback)
    });
    return res.json();
  },

  // NER-GDI
  calculateGDI: async (params: {
    rainfall_mm_hr?: number;
    slope_gradient_deg?: number;
    soil_saturation_pct?: number;
    elevation_m?: number;
    historical_landslide_freq?: number;
    road_type_idx?: number;
    active_incidents_count?: number;
  }): Promise<NERGDI_Assessment> => {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_BASE}/gdi/calculate?${query}`);
    return res.json();
  },

  getSatelliteMetadata: async (): Promise<SatelliteMetadata> => {
    const res = await fetch(`${API_BASE}/satellite/metadata`);
    return res.json();
  },

  getCorridors: async (): Promise<CorridorInfo[]> => {
    const res = await fetch(`${API_BASE}/corridors/analytics`);
    return res.json();
  },

  // Incidents & Validation
  getIncidents: async (state = 'ALL', severity = 'ALL', status = 'ALL'): Promise<Incident[]> => {
    const res = await fetch(`${API_BASE}/incidents?state=${state}&severity=${severity}&status=${status}`);
    return res.json();
  },

  createIncident: async (incident: Partial<Incident>): Promise<{ success: boolean; message: string; incident: Incident }> => {
    const res = await fetch(`${API_BASE}/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(incident)
    });
    return res.json();
  },

  validateIncident: async (id: string, action: 'VERIFIED_OFFICIAL' | 'REJECTED' | 'RESOLVED', adminNotes?: string) => {
    const res = await fetch(`${API_BASE}/incidents/${id}/validate?action=${action}${adminNotes ? `&admin_notes=${encodeURIComponent(adminNotes)}` : ''}`, { 
      method: 'POST' 
    });
    return res.json();
  },

  verifyIncident: async (id: string, action = 'VERIFIED_OFFICIAL') => {
    const res = await fetch(`${API_BASE}/incidents/${id}/verify?action=${action}`, { method: 'POST' });
    return res.json();
  },

  upvoteIncident: async (id: string) => {
    const res = await fetch(`${API_BASE}/incidents/${id}/upvote`, { method: 'POST' });
    return res.json();
  },

  // Vehicles & Live Fleet Telemetry
  getVehicles: async (cargoType = 'ALL', connectivity = 'ALL'): Promise<FleetVehicle[]> => {
    const res = await fetch(`${API_BASE}/vehicles?cargo_type=${cargoType}&connectivity=${connectivity}`);
    return res.json();
  },

  triggerVehicleSOS: async (vehicleId: string, isActive = true) => {
    const res = await fetch(`${API_BASE}/vehicles/${vehicleId}/sos?is_active=${isActive}`, { method: 'POST' });
    return res.json();
  },

  // Districts
  getDistrictsHealth: async (): Promise<DistrictHealth[]> => {
    const res = await fetch(`${API_BASE}/districts/health`);
    return res.json();
  },

  getLogisticsSummary: async () => {
    const res = await fetch(`${API_BASE}/districts/summary`);
    return res.json();
  },

  // Weather & Hazards
  getWeatherStations: async (): Promise<{ 
    stations: WeatherStation[]; 
    active_red_alerts: number; 
    active_orange_alerts: number; 
    synoptic_situation: string;
    active_tier?: string;
    data_source_badge?: string;
    hazard_api_connected?: boolean;
  }> => {
    const res = await fetch(`${API_BASE}/weather/stations`);
    return res.json();
  }
};
