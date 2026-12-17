import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from backend.app.routing.a_star_router import router_engine, NER_NODES, SAFE_HALT_LOCATIONS
from backend.app.data.ner_geo import VULNERABLE_CHOKEPOINTS, LOGISTICS_HUBS
from backend.app.api.endpoints import vehicles

router = APIRouter(prefix="/routes", tags=["Routing & Trip Management"])

class RouteOptimizeRequest(BaseModel):
    origin_id: str = Field(default="GHY", description="Origin Node ID (e.g. GHY, TEZ, SHL)")
    destination_id: str = Field(default="TWG", description="Destination Node ID (e.g. TWG, AZL, GTK)")
    avoid_chokepoints: Optional[List[str]] = []
    cargo_type: Optional[str] = "ESSENTIAL_MEDICINES_COLD_CHAIN"
    priority_level: Optional[str] = "EMERGENCY"  # NORMAL, HIGH, EMERGENCY

class CreateTripRequest(BaseModel):
    origin_id: str
    destination_id: str
    commodity_type: str = "ESSENTIAL_MEDICINES"
    package_details: str = "1000 Units Emergency Vaccine Cold Packs"
    driver_id: str = "DRV-102"
    driver_name: str = "Tenzing Norbu"
    vehicle_id: str = "TRUCK-NER-402"
    vehicle_no: str = "AS-01-EC-9081"
    priority: str = "EMERGENCY"
    assigned_route_id: Optional[str] = "ROUTE-B"

class DriverDecisionRequest(BaseModel):
    decision: str  # ACCEPT or REJECT
    driver_lat: Optional[float] = None
    driver_lng: Optional[float] = None
    reason: Optional[str] = None
    selected_halt_id: Optional[str] = None

# In-memory trip store
TRIPS_DB: List[Dict[str, Any]] = [
    {
        "trip_id": "TRIP-NER-101",
        "origin_id": "GHY",
        "origin_name": "Guwahati Logistics Hub",
        "destination_id": "TWG",
        "destination_name": "Tawang Forward Depot",
        "commodity_type": "ESSENTIAL_MEDICINES",
        "package_details": "Critical Oxygen Cylinders & Cold-Chain Vaccines",
        "driver_id": "DRV-102",
        "driver_name": "Tenzing Norbu",
        "driver_phone": "+91 98624-55102",
        "vehicle_id": "TRUCK-NER-402",
        "vehicle_no": "AS-01-EC-9081",
        "priority": "EMERGENCY",
        "status": "EN_ROUTE",
        "assigned_route_id": "ROUTE-B",
        "assigned_route_name": "Route B (AI Risk-Mitigated Bypass)",
        "distance_km": 395.0,
        "eta_display": "9h 15m",
        "convlstm_risk_score": 0.24,
        "risk_level": "LOW",
        "created_at": "2026-08-30T04:15:00Z",
        "current_lat": 26.8500,
        "current_lng": 92.7000,
        "progress_pct": 38,
        "speed_kmh": 42.0,
        "connectivity": "CONNECTED"
    }
]

# Active chokepoints state in-memory
current_chokepoints = list(VULNERABLE_CHOKEPOINTS)

@router.get("/hubs")
def get_hubs():
    return LOGISTICS_HUBS

@router.get("/nodes")
def get_nodes():
    return NER_NODES

@router.get("/chokepoints")
def get_chokepoints():
    return current_chokepoints

@router.get("/safe-halts")
def get_safe_halts(lat: Optional[float] = None, lng: Optional[float] = None, radius_km: float = 150.0):
    if lat is not None and lng is not None:
        return router_engine.find_nearby_safe_halts(lat, lng, radius_km)
    return SAFE_HALT_LOCATIONS

@router.post("/chokepoints/{cp_id}/status")
def update_chokepoint_status(cp_id: str, new_status: str, description: Optional[str] = None):
    for cp in current_chokepoints:
        if cp["id"] == cp_id:
            cp["current_status"] = new_status
            if description:
                cp["description"] = description
            return {"success": True, "updated_chokepoint": cp}
    raise HTTPException(status_code=404, detail="Chokepoint ID not found")

