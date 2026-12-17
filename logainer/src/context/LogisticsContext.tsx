import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { LogisticsHub, Chokepoint, DistrictHealth, FleetVehicle, Incident, WeatherStation, OptimizedRoute } from '../types';
import { api } from '../services/api';
import { wsClient } from '../services/websocket';
import { OfflineSyncService } from '../services/offlineSync';
import { supabaseService } from '../services/supabase';

export interface ActiveLayers {
  satellite: boolean;
  topography: boolean;
  landslideRisk: boolean;
  floodPlains: boolean;
  liveFleet: boolean;
  chokepoints: boolean;
  weatherRadar: boolean;
  corridors: boolean;
}

export interface ToastAlert {
  id: string;
  type: 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';
  title: string;
  message: string;
  timestamp: string;
}

interface LogisticsContextType {
  hubs: LogisticsHub[];
  chokepoints: Chokepoint[];
  vehicles: FleetVehicle[];
  incidents: Incident[];
  districtsHealth: DistrictHealth[];
  weatherStations: WeatherStation[];
  activeLayers: ActiveLayers;
  toggleLayer: (layer: keyof ActiveLayers) => void;
  selectedVehicle: FleetVehicle | null;
  setSelectedVehicle: (vehicle: FleetVehicle | null) => void;
  selectedChokepoint: Chokepoint | null;
  setSelectedChokepoint: (cp: Chokepoint | null) => void;
  selectedIncident: Incident | null;
  setSelectedIncident: (inc: Incident | null) => void;
  isDisasterModeActive: boolean;
  toggleDisasterMode: () => void;
  activeRouteResult: { primary_route: OptimizedRoute; ai_optimized_route: OptimizedRoute; emergency_green_route: OptimizedRoute } | null;
  setActiveRouteResult: (result: any) => void;
  toasts: ToastAlert[];
  addToast: (type: ToastAlert['type'], title: string, message: string) => void;
  removeToast: (id: string) => void;
  isOnline: boolean;
  pendingOfflineCount: number;
  syncOfflineData: () => Promise<void>;
  reportNewIncident: (incident: Partial<Incident>) => Promise<void>;
  triggerVehicleSOS: (vehicleId: string) => Promise<void>;
  refreshAllData: () => Promise<void>;
}

const LogisticsContext = createContext<LogisticsContextType | undefined>(undefined);

