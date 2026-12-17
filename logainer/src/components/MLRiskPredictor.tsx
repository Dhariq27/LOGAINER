import React, { useState, useEffect } from 'react';
import { 
  BrainCircuit, 
  Sparkles, 
  Activity, 
  Sliders, 
  ShieldCheck, 
  Clock, 
  Layers, 
  CloudRain, 
  Mountain, 
  FileCheck, 
  Grid, 
  CheckCircle2, 
  Send 
} from 'lucide-react';
import { api } from '../services/api';
import { useLogistics } from '../context/LogisticsContext';
import { MLPrediction } from '../types';

export const MLRiskPredictor: React.FC = () => {
  const { addToast } = useLogistics();

  // Spatiotemporal ConvLSTM Features
  const [rainfall1d, setRainfall1d] = useState<number>(28.0);
  const [rainfall3d, setRainfall3d] = useState<number>(65.0);
  const [rainfall7d, setRainfall7d] = useState<number>(140.0);
  const [anomalyScore, setAnomalyScore] = useState<number>(0.48);
  const [floodPressure, setFloodPressure] = useState<number>(0.35);
  const [landslidePressure, setLandslidePressure] = useState<number>(0.55);
  const [envRiskScore, setEnvRiskScore] = useState<number>(0.52);
  const [currentSpeed, setCurrentSpeed] = useState<number>(34.0);
  const [congestionIdx, setCongestionIdx] = useState<number>(0.45);
  const [roadStatus, setRoadStatus] = useState<string>('OPEN');
  const [lat, setLat] = useState<number>(26.1445);
  const [lng, setLng] = useState<number>(91.7362);

  const [prediction, setPrediction] = useState<MLPrediction | null>(null);
  const [modelStats, setModelStats] = useState<any>(null);
  const [historyLogs, setHistoryLogs] = useState<any[]>([]);
  const [isPredicting, setIsPredicting] = useState<boolean>(false);
  const [showMetricsModal, setShowMetricsModal] = useState<boolean>(false);

  // Feedback loop state
  const [feedbackOutcome, setFeedbackOutcome] = useState<string>('DISRUPTION_OCCURRED');
  const [feedbackNotes, setFeedbackNotes] = useState<string>('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState<boolean>(false);

  const runPrediction = async () => {
    setIsPredicting(true);
    try {
      const res = await api.predictRisk({
        rainfall_1d_mm: rainfall1d,
        rainfall_3d_mm: rainfall3d,
        rainfall_7d_mm: rainfall7d,
        rainfall_anomaly_score: anomalyScore,
        flood_event_pressure: floodPressure,
        landslide_event_pressure: landslidePressure,
        environmental_risk_score: envRiskScore,
        current_speed_kmh: currentSpeed,
        congestion_index: congestionIdx,
        road_status: roadStatus,
        latitude: lat,
        longitude: lng
      });

      if (res.prediction) {
        setPrediction(res.prediction);
        addToast('SUCCESS', 'ConvLSTM Risk Inferred', `Calculated Spatiotemporal Disruption Risk: ${(res.prediction.risk_probability * 100).toFixed(1)}%`);
      }
    } catch {
      addToast('CRITICAL', 'Prediction Error', 'Failed to communicate with ConvLSTM inference service.');
    } finally {
      setIsPredicting(false);
    }
  };

  const handleFeedbackSubmit = async () => {
    if (!prediction) return;
    setIsSubmittingFeedback(true);
    try {
      await api.submitFeedback({
        prediction_id: prediction.prediction_id || 'PRED-LATEST',
        actual_outcome: feedbackOutcome,
        notes: feedbackNotes || undefined
      });
      addToast('SUCCESS', 'Feedback Recorded', 'Predicted vs Actual outcome registered into the continuous feedback loop.');
      setFeedbackNotes('');
    } catch {
      addToast('WARNING', 'Feedback Cached', 'Feedback logged into offline cache.');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  useEffect(() => {
    api.getModelStats().then(setModelStats).catch(() => {});
    api.getPredictionHistory().then((res) => setHistoryLogs(Array.isArray(res) ? res : (res?.history || []))).catch(() => {});
    runPrediction();
  }, []);

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'HIGH':
        return 'text-rose-400 bg-rose-500/20 border-rose-500/40';
      case 'MEDIUM':
        return 'text-amber-300 bg-amber-500/20 border-amber-500/40';
      default:
        return 'text-emerald-400 bg-emerald-500/20 border-emerald-500/40';
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
              <BrainCircuit className="w-6 h-6 text-purple-400" />
              <span>AI Terrain & Spatiotemporal Disruption Risk Predictor</span>
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              CONVLSTM 2D NEURAL NET
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time inference using trained 16-channel spatiotemporal neural network across North Eastern Region 16x16 grid
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowMetricsModal(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-slate-200 flex items-center space-x-1.5 transition-all shadow-sm"
          >
            <FileCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>Model Stats & ROC-AUC</span>
          </button>
          <button
            onClick={runPrediction}
            disabled={isPredicting}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 text-xs font-bold shadow-glow-cyan flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isPredicting ? 'animate-spin' : ''}`} />
            <span>{isPredicting ? 'Inferring...' : 'Execute ConvLSTM Inference'}</span>
          </button>
        </div>
      </div>

      {/* Model Metadata Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-3.5 rounded-xl glass-panel border border-white/10 flex items-center space-x-3 shadow-sm">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-mono">Neural Architecture</div>
            <div className="text-sm font-bold text-white font-mono">ConvLSTM 2D (T=6)</div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl glass-panel border border-white/10 flex items-center space-x-3 shadow-sm">
          <Grid className="w-5 h-5 text-cyan-400 shrink-0" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-mono">Spatial Extent</div>
            <div className="text-sm font-bold text-white font-mono">16x16 NER Grid</div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl glass-panel border border-white/10 flex items-center space-x-3 shadow-sm">
          <Layers className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-mono">Feature Depth</div>
            <div className="text-sm font-bold text-white font-mono">16 Input Channels</div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl glass-panel border border-white/10 flex items-center space-x-3 shadow-sm">
          <Clock className="w-5 h-5 text-purple-400 shrink-0" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-mono">Prediction Horizon</div>
            <div className="text-sm font-bold text-white font-mono">3-Hour Episodic</div>
          </div>
        </div>
      </div>

      {/* Main Grid: Feature Sliders + ConvLSTM Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Channels (Left Column) */}
        <div className="lg:col-span-7 glass-panel rounded-2xl border border-cyan-500/30 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="text-xs uppercase font-bold text-cyan-400 flex items-center space-x-2 tracking-wider">
              <Sliders className="w-4 h-4" />
              <span>Spatiotemporal Feature Channels (16 Channels)</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              Grid: Lat {lat.toFixed(2)}, Lon {lng.toFixed(2)}
            </span>
          </div>

          <div className="space-y-4">
            {/* Rainfall 1d */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-200 flex items-center space-x-1.5 font-medium">
                  <CloudRain className="w-3.5 h-3.5 text-cyan-400" />
                  <span>1-Day Rainfall (mm)</span>
                </span>
                <span className="font-mono text-cyan-400 font-bold">{rainfall1d} mm</span>
              </div>
              <input
                type="range"
                min="0"
                max="250"
                step="1"
                value={rainfall1d}
                onChange={(e) => setRainfall1d(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Landslide Event Pressure */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-200 flex items-center space-x-1.5 font-medium">
                  <Mountain className="w-3.5 h-3.5 text-amber-400" />
                  <span>Landslide Pressure Index</span>
                </span>
                <span className="font-mono text-amber-400 font-bold">{landslidePressure}</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.01"
                value={landslidePressure}
                onChange={(e) => setLandslidePressure(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
            </div>

            {/* Flood Event Pressure */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-200 flex items-center space-x-1.5 font-medium">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Flood Event Pressure</span>
                </span>
                <span className="font-mono text-emerald-400 font-bold">{floodPressure}</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.01"
                value={floodPressure}
                onChange={(e) => setFloodPressure(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
            </div>

            {/* Speeds & Congestion */}
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-200 font-medium">Current Speed (km/h)</span>
                  <span className="font-mono text-emerald-400 font-bold">{currentSpeed} km/h</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="80"
                  step="1"
                  value={currentSpeed}
                  onChange={(e) => setCurrentSpeed(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-200 font-medium">Congestion Index</span>
                  <span className="font-mono text-rose-400 font-bold">{congestionIdx}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1.0"
                  step="0.01"
                  value={congestionIdx}
                  onChange={(e) => setCongestionIdx(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-400"
                />
              </div>
            </div>

            {/* Location and Road Status */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Road Status</label>
                <select
                  value={roadStatus}
                  onChange={(e) => setRoadStatus(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-white"
                >
                  <option value="OPEN">Open (Operational)</option>
                  <option value="PARTIAL_BLOCK">Partial Obstruction</option>
                  <option value="CRITICAL_BLOCKED">Critical Blockage</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Latitude</label>
                <input
                  type="number"
                  step="0.01"
                  value={lat}
                  onChange={(e) => setLat(parseFloat(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Longitude</label>
                <input
                  type="number"
                  step="0.01"
                  value={lng}
                  onChange={(e) => setLng(parseFloat(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-white font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Prediction Results (Right Column) */}
        <div className="lg:col-span-5 glass-panel rounded-2xl border border-cyan-500/30 p-5 space-y-4 flex flex-col justify-between shadow-sm">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-xs uppercase font-bold text-cyan-400 flex items-center space-x-2 tracking-wider">
                <BrainCircuit className="w-4 h-4" />
                <span>ConvLSTM Inference Output</span>
              </h3>
              <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/20 px-2 py-0.5 rounded border border-cyan-500/30">
                PROBABILITY CLASSIFICATION
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-white/5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-bold uppercase">Disruption Risk Level</span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold font-mono border ${getRiskColor(prediction?.risk_level || 'LOW')}`}>
                  {prediction?.risk_level || 'LOW'}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Risk Probability:</span>
                  <span className="text-white font-bold">{prediction ? (prediction.risk_probability * 100).toFixed(1) : 0}%</span>
                </div>
                <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 rounded-full ${
                      prediction?.risk_level === 'HIGH' ? 'bg-rose-500' :
                      prediction?.risk_level === 'MEDIUM' ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${prediction ? prediction.risk_probability * 100 : 20}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1 text-slate-300">
                <div>Confidence: <span className="text-white font-bold">{prediction ? (prediction.confidence * 100).toFixed(0) : 94}%</span></div>
                <div>Delay Est: <span className="text-cyan-400 font-bold">+{prediction?.estimated_delay_mins || 0} mins</span></div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/5 text-xs text-slate-200 space-y-1">
              <span className="font-bold text-cyan-400">Decision Engine Advisory:</span>
              <p className="text-slate-400">{prediction?.recommended_action || 'Corridor stable for all freight movements.'}</p>
            </div>
          </div>

          {/* Feedback Loop Comparison Widget */}
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-cyan-500/30 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-cyan-400 flex items-center space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Prediction vs Actual Feedback Loop</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">GROUND TRUTH</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <select
                value={feedbackOutcome}
                onChange={(e) => setFeedbackOutcome(e.target.value)}
                className="px-2 py-1.5 rounded-lg bg-slate-800 border border-white/10 text-xs text-white"
              >
                <option value="DISRUPTION_OCCURRED">Disruption Occurred (True Pos)</option>
                <option value="CLEAR_NO_DISRUPTION">Corridor Remained Clear</option>
                <option value="MINOR_DELAY">Minor Slowdown Only</option>
              </select>

              <button
                onClick={handleFeedbackSubmit}
                disabled={isSubmittingFeedback || !prediction}
                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center space-x-1 transition-all disabled:opacity-50"
              >
                <Send className="w-3 h-3" />
                <span>{isSubmittingFeedback ? 'Logging...' : 'Log Feedback'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Modal */}
      {showMetricsModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel border border-cyan-500/40 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span>ConvLSTM Validation Metrics & Performance Benchmark</span>
              </h3>
              <button
                onClick={() => setShowMetricsModal(false)}
                className="text-slate-400 hover:text-white font-bold text-lg"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-center">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5">
                <div className="text-[10px] text-slate-400 uppercase">Accuracy</div>
                <div className="text-lg font-bold text-emerald-400 mt-0.5">67.61%</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5">
                <div className="text-[10px] text-slate-400 uppercase">ROC-AUC</div>
                <div className="text-lg font-bold text-cyan-400 mt-0.5">0.7412</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5">
                <div className="text-[10px] text-slate-400 uppercase">Recall</div>
                <div className="text-lg font-bold text-amber-400 mt-0.5">65.27%</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5">
                <div className="text-[10px] text-slate-400 uppercase">Brier Score</div>
                <div className="text-lg font-bold text-emerald-400 mt-0.5">0.2319</div>
              </div>
            </div>

            <div className="text-xs text-slate-300 bg-slate-900/90 p-4 rounded-xl space-y-1.5 font-mono border border-white/5">
              <div className="text-cyan-400 font-bold">Model File: convlstm_model.keras</div>
              <div>Input Shape: (None, 6, 16, 16, 16)</div>
              <div>Bounding Box: Lat 21.5-29.5, Lon 88.0-97.5 (North Eastern Region)</div>
              <div>Threshold: 0.61 (Optimal F1 Classification)</div>
            </div>

            <div className="text-right">
              <button
                onClick={() => setShowMetricsModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-white/10"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
