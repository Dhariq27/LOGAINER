# LOGAINER – AI-Based Smart Logistics & Accessibility Intelligence

<p align="center">
  <strong>Intelligent Logistics. Smarter Routes. Resilient Connectivity.</strong>
</p>

<p align="center">
  AI-Powered Logistics Visibility & Terrain Accessibility Platform for India's North Eastern Region
</p>

---

## Overview

LOGAINER is an AI-powered logistics visibility and terrain accessibility intelligence platform designed to address transportation and supply-chain challenges across India's North Eastern Region (NER).

The eight North Eastern states face significant logistics challenges due to mountainous terrain, heavy monsoon rainfall, landslides, flash floods and transportation disruptions.

These conditions can affect the movement of essential supplies, including medicines, vaccines, medical oxygen, food grains and petroleum products.

LOGAINER combines geospatial intelligence, machine learning, route optimization, fleet monitoring and offline-first reporting to support more informed logistics planning and emergency response.

The platform aims to improve route accessibility assessment, identify potential disruptions and support supply-chain continuity in geographically challenging regions.

## Problem Statement

Traditional logistics systems often struggle to account for rapidly changing terrain and weather conditions.

Major challenges include:

- Landslides and flash floods disrupting critical transportation routes.
- Limited connectivity in remote mountainous regions.
- Difficulties monitoring vehicle movements and essential supply conditions.
- Delays in identifying inaccessible districts and affected routes.
- Lack of integrated geographical and disruption-risk intelligence.

LOGAINER addresses these challenges through a unified logistics intelligence platform.

## Key Features

### 1. Interactive GIS & Hazard Intelligence
- Interactive mapping across all eight North Eastern states.
- Geographical visualization using Leaflet and OpenStreetMap.
- Terrain, landslide vulnerability and flood-zone layers.
- Route accessibility and chokepoint visualization.
- Fleet and location monitoring.

### 2. AI-Powered Route Optimization
- A* pathfinding algorithm for route selection.
- Terrain and elevation-aware route evaluation.
- ConvLSTM-based spatiotemporal disruption-risk scoring.
- Comparison of direct routes and alternative bypass routes.
- Route distance, estimated travel time and risk assessment.

### 3. Machine Learning Risk Prediction
- ConvLSTM-based spatiotemporal prediction architecture.
- Processes 16 input feature channels over a 16×16 spatial grid.
- Uses a rolling six-frame sequence buffer.
- Generates disruption probability and LOW, MEDIUM or HIGH risk classifications.
- Includes model evaluation and feedback verification.

### 4. GPS Fleet Tracking & Cold-Chain Monitoring
- Vehicle location visualization.
- Simulated GPS fleet movements.
- Temperature monitoring for sensitive medical supplies.
- Vaccine and cryogenic oxygen monitoring scenarios.
- Driver emergency SOS functionality.

### 5. District Connectivity & Supply Intelligence
- District Connectivity Index (DCI).
- Monitoring of essential supply reserves.
- Medical oxygen, pharmaceutical, food grain and diesel reserve tracking.
- Identification of potentially isolated districts.
- Emergency drone and airlift dispatch recommendations.

### 6. Offline-First Incident Reporting
- GPS-based incident location detection.
- Photo-based incident reporting.
- Obstacle categorization and road passability status.
- Local storage of reports during connectivity loss.
- Automatic synchronization when network connectivity returns.

### 7. Disaster & Emergency Response Mode
- Simulated monsoon and extreme-weather scenarios.
- Emergency route reassignment.
- Green corridor identification.
- Emergency logistics and drone mission planning.

### 8. Multilingual Voice Broadcast
- Browser-based speech synthesis.
- Support for English, Hindi, Assamese, Bengali, Manipuri, Mizo, Bodo and Khasi.
- Multilingual emergency communication scenarios.

## System Architecture

