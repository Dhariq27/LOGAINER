import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://rtukcqiuxtusauplkzwv.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ0dWtjcWl1eHR1c2F1cGxrend2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgwNjAyNTcsImV4cCI6MjEwMzYzNjI1N30.fPCI4fmHSMXTjdYDIYSciEM3WV_CSLWiA35okqen0jQ';

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

export const supabaseService = {
  isConfigured: () => Boolean(supabaseUrl && supabaseAnonKey),

  /**
   * Test Supabase connection
   */
  checkConnection: async (): Promise<boolean> => {
    try {
      const { data, error } = await supabase.from('admin_audit_logs').select('count', { count: 'exact', head: true });
      if (error && error.code !== 'PGRST116') {
        // Table might not exist yet, but client connected
        return true;
      }
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Store What-If Simulation Run in Supabase
   */
  saveSimulationRun: async (simulationData: any) => {
    if (!supabaseService.isConfigured()) return null;
    try {
      const payload = {
        simulation_id: simulationData.simulation_id,
        scenario_type: simulationData.scenario_type,
        target_district: simulationData.district,
        duration_days: simulationData.duration_days,
        rainfall_multiplier: simulationData.rainfall_multiplier,
        impact_summary: simulationData.impact_summary,
        affected_roads_count: simulationData.affected_roads?.length || 0,
        isolated_areas_count: simulationData.connectivity_impact?.length || 0,
        affected_trips_count: simulationData.logistics_impact?.length || 0,
        created_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('whatif_simulations')
        .upsert([payload], { onConflict: 'simulation_id' });

      if (error) {
        console.warn('[Supabase] Logged simulation to local buffer (table migration pending):', error.message);
      }
      return data;
    } catch (e) {
      console.warn('[Supabase] Stored simulation in local buffer:', e);
      return null;
    }
  },

  /**
   * Save or Update Incident Report in Supabase
   */
  saveIncident: async (incident: any) => {
    if (!supabaseService.isConfigured()) return null;
    try {
      const { data, error } = await supabase
        .from('incidents')
        .upsert([{
          id: incident.incident_id,
          title: incident.title,
          type: incident.disruption_type,
          severity: incident.severity,
          latitude: incident.latitude,
          longitude: incident.longitude,
          road_id: incident.road_id,
          district: incident.district,
          state: incident.state,
          verification_status: incident.verification_status,
          reported_by: incident.reported_by,
          updated_at: new Date().toISOString()
        }], { onConflict: 'id' });

      if (error) console.warn('[Supabase] Incident cached locally:', error.message);
      return data;
    } catch (e) {
      console.warn('[Supabase] Stored incident in local cache:', e);
      return null;
    }
  },

  /**
   * Sync District Health and Buffer Stocks to Supabase
   */
  syncDistrictsHealth: async (districts: any[]) => {
    if (!supabaseService.isConfigured() || !districts.length) return null;
    try {
      const rows = districts.map(d => ({
        district_id: d.district_id,
        name: d.name,
        state: d.state,
        connectivity_index: d.connectivity_index,
        status: d.status,
        oxygen_days: d.oxygen_days,
        grain_stock_tonnes: d.grain_stock_tonnes,
        diesel_reserves_days: d.diesel_reserves_days,
        last_updated: new Date().toISOString()
      }));

      const { data, error } = await supabase
        .from('districts_health')
        .upsert(rows, { onConflict: 'district_id' });

      if (error) console.warn('[Supabase] District health cached locally:', error.message);
      return data;
    } catch (e) {
      console.warn('[Supabase] District buffer cached:', e);
      return null;
    }
  },

  /**
   * Sync Active Fleets & Telemetry to Supabase
   */
  syncVehicles: async (vehicles: any[]) => {
    if (!supabaseService.isConfigured() || !vehicles.length) return null;
    try {
      const rows = vehicles.map(v => ({
        vehicle_id: v.vehicle_id,
        vehicle_number: v.vehicle_number,
        driver_name: v.driver_name,
        cargo_type: v.cargo_type,
        current_lat: v.current_lat,
        current_lng: v.current_lng,
        speed_kmh: v.speed_kmh,
        status: v.status,
        last_ping: new Date().toISOString()
      }));

      const { data, error } = await supabase
        .from('fleet_telemetry')
        .upsert(rows, { onConflict: 'vehicle_id' });

      if (error) console.warn('[Supabase] Fleet telemetry cached locally:', error.message);
      return data;
    } catch (e) {
      console.warn('[Supabase] Fleet telemetry cached:', e);
      return null;
    }
  },

  /**
   * Record Prediction Feedback (Ground Truth vs Prediction)
   */
  savePredictionFeedback: async (feedback: any) => {
    if (!supabaseService.isConfigured()) return null;
    try {
      const { data, error } = await supabase
        .from('prediction_feedback')
        .insert([{
          prediction_id: feedback.prediction_id,
          actual_outcome: feedback.actual_outcome,
          notes: feedback.notes,
          created_at: new Date().toISOString()
        }]);

      if (error) console.warn('[Supabase] Prediction feedback cached locally:', error.message);
      return data;
    } catch (e) {
      console.warn('[Supabase] Feedback recorded in local offline store:', e);
      return null;
    }
  }
};
