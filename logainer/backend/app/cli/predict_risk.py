#!/usr/bin/env python3
"""
LOGAINER ConvLSTM AI Risk Prediction CLI Command
Usage:
    ./backend/venv/bin/python backend/app/cli/predict_risk.py --rainfall 45 --speed 25 --district Tawang
"""
import sys
import os
import argparse
import json

# Ensure project root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../")))

from backend.app.ml.risk_model import ml_model

DISTRICT_COORDS = {
    "Tawang": (27.5860, 91.8594),
    "East Sikkim": (27.2000, 88.5000),
    "Gangtok": (27.3389, 88.6065),
    "Guwahati": (26.1445, 91.7362),
    "Shillong": (25.5788, 91.8933),
    "Kohima": (25.6751, 94.1086),
    "Imphal": (24.8170, 93.9368),
    "Aizawl": (23.7271, 92.7176),
    "Agartala": (23.8315, 91.2868),
    "Silchar": (24.8333, 92.7789),
    "Haflong": (25.1800, 93.0200)
}

def main():
    parser = argparse.ArgumentParser(description="LOGAINER ConvLSTM Spatiotemporal Risk Prediction CLI")
    parser.add_argument("--rainfall", "-r", type=float, default=35.0, help="1-day rainfall in mm (e.g. 45.0)")
    parser.add_argument("--speed", "-s", type=float, default=30.0, help="Current vehicle velocity in km/h (e.g. 25.0)")
    parser.add_argument("--congestion", "-c", type=float, default=0.4, help="Congestion index 0.0 - 1.0")
    parser.add_argument("--district", "-d", type=str, default="Tawang", help="NER District / City name")
    parser.add_argument("--lat", type=float, default=None, help="Latitude override")
    parser.add_argument("--lng", type=float, default=None, help="Longitude override")
    parser.add_argument("--road-status", type=str, default="OPEN", choices=["OPEN", "PARTIAL_BLOCK", "CRITICAL_BLOCKED"], help="Road status")
    parser.add_argument("--json", action="store_true", help="Output raw JSON only")

    args = parser.parse_args()

    # Resolve coordinates
    if args.lat is not None and args.lng is not None:
        lat, lng = args.lat, args.lng
    else:
        lat, lng = DISTRICT_COORDS.get(args.district, (26.1445, 91.7362))

    # Initialize model if needed
    if not ml_model.is_initialized:
        ml_model.initialize_all()

    # Predict via ConvLSTM
    pred = ml_model.predict({
        "rainfall_1d_mm": args.rainfall,
        "rainfall_3d_mm": args.rainfall * 2.1,
        "rainfall_7d_mm": args.rainfall * 3.2,
        "rainfall_anomaly_score": min(1.0, args.rainfall / 80.0),
        "flood_event_pressure": min(1.0, args.rainfall / 100.0),
        "landslide_event_pressure": min(1.0, args.rainfall / 70.0),
        "environmental_risk_score": 0.50,
        "traffic_demand_veh_day": 1200,
        "traffic_capacity_ratio": 0.65,
        "current_speed_kmh": args.speed,
        "congestion_index": args.congestion,
        "road_status": args.road_status,
        "latitude": lat,
        "longitude": lng
    })

    if args.json:
        print(json.dumps(pred, indent=2))
        return

    # Print formatted CLI report
    print("\n" + "=" * 65)
    print("  LOGAINER — CONVLSTM AI RISK PREDICTION CLI")
    print("=" * 65)
    print(f"  District / Location : {args.district} (Lat: {lat:.4f}, Lng: {lng:.4f})")
    print(f"  Rainfall (1D)       : {args.rainfall:.1f} mm")
    print(f"  Vehicle Speed       : {args.speed:.1f} km/h")
    print(f"  Road Status         : {args.road_status}")
    print("-" * 65)
    print(f"  Prediction ID       : {pred.get('prediction_id')}")
    print(f"  Model Architecture  : ConvLSTM 2D (16-Channel 16x16 Grid)")
    print(f"  Risk Probability    : {pred.get('risk_probability', 0.0) * 100:.1f}%")
    print(f"  Risk Level          : {pred.get('risk_level')}")
    print(f"  Disruption Expected : {'YES' if pred.get('disruption_expected') else 'NO'}")
    print(f"  Estimated Delay     : {pred.get('estimated_delay_mins', 0)} mins")
    print(f"  Grid Cell Index     : {pred.get('grid_cell')}")
    print(f"  Action Advisory     : {pred.get('recommended_action')}")
    print("=" * 65 + "\n")

if __name__ == "__main__":
    main()
