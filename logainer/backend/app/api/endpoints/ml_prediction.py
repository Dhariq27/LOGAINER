from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from backend.app.ml.convlstm_service import convlstm_engine
from backend.app.core.security import decode_token

router = APIRouter(tags=["AI / ML Intelligence"])

class ConvLSTMRiskRequest(BaseModel):
    rainfall_1d_mm: Optional[float] = Field(default=25.0, ge=0.0, le=500.0, description="24h Rainfall in mm")
    rainfall_3d_mm: Optional[float] = Field(default=60.0, ge=0.0, le=1000.0, description="3-Day Cumulative Rainfall in mm")
    rainfall_7d_mm: Optional[float] = Field(default=120.0, ge=0.0, le=2000.0, description="7-Day Cumulative Rainfall in mm")
    rainfall_anomaly_score: Optional[float] = Field(default=0.45, ge=0.0, le=1.0, description="Rainfall Anomaly Index")
    flood_event_pressure: Optional[float] = Field(default=0.3, ge=0.0, le=1.0, description="Flood Event Pressure")
    flood_historical_susceptibility: Optional[float] = Field(default=0.4, ge=0.0, le=1.0, description="Historical Flood Susceptibility")
    landslide_event_pressure: Optional[float] = Field(default=0.5, ge=0.0, le=1.0, description="Landslide Event Pressure")
    landslide_historical_susceptibility: Optional[float] = Field(default=0.6, ge=0.0, le=1.0, description="Historical Landslide Susceptibility")
    environmental_risk_score: Optional[float] = Field(default=0.55, ge=0.0, le=1.0, description="Composite Environmental Risk")
    traffic_demand_veh_day: Optional[float] = Field(default=1200.0, ge=0.0, le=20000.0, description="Traffic Demand in Vehicles/Day")
    traffic_capacity_ratio: Optional[float] = Field(default=0.68, ge=0.0, le=3.0, description="Traffic Capacity Ratio")
    current_speed_kmh: Optional[float] = Field(default=35.0, ge=0.0, le=120.0, description="Current Convoy Speed in km/h")
    congestion_index: Optional[float] = Field(default=0.52, ge=0.0, le=1.0, description="Traffic Congestion Index")
    road_status: Optional[str] = Field(default="OPEN", description="Road Status (OPEN, PARTIAL_BLOCK, CLOSED)")
    latitude: Optional[float] = Field(default=26.1445, description="Latitude coordinate")
    longitude: Optional[float] = Field(default=91.7362, description="Longitude coordinate")
    
    # Backward compatibility mappings
    rainfall_mm_hr: Optional[float] = None
    slope_gradient_deg: Optional[float] = None
    soil_saturation_pct: Optional[float] = None
    elevation_m: Optional[float] = None

class FeedbackRequest(BaseModel):
    prediction_id: str
    actual_outcome: str  # DISRUPTION_OCCURRED, NO_DISRUPTION, PARTIAL_DELAY
    verified_incident_id: Optional[str] = None
    notes: Optional[str] = None

def get_current_user_optional(authorization: Optional[str] = Header(None)) -> Optional[dict]:
    if not authorization:
        return None
    try:
        token = authorization.replace("Bearer ", "").strip()
        payload = decode_token(token)
        return payload
    except Exception:
        return None

@router.post("/ml/predict")
@router.post("/predictions/predict")
@router.post("/predictions/risk")
def predict_convlstm_risk(req: ConvLSTMRiskRequest, user_context: Optional[dict] = Depends(get_current_user_optional)):
    data = req.model_dump()
    # Map backward compatibility fields if provided
    if data.get("rainfall_mm_hr") is not None and not data.get("rainfall_1d_mm"):
        data["rainfall_1d_mm"] = float(data["rainfall_mm_hr"]) * 2.0
    if data.get("soil_saturation_pct") is not None and not data.get("flood_event_pressure"):
        data["flood_event_pressure"] = float(data["soil_saturation_pct"]) / 100.0

    prediction_data = convlstm_engine.predict(data, user_context=user_context)
    return {
        "status": "success",
        "model": "ConvLSTM",
        "model_version": convlstm_engine.metadata.get("version", "v1.0-prod"),
        "confidence": prediction_data.get("confidence", 0.85),
        "prediction": prediction_data,
        "history": convlstm_engine.prediction_history,
        "model_metadata": convlstm_engine.get_stats()
    }

@router.get("/predictions/history")
def get_prediction_history():
    return {
        "success": True,
        "count": len(convlstm_engine.prediction_history),
        "history": convlstm_engine.prediction_history
    }

@router.get("/predictions/model-stats")
def get_model_statistics():
    return {
        "success": True,
        "suite_name": "LOGAINER ConvLSTM Spatiotemporal Disruption Risk Engine",
        **convlstm_engine.get_stats()
    }

@router.post("/predictions/feedback")
def submit_feedback(req: FeedbackRequest):
    entry = convlstm_engine.record_feedback(
        prediction_id=req.prediction_id,
        actual_outcome=req.actual_outcome,
        verified_incident_id=req.verified_incident_id,
        notes=req.notes
    )
    return {
        "success": True,
        "message": "Prediction vs Actual Disruption feedback successfully recorded.",
        "feedback": entry
    }