@router.post("/optimize")
def optimize_multi_routes(req: RouteOptimizeRequest):
    """
    Generates and ranks multiple candidate routes using OSRM/A* road graph + ConvLSTM Spatiotemporal Risk Scoring.
    """
    blocked_ids = [cp["id"] for cp in current_chokepoints if cp.get("current_status") in ["CRITICAL_BLOCKED", "HIGH_RISK"]]
    if req.avoid_chokepoints:
        blocked_ids = list(set(blocked_ids + req.avoid_chokepoints))
        
    result = router_engine.calculate_multi_candidate_routes(
        start_id=req.origin_id,
        dest_id=req.destination_id,
        active_blocks=blocked_ids,
        cargo_type=req.cargo_type,
        priority_level=req.priority_level
    )
    
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
        
    return {
        "success": True,
        "query": req.model_dump(),
        "routes": result
    }

@router.get("/trips")
def list_trips(status: Optional[str] = None):
    trips = TRIPS_DB
    if status and status != "ALL":
        trips = [t for t in trips if t.get("status") == status]
    return {"success": True, "count": len(trips), "trips": trips}

@router.post("/trips")
def create_trip(req: CreateTripRequest):
    """
    Admin creates a trip and assigns it to a driver and vehicle.
    Instantly registers vehicle into real-time fleet telemetry database.
    """
    routes_data = router_engine.calculate_multi_candidate_routes(
        start_id=req.origin_id,
        dest_id=req.destination_id,
        cargo_type=req.commodity_type,
        priority_level=req.priority
    )
    
    candidates = routes_data.get("candidate_routes", [])
    selected_candidate = next((c for c in candidates if c["route_id"] == req.assigned_route_id), candidates[0] if candidates else None)

    trip_id = f"TRIP-NER-{uuid.uuid4().hex[:6].upper()}"
    orig_node = NER_NODES.get(req.origin_id, {"name": req.origin_id, "lat": 26.1445, "lng": 91.7362})
    dest_node = NER_NODES.get(req.destination_id, {"name": req.destination_id, "lat": 27.5860, "lng": 91.8594})

    new_trip = {
        "trip_id": trip_id,
        "origin_id": req.origin_id,
        "origin_name": orig_node.get("name"),
        "destination_id": req.destination_id,
        "destination_name": dest_node.get("name"),
        "commodity_type": req.commodity_type,
        "package_details": req.package_details,
        "driver_id": req.driver_id,
        "driver_name": req.driver_name,
        "driver_phone": "+91 98624-55102",
        "vehicle_id": req.vehicle_id,
        "vehicle_no": req.vehicle_no,
        "priority": req.priority,
        "status": "ASSIGNED",
        "assigned_route_id": selected_candidate["route_id"] if selected_candidate else "ROUTE-A",
        "assigned_route_name": selected_candidate["name"] if selected_candidate else "Standard Route",
        "distance_km": selected_candidate["distance_km"] if selected_candidate else 300.0,
        "eta_display": selected_candidate["eta_display"] if selected_candidate else "7h 00m",
        "convlstm_risk_score": selected_candidate["convlstm_risk_score"] if selected_candidate else 0.25,
        "risk_level": selected_candidate["risk_level"] if selected_candidate else "LOW",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "current_lat": orig_node.get("lat"),
        "current_lng": orig_node.get("lng"),
        "progress_pct": 0,
        "speed_kmh": 0.0,
        "connectivity": "CONNECTED",
        "candidate_routes": candidates
    }

    TRIPS_DB.insert(0, new_trip)

    # Automatically insert/update vehicle in FLEET_DB for live telemetry & GIS tracking
    existing_vehicle = next((v for v in vehicles.FLEET_DB if v["id"] == req.vehicle_id or v["vehicle_no"] == req.vehicle_no), None)
    if existing_vehicle:
        existing_vehicle["status"] = "ASSIGNED"
        existing_vehicle["current_lat"] = orig_node.get("lat")
        existing_vehicle["current_lng"] = orig_node.get("lng")
        existing_vehicle["speed_kmh"] = 0.0
        existing_vehicle["progress_pct"] = 0
        existing_vehicle["origin_name"] = orig_node.get("name")
        existing_vehicle["destination_name"] = dest_node.get("name")
        existing_vehicle["cargo_desc"] = f"{req.package_details} ({req.commodity_type})"
        existing_vehicle["cargo_type"] = req.commodity_type
        existing_vehicle["driver_name"] = req.driver_name
    else:
        vehicles.FLEET_DB.insert(0, {
            "id": req.vehicle_id,
            "vehicle_no": req.vehicle_no,
            "cargo_type": req.commodity_type,
            "commodity_type": req.commodity_type,
            "cargo_desc": f"{req.package_details} ({req.commodity_type})",
            "origin_id": req.origin_id,
            "origin_name": orig_node.get("name"),
            "destination_id": req.destination_id,
            "destination_name": dest_node.get("name"),
            "current_lat": orig_node.get("lat"),
            "current_lng": orig_node.get("lng"),
            "speed_kmh": 0.0,
            "heading_deg": 45,
            "driver_name": req.driver_name,
            "driver_phone": "+91 98624-55102",
            "temp_celsius": 4.2 if "MEDICINE" in req.commodity_type else 88.0,
            "temp_target_range": [2.0, 8.0] if "MEDICINE" in req.commodity_type else [-20.0, 100.0],
            "weight_tonnes": 6.5,
            "progress_pct": 0,
            "status": "ASSIGNED",
            "connectivity_status": "CONNECTED",
            "risk_advisory": f"Corridor: {selected_candidate['name'] if selected_candidate else 'Trunk'}. ILP: Cleared. GPS: Strong 5G.",
            "is_sos": False,
            "ilp_status": "Cleared",
            "gps_signal": "Strong (4G/5G)",
            "mid_trip_risk_score": selected_candidate["convlstm_risk_score"] if selected_candidate else 0.22,
            "mid_trip_risk_level": selected_candidate["risk_level"] if selected_candidate else "LOW",
            "disruption_alert": None
        })

    return {
        "success": True,
        "message": f"Trip {trip_id} successfully created and assigned to {req.driver_name}.",
        "trip": new_trip
    }