```text
             React + TypeScript Frontend
                         |
               GIS & Logistics Dashboard
                         |
                FastAPI Backend
                         |
         +---------------+----------------+
         |               |                |
      PostgreSQL      Route Engine     ML Engine
      + PostGIS           |                |
         |             A* Search        ConvLSTM
         |             OSRM             Risk Model
         |                |                |
         +----------------+----------------+
                          |
                  Logistics Intelligence
                          |
          +---------------+----------------+
          |               |                |
       Fleet          Incident           District
      Tracking        Reporting         Connectivity
          |               |                |
          +---------------+----------------+
                          |
                Emergency Response
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| UI | Tailwind CSS |
| Mapping | Leaflet, OpenStreetMap |
| Backend | Python, FastAPI |
| Database | PostgreSQL, PostGIS, SQLite |
| Data Processing | Pandas, NumPy, GeoPandas |
| Machine Learning | Keras, ConvLSTM |
| Route Optimization | A* Pathfinding, OSRM |
| Authentication | JWT, bcrypt |
| Real-Time Communication | WebSockets |
| Offline Storage | IndexedDB, LocalStorage |
| Browser Voice | Web Speech API |

## AI-Based Route Optimization

LOGAINER evaluates alternative routes using terrain accessibility and predicted disruption risk.

The route evaluation model considers:

- Travel distance.
- Predicted disruption risk.
- Elevation gradient.
- Potential delay penalties.

The conceptual route cost function is:

```text
Cost(e) = Distance ×
          (1 + α × ConvLSTM Risk
             + β × Elevation Gradient)
          + Delay Penalty
```

The route engine compares multiple candidate paths:

- Route A – Direct trunk highway.
- Route B – AI risk-mitigated bypass.
- Route C – Secondary mountain ridge bypass.

The objective is to identify safer and more accessible transportation alternatives.

## Machine Learning Architecture

The ConvLSTM prediction component is designed to analyze spatial and temporal patterns associated with potential logistics disruptions.

**Model configuration:**

| Parameter | Configuration |
|---|---|
| Architecture | ConvLSTM |
| Input Channels | 16 |
| Spatial Grid | 16 × 16 |
| Sequence Buffer | 6 frames |
| Framework | Keras |
| Output | Disruption Probability |
| Risk Classification | LOW / MEDIUM / HIGH |
| Reported ROC-AUC | 0.741 |

The reported ROC-AUC belongs to the project's configured evaluation and should be interpreted in the context of its underlying dataset and testing methodology.

## Project Structure

The project includes the following major application modules:

```text
LOGAINER/
│
├── frontend/
│   ├── GISMap.tsx
│   ├── RouteOptimizer.tsx
│   ├── MLRiskPredictor.tsx
│   ├── FleetTracker.tsx
│   ├── DistrictHealth.tsx
│   ├── IncidentReportModal.tsx
│   ├── DisasterModeCenter.tsx
│   └── VoiceBroadcastModal.tsx
│
├── backend/
│   ├── run_server.py
│   └── venv/
│
├── package.json
└── README.md
```

*This is a high-level representation of the documented modules, not an exhaustive repository directory listing.*

## Installation & Setup

### Prerequisites

- Python
- Node.js and npm
- Git
- A compatible browser

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd logainer
```

Replace the repository URL with your actual GitHub repository URL.

### 2. Start the Backend

```bash
./backend/venv/bin/python backend/run_server.py
```

The backend API will be available at:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Start the Frontend

Open another terminal in the project directory:

```bash
npm install
npm run dev
```

The frontend will be available at:

```text
http://127.0.0.1:5174
```

Depending on the Vite configuration, it may use port 5173 instead.

### 4. Environment Configuration

Configure required API keys, database connections and application settings using the project's environment configuration.

Do not commit secret keys, credentials or private configuration files to GitHub.

## Security & Reliability

LOGAINER incorporates several design considerations:

- Role-based access control for different logistics stakeholders.
- JWT-based authentication.
- Password hashing with bcrypt.
- Offline incident storage and reconnection synchronization.
- WebSocket-based communication.
- Fallback storage mechanisms.
- Emergency reporting and monitoring workflows.

## Responsible AI & Project Limitations

- Fleet movement and emergency scenarios may use simulated data.
- Weather and hazard predictions depend on the configured data sources and model inputs.
- Route recommendations are decision-support outputs, not guarantees of road safety.
- The reported model performance requires further validation on representative real-world data.
- Live operational deployment would require verified GIS, weather, road-condition and telemetry integrations.
- Emergency response decisions should remain under authorized human supervision.

## Future Enhancements

- Integration with verified real-time government road and weather datasets.
- Improved geospatial hazard prediction.
- Real-world GPS and IoT telemetry integration.
- Advanced route optimization using continuously updated conditions.
- Improved multilingual emergency communication.
- Deployment-ready monitoring and security infrastructure.

## Project Information

**Project:** LOGAINER – AI-Based Smart Logistics & Accessibility Intelligence

**Category:** Artificial Intelligence / Machine Learning / Geospatial Technology / Full Stack Development

**Target Region:** North Eastern Region, India

**Developed by:** Mohammed Dhariq I B and Team

**GitHub:** Add your repository URL when available.

---

*LOGAINER – Connecting remote regions through intelligent logistics and accessibility.*