export const LogisticsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hubs, setHubs] = useState<LogisticsHub[]>([]);
  const [chokepoints, setChokepoints] = useState<Chokepoint[]>([]);
  const [vehicles, setVehicles] = useState<FleetVehicle[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [districtsHealth, setDistrictsHealth] = useState<DistrictHealth[]>([]);
  const [weatherStations, setWeatherStations] = useState<WeatherStation[]>([]);
  
  const [selectedVehicle, setSelectedVehicle] = useState<FleetVehicle | null>(null);
  const [selectedChokepoint, setSelectedChokepoint] = useState<Chokepoint | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [activeRouteResult, setActiveRouteResult] = useState<any>(null);
  
  const [isDisasterModeActive, setIsDisasterModeActive] = useState(false);
  const [toasts, setToasts] = useState<ToastAlert[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingOfflineCount, setPendingOfflineCount] = useState<number>(0);

  const [activeLayers, setActiveLayers] = useState<ActiveLayers>({
    satellite: false,
    topography: true,
    landslideRisk: true,
    floodPlains: true,
    liveFleet: true,
    chokepoints: true,
    weatherRadar: true,
    corridors: true
  });

  const addToast = useCallback((type: ToastAlert['type'], title: string, message: string) => {
    const newToast: ToastAlert = {
      id: Math.random().toString(36).substring(2, 9),
      type,
      title,
      message,
      timestamp: new Date().toLocaleTimeString()
    };
    setToasts((prev) => [newToast, ...prev.slice(0, 5)]);

    setTimeout(() => {
      removeToast(newToast.id);
    }, 6000);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const toggleLayer = (layer: keyof ActiveLayers) => {
    setActiveLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  // Initial load
  const refreshAllData = useCallback(async () => {
    try {
      const [hubsData, chokepointsData, vehiclesData, incidentsData, districtsData, weatherData] = await Promise.allSettled([
        api.getHubs(),
        api.getChokepoints(),
        api.getVehicles(),
        api.getIncidents(),
        api.getDistrictsHealth(),
        api.getWeatherStations()
      ]);

      if (hubsData.status === 'fulfilled') setHubs(hubsData.value);
      if (chokepointsData.status === 'fulfilled') setChokepoints(chokepointsData.value);
      if (vehiclesData.status === 'fulfilled') setVehicles(vehiclesData.value);
      if (incidentsData.status === 'fulfilled') setIncidents(incidentsData.value);
      if (districtsData.status === 'fulfilled') {
        setDistrictsHealth(districtsData.value);
        supabaseService.syncDistrictsHealth(districtsData.value);
      }
      if (vehiclesData.status === 'fulfilled') {
        setVehicles(vehiclesData.value);
        supabaseService.syncVehicles(vehiclesData.value);
      }
      if (weatherData.status === 'fulfilled') setWeatherStations(weatherData.value.stations);
    } catch (err) {
      console.error('Failed to load logistics data:', err);
    }
  }, []);

  useEffect(() => {
    refreshAllData();

    // Check offline queue count
    setPendingOfflineCount(OfflineSyncService.getQueuedIncidents().length);

    // Online / Offline event listeners
    const handleOnline = () => {
      setIsOnline(true);
      addToast('SUCCESS', 'Network Restored', 'Connected to Logistics Cloud. Auto-syncing pending hill records...');
      syncOfflineData();
    };

    const handleOffline = () => {
      setIsOnline(false);
      addToast('WARNING', 'Zero Connectivity Zone', 'Switched to Local Offline-First Mode. Incident updates will cache locally.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // WebSocket Telemetry Subscription
    const unsubscribeWS = wsClient.subscribe((payload) => {
      if (payload.type === 'FLEET_GPS_TICK' && payload.vehicles) {
        setVehicles((prev) =>
          prev.map((v) => {
            const update = payload.vehicles.find((u: any) => u.id === v.id);
            if (update) {
              return {
                ...v,
                current_lat: update.lat,
                current_lng: update.lng,
                speed_kmh: update.speed_kmh,
                temp_celsius: update.temp_celsius ?? v.temp_celsius,
                progress_pct: update.progress_pct ?? v.progress_pct,
                is_sos: update.is_sos ?? v.is_sos
              };
            }
            return v;
          })
        );
      }
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribeWS();
    };
  }, [addToast, refreshAllData]);

  const syncOfflineData = async () => {
    const syncedCount = await OfflineSyncService.syncWithServer((count) => {
      addToast('SUCCESS', 'Offline Records Synced', `Successfully synced ${count} field reports with Central Command.`);
    });
    setPendingOfflineCount(OfflineSyncService.getQueuedIncidents().length);
    if (syncedCount > 0) {
      refreshAllData();
    }
  };

  const reportNewIncident = async (incidentData: Partial<Incident>) => {
    const newInc: Incident = {
      id: `INC-${Date.now().toString(36).toUpperCase()}`,
      title: incidentData.title || 'Road Obstruction',
      category: incidentData.category || 'LANDSLIDE',
      severity: incidentData.severity || 'HIGH',
      state: incidentData.state || 'Assam',
      district: incidentData.district || 'Kamrup',
      lat: incidentData.lat || 26.1445,
      lng: incidentData.lng || 91.7362,
      description: incidentData.description || '',
      reporter_name: incidentData.reporter_name || 'Field Officer',
      reporter_role: incidentData.reporter_role || 'Field Official',
      created_at: new Date().toISOString(),
      photo_url: incidentData.photo_url,
      passable_by: incidentData.passable_by || 'NONE',
      verification_status: 'VERIFIED_OFFICIAL',
      upvotes: 1,
      offline_synced: isOnline
    };

    if (isOnline) {
      try {
        await api.createIncident(newInc);
        setIncidents((prev) => [newInc, ...prev]);
        addToast('SUCCESS', 'Incident Broadcasted', `Geo-tagged alert for ${newInc.title} published across regional grid.`);
      } catch (err) {
        OfflineSyncService.queueIncident(newInc);
        setPendingOfflineCount((prev) => prev + 1);
        setIncidents((prev) => [newInc, ...prev]);
        addToast('INFO', 'Cached Locally', 'Server unreachable. Incident queued locally in offline storage.');
      }
    } else {
      OfflineSyncService.queueIncident(newInc);
      setPendingOfflineCount((prev) => prev + 1);
      setIncidents((prev) => [newInc, ...prev]);
      addToast('INFO', 'Saved Offline', 'Incident saved offline. Will auto-sync once satellite/network is restored.');
    }
  };

  const triggerVehicleSOS = async (vehicleId: string) => {
    try {
      await api.triggerVehicleSOS(vehicleId, true);
      setVehicles((prev) =>
        prev.map((v) => (v.id === vehicleId ? { ...v, is_sos: true, status: 'EMERGENCY_SOS' } : v))
      );
      addToast('CRITICAL', 'DRIVER SOS PANIC SIGNAL', `Emergency response alert dispatched for Convoy ${vehicleId}. Nearby NDRF & BRO notified!`);
    } catch (e) {
      setVehicles((prev) =>
        prev.map((v) => (v.id === vehicleId ? { ...v, is_sos: true, status: 'EMERGENCY_SOS' } : v))
      );
      addToast('CRITICAL', 'LOCAL SOS BROADCAST', `SOS activated for Convoy ${vehicleId}.`);
    }
  };

  const toggleDisasterMode = () => {
    setIsDisasterModeActive((prev) => {
      const nextState = !prev;
      if (nextState) {
        addToast('CRITICAL', '🚨 MONSOON RED ALERT ACTIVE', 'Severe cloudburst scenario triggered. All active medical trucks rerouted via Green Corridors.');
        // Update vehicles status to Rerouted
        setVehicles((vList) =>
          vList.map((v) => ({
            ...v,
            status: v.cargo_type.includes('MEDICINE') || v.cargo_type.includes('OXYGEN') ? 'REROUTED_AI' : 'PILOT_ESCORT',
            risk_advisory: 'RED ALERT: Severe precipitation corridor - AI bypass active'
          }))
        );
      } else {
        addToast('INFO', 'Emergency Alert Deactivated', 'Standard regional logistics parameters restored.');
        refreshAllData();
      }
      return nextState;
    });
  };

  return (
    <LogisticsContext.Provider
      value={{
        hubs,
        chokepoints,
        vehicles,
        incidents,
        districtsHealth,
        weatherStations,
        activeLayers,
        toggleLayer,
        selectedVehicle,
        setSelectedVehicle,
        selectedChokepoint,
        setSelectedChokepoint,
        selectedIncident,
        setSelectedIncident,
        isDisasterModeActive,
        toggleDisasterMode,
        activeRouteResult,
        setActiveRouteResult,
        toasts,
        addToast,
        removeToast,
        isOnline,
        pendingOfflineCount,
        syncOfflineData,
        reportNewIncident,
        triggerVehicleSOS,
        refreshAllData
      }}
    >
      {children}
    </LogisticsContext.Provider>
  );
};

export const useLogistics = () => {
  const context = useContext(LogisticsContext);
  if (!context) throw new Error('useLogistics must be used within a LogisticsProvider');
  return context;
};
