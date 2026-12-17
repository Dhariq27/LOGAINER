import os
import pandas as pd
from fastapi import APIRouter
from typing import List, Optional, Dict, Any

router = APIRouter(prefix="/districts", tags=["District Health & Logistics Bottlenecks"])

CSV_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "csv", "districts_ner.csv")

NER_DISTRICT_DEFAULTS = [
    {
        "district_id": "DIST-TWG",
        "name": "Tawang",
        "headquarters": "Tawang Town",
        "state": "Arunachal Pradesh",
        "lat": 27.5860,
        "lng": 91.8594,
        "terrain_type": "High Altitude Alpine Mountain",
        "population": 49977,
        "connectivity_index": 42.5,
        "status": "WARNING",
        "oxygen_days": 2.4,
        "medicine_days": 3.8,
        "grain_stock_tonnes": 320.0,
        "diesel_reserves_days": 4.1,
        "active_chokepoints": 2,
        "vulnerability_score": 7.8,
        "power_grid_operational_pct": 74.0,
        "rainfall_last_24h_mm": 54.0,
        "temperature_c": 11.5,
        "humidity_pct": 88
    },
    {
        "district_id": "DIST-EJH",
        "name": "East Jaintia Hills",
        "headquarters": "Khliehriat",
        "state": "Meghalaya",
        "lat": 25.3200,
        "lng": 92.3500,
        "terrain_type": "Monsoonal Karst & Hill Corridor",
        "population": 122939,
        "connectivity_index": 38.0,
        "status": "CRITICAL_DEFICIT",
        "oxygen_days": 1.6,
        "medicine_days": 2.5,
        "grain_stock_tonnes": 540.0,
        "diesel_reserves_days": 2.2,
        "active_chokepoints": 3,
        "vulnerability_score": 8.9,
        "power_grid_operational_pct": 68.0,
        "rainfall_last_24h_mm": 78.5,
        "temperature_c": 19.0,
        "humidity_pct": 92
    },
    {
        "district_id": "DIST-KHM",
        "name": "Kohima",
        "headquarters": "Kohima City",
        "state": "Nagaland",
        "lat": 25.6751,
        "lng": 94.1086,
        "terrain_type": "Naga Hill Ridges & Gorges",
        "population": 267988,
        "connectivity_index": 52.0,
        "status": "WARNING",
        "oxygen_days": 3.2,
        "medicine_days": 4.5,
        "grain_stock_tonnes": 890.0,
        "diesel_reserves_days": 3.8,
        "active_chokepoints": 2,
        "vulnerability_score": 6.7,
        "power_grid_operational_pct": 82.0,
        "rainfall_last_24h_mm": 45.0,
        "temperature_c": 18.2,
        "humidity_pct": 84
    },
    {
        "district_id": "DIST-DMH",
        "name": "Dima Hasao",
        "headquarters": "Haflong",
        "state": "Assam",
        "lat": 25.1800,
        "lng": 93.0200,
        "terrain_type": "Borail Mountain Range Pass",
        "population": 214102,
        "connectivity_index": 48.5,
        "status": "WARNING",
        "oxygen_days": 2.8,
        "medicine_days": 4.1,
        "grain_stock_tonnes": 720.0,
        "diesel_reserves_days": 3.5,
        "active_chokepoints": 2,
        "vulnerability_score": 7.3,
        "power_grid_operational_pct": 79.0,
        "rainfall_last_24h_mm": 62.0,
        "temperature_c": 21.0,
        "humidity_pct": 86
    },
    {
        "district_id": "DIST-KLB",
        "name": "Kolasib",
        "headquarters": "Kolasib Town",
        "state": "Mizoram",
        "lat": 24.2247,
        "lng": 92.6784,
        "terrain_type": "North Mizoram Hill Ridge",
        "population": 83954,
        "connectivity_index": 44.0,
        "status": "CRITICAL_DEFICIT",
        "oxygen_days": 1.9,
        "medicine_days": 2.9,
        "grain_stock_tonnes": 410.0,
        "diesel_reserves_days": 2.6,
        "active_chokepoints": 2,
        "vulnerability_score": 8.1,
        "power_grid_operational_pct": 72.0,
        "rainfall_last_24h_mm": 68.0,
        "temperature_c": 22.5,
        "humidity_pct": 90
    },
    {
        "district_id": "DIST-ESK",
        "name": "East Sikkim",
        "headquarters": "Gangtok",
        "state": "Sikkim",
        "lat": 27.3389,
        "lng": 88.6065,
        "terrain_type": "Teesta River Valley & High Ridge",
        "population": 283583,
        "connectivity_index": 56.0,
        "status": "ADVISORY",
        "oxygen_days": 4.5,
        "medicine_days": 6.0,
        "grain_stock_tonnes": 1100.0,
        "diesel_reserves_days": 5.2,
        "active_chokepoints": 1,
        "vulnerability_score": 5.5,
        "power_grid_operational_pct": 88.0,
        "rainfall_last_24h_mm": 41.0,
        "temperature_c": 16.0,
        "humidity_pct": 82
    },
    {
        "district_id": "DIST-GHY",
        "name": "Kamrup Metropolitan",
        "headquarters": "Guwahati",
        "state": "Assam",
        "lat": 26.1445,
        "lng": 91.7362,
        "terrain_type": "Brahmaputra Valley Gateway",
        "population": 1253938,
        "connectivity_index": 92.0,
        "status": "HEALTHY",
        "oxygen_days": 14.0,
        "medicine_days": 18.0,
        "grain_stock_tonnes": 15000.0,
        "diesel_reserves_days": 12.0,
        "active_chokepoints": 0,
        "vulnerability_score": 2.1,
        "power_grid_operational_pct": 98.0,
        "rainfall_last_24h_mm": 18.0,
        "temperature_c": 28.0,
        "humidity_pct": 70
    },
    {
        "district_id": "DIST-EKH",
        "name": "East Khasi Hills",
        "headquarters": "Shillong",
        "state": "Meghalaya",
        "lat": 25.5788,
        "lng": 91.8933,
        "terrain_type": "Shillong Plateau",
        "population": 825922,
        "connectivity_index": 78.0,
        "status": "ADVISORY",
        "oxygen_days": 7.5,
        "medicine_days": 9.2,
        "grain_stock_tonnes": 4200.0,
        "diesel_reserves_days": 8.0,
        "active_chokepoints": 1,
        "vulnerability_score": 4.2,
        "power_grid_operational_pct": 91.0,
        "rainfall_last_24h_mm": 49.0,
        "temperature_c": 18.5,
        "humidity_pct": 85
    }
]