@router.post("/trips/{trip_id}/driver-response")
def handle_driver_decision(trip_id: str, req: DriverDecisionRequest):
    """
    Driver decision flow from separate Driver Application:
    - ACCEPT: Starts navigation -> GPS tracking starts -> Admin monitors trip.
    - REJECT: System finds and returns nearby safe halt locations for driver selection (does NOT auto-select another route).
    """
    target_trip = next((t for t in TRIPS_DB if t["trip_id"] == trip_id), None)
    if not target_trip:
        raise HTTPException(status_code=404, detail="Trip ID not found")

    decision_norm = req.decision.upper()
    lat = req.driver_lat or target_trip.get("current_lat", 26.1445)
    lng = req.driver_lng or target_trip.get("current_lng", 91.7362)

    # Sync vehicle in fleet database
    v = next((veh for veh in vehicles.FLEET_DB if veh["id"] == target_trip["vehicle_id"] or veh["vehicle_no"] == target_trip["vehicle_no"]), None)

    if decision_norm == "ACCEPT":
        target_trip["status"] = "EN_ROUTE"
        target_trip["driver_response"] = "ACCEPTED"
        target_trip["navigation_active"] = True
        if v:
            v["status"] = "EN_ROUTE"
            v["speed_kmh"] = 42.0
            v["progress_pct"] = max(v.get("progress_pct", 0), 12)

        return {
            "success": True,
            "status": "ACCEPTED",
            "message": "Driver accepted recommended route. Live GPS navigation started.",
            "trip": target_trip
        }
    elif decision_norm == "REJECT":
        target_trip["status"] = "DRIVER_REJECTED"
        target_trip["driver_response"] = "REJECTED"
        target_trip["rejection_reason"] = req.reason or "Terrain hazard / Driver assessment"
        
        safe_halts = router_engine.find_nearby_safe_halts(lat, lng, radius_km=150.0)
        target_trip["safe_halts_available"] = safe_halts

        if req.selected_halt_id:
            target_trip["status"] = "HALTED"
            target_trip["selected_halt"] = next((h for h in safe_halts if h["id"] == req.selected_halt_id), safe_halts[0])
            if v:
                v["status"] = "HALTED_INCIDENT"
                v["speed_kmh"] = 0.0
        elif v:
            v["status"] = "HALTED_INCIDENT"
            v["speed_kmh"] = 0.0

        return {
            "success": True,
            "status": "REJECTED",
            "message": "Driver rejected suggested route. Showing nearby safe halt locations.",
            "safe_halt_locations": safe_halts,
            "trip": target_trip
        }
    else:
        raise HTTPException(status_code=400, detail="Invalid driver decision. Use ACCEPT or REJECT.")
