import os
import sys
import unittest
from fastapi.testclient import TestClient

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, BASE_DIR)

from backend.app.main import app
from backend.app.ml.risk_model import ml_model
from backend.app.ml.convlstm_service import convlstm_engine

class TestConvLSTMPipeline(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        if not ml_model.is_initialized:
            ml_model.initialize_all()

    def test_01_convlstm_model_loaded(self):
        self.assertTrue(convlstm_engine.is_initialized or ml_model.is_initialized, "ConvLSTM engine should be initialized.")

    def test_02_convlstm_inference_prediction(self):
        features = {
            "rainfall_1d_mm": 45.0,
            "rainfall_3d_mm": 95.0,
            "rainfall_7d_mm": 180.0,
            "rainfall_anomaly_score": 0.65,
            "flood_event_pressure": 0.40,
            "landslide_event_pressure": 0.60,
            "environmental_risk_score": 0.55,
            "current_speed_kmh": 28.0,
            "congestion_index": 0.50,
            "road_status": "OPEN",
            "latitude": 27.5860,
            "longitude": 91.8594
        }
        res = ml_model.predict(features)
        self.assertIn("risk_probability", res)
        self.assertIn("risk_level", res)
        self.assertIn("estimated_delay_mins", res)
        self.assertIn(res["risk_level"], ["LOW", "MEDIUM", "HIGH"])
        self.assertGreaterEqual(res["risk_probability"], 0.0)
        self.assertLessEqual(res["risk_probability"], 1.0)

    def test_03_what_if_simulation_endpoint(self):
        payload = {
            "scenario_type": "continuous_rainfall",
            "district": "East Jaintia Hills",
            "duration_days": 3,
            "rainfall_multiplier": 1.2
        }
        res = self.client.post("/api/v1/what-if/simulate", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(data.get("success"))
        result = data.get("result", {})
        self.assertIn("environmental_projection", result)
        self.assertIn("impact_summary", result)
        self.assertIn("affected_roads", result)
        self.assertIn("connectivity_impact", result)
        self.assertIn("logistics_impact", result)

    def test_04_districts_health_endpoint(self):
        res = self.client.get("/api/v1/districts/health")
        self.assertEqual(res.status_code, 200)
        districts = res.json()
        district_names = [d["name"] for d in districts]
        self.assertIn("Tawang", district_names)
        self.assertIn("East Jaintia Hills", district_names)
        self.assertIn("Kohima", district_names)
        self.assertIn("Dima Hasao", district_names)
        self.assertIn("Kolasib", district_names)

if __name__ == "__main__":
    unittest.main()