def load_districts_from_csv():
    if not os.path.exists(CSV_PATH):
        return NER_DISTRICT_DEFAULTS
    
    try:
        df = pd.read_csv(CSV_PATH)
        if df.empty:
            return NER_DISTRICT_DEFAULTS
    except Exception:
        return NER_DISTRICT_DEFAULTS
    
    districts = []
    for _, row in df.iterrows():
        # Determine status based on active incidents and flood/landslide risk
        incidents = int(row.get("active_disaster_incidents", 0))
        flood = str(row.get("flood_alert_level", "Normal"))
        landslide = str(row.get("landslide_risk_level", "Low"))
        highway = str(row.get("nh_highway_connectivity", "Open / Normal"))
        power = float(row.get("power_grid_operational_pct", 90.0))
        bed_avail = float(row.get("hospital_bed_available_pct", 50.0))
        
        if "Blocked" in highway or "Severe" in flood or "Critical" in landslide or incidents >= 4:
            status = "CRITICAL_DEFICIT"
            connectivity = round(max(15.0, power * 0.4), 1)
            vulnerability = 8.8
        elif "High" in flood or "High" in landslide or "Diversion" in highway or incidents >= 2:
            status = "WARNING"
            connectivity = round(power * 0.65, 1)
            vulnerability = 6.4
        elif "Moderate" in flood or "Moderate" in landslide or power < 80.0:
            status = "ADVISORY"
            connectivity = round(power * 0.82, 1)
            vulnerability = 4.2
        else:
            status = "HEALTHY"
            connectivity = round(min(98.0, power * 0.98), 1)
            vulnerability = 1.8

        # Supply buffer simulations based on connectivity and hospital beds
        oxygen_days = round(max(0.8, (bed_avail / 100.0) * (connectivity / 20.0) + (0.5 if status == "HEALTHY" else -0.5)), 1)
        medicine_days = round(max(1.2, oxygen_days * 1.6), 1)
        grain_stock = round(max(50.0, float(row.get("est_population", 100000)) / 1000.0 * (connectivity / 50.0)), 1)
        diesel_days = round(max(1.0, connectivity / 15.0), 1)

        districts.append({
            "district_id": str(row.get("district_id")),
            "name": str(row.get("district")),
            "headquarters": str(row.get("headquarters")),
            "state": str(row.get("state")),
            "lat": float(row.get("hq_latitude")),
            "lng": float(row.get("hq_longitude")),
            "terrain_type": str(row.get("terrain_type", "Hill Terrain")),
            "population": int(row.get("est_population", 0)),
            "connectivity_index": connectivity,
            "status": status,
            "oxygen_days": oxygen_days,
            "medicine_days": medicine_days,
            "grain_stock_tonnes": grain_stock,
            "diesel_reserves_days": diesel_days,
            "active_chokepoints": incidents,
            "vulnerability_score": vulnerability,
            "power_grid_operational_pct": power,
            "rainfall_last_24h_mm": float(row.get("rainfall_last_24h_mm", 0.0)),
            "temperature_c": float(row.get("current_temperature_c", 22.0)),
            "humidity_pct": int(row.get("current_humidity_pct", 75))
        })
        
    return districts

@router.get("/states")
def list_states():
    return [
        "Assam", "Arunachal Pradesh", "Meghalaya", "Manipur", 
        "Mizoram", "Nagaland", "Tripura", "Sikkim"
    ]

@router.get("/health")
def get_districts_health(state: Optional[str] = None):
    districts = load_districts_from_csv()
    if state and state != "ALL":
        districts = [d for d in districts if d["state"].lower() == state.lower()]
    return districts

@router.get("/summary")
def get_regional_logistics_summary():
    districts = load_districts_from_csv()
    total_districts = len(districts)
    critical_districts = [d for d in districts if d["status"] == "CRITICAL_DEFICIT"]
    warning_districts = [d for d in districts if d["status"] == "WARNING"]
    avg_connectivity = sum(d["connectivity_index"] for d in districts) / max(total_districts, 1)
    
    oxygen_deficit_count = sum(1 for d in districts if d["oxygen_days"] < 3.0)
    medicine_deficit_count = sum(1 for d in districts if d["medicine_days"] < 3.0)
    
    return {
        "total_monitored_districts": total_districts,
        "average_connectivity_index": round(avg_connectivity, 1),
        "critical_deficit_districts_count": len(critical_districts),
        "warning_districts_count": len(warning_districts),
        "districts_needing_emergency_airlift": oxygen_deficit_count,
        "critical_districts_list": critical_districts,
        "regional_state_count": 8,
        "overall_status": "HIGH_VULNERABILITY_MONSOON" if len(critical_districts) > 0 else "NORMAL"
    }
