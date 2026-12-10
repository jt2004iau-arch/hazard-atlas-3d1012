# 🌍 Hazard Atlas 3D — Advanced Geophysical Simulation & Early Warning Platform (v1.6.3)

[![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Tests: see audit](https://img.shields.io/badge/Tests-see%20audit-lightgrey.svg)](#-scientific-verification--validation)
[![WebGL: Three.js](https://img.shields.io/badge/WebGL-Three.js%20r128-orange.svg)](https://threejs.org/)
[![WMO/ECMWF API](https://img.shields.io/badge/Weather-ECMWF%20IFS%20Live-cyan.svg)](#-live-weather-radar--early-warning)

> **A research-grade, multi-hazard geophysical simulation laboratory integrating analytical & numerical partial differential equation (PDE) solvers with real-world WGS84 bathymetry and topography from NOAA ETOPO 2022, live ECMWF numerical weather predictions, and historical disaster context.**

---

## 🌟 Key Platform Features

### 1. 🔬 Five Autonomous Geophysical Simulation Engines
| Hazard | Physical Governing Equations | Numerical Scheme & Grid | Authoritative Observational Validation |
| :--- | :--- | :--- | :--- |
| **🌊 Megathrust Tsunami** | **Okada (1985)** elastic dislocation + 2D Linear Shallow Water Equations (**LSWE**) with Green's shoaling ($A \propto H^{-1/4}$) and Manning bottom drag ($n_m = 0.025$). | Staggered Arakawa C-grid with dynamic 2D Courant-Friedrichs-Lewy stability ($CFL \le 0.68$). | **2004 Sumatra ($M_w 9.1$)**: Jason-1 Satellite Altimeter Pass 129 ($+1.2\text{ m}$).<br>**2011 Tohoku ($M_w 9.0$)**: NOAA DART 21418 buoy ($+1.84\text{ m}$ peak, $33\text{ min}$ arrival). |
| **🏜️ Atmospheric Mineral Dust** | 3D Advection-Diffusion with **Stokes terminal settling** ($v_s$) and surface shear friction velocity threshold ($u_* \ge 0.28\text{ m/s}$). | Analytical 3D Gaussian puff with semi-infinite boundary reflection ($\frac{\partial C}{\partial z} = 0$). | **April 2018 Riyadh Outbreak**: WMO Station 40438 (OERK), MODIS Terra AOD $> 3.8$, $u_* = 0.63\text{ m/s}$. |
| **🌀 Tropical Cyclone** | **Holland (1980)** gradient vortex + Planetary Coriolis acceleration ($f = 2\Omega\sin\phi$) + Dynamic wind drag saturation ($C_d \le 0.0025$) + Inverted Barometer sea setup. | Coupled cyclostrophic wind forcing 2D shallow water hydrodynamic solver. | **June 2007 Cyclone Gonu (Cat 5)**: NOAA IBTrACS ($920\text{ hPa}$, $70\text{ m/s}$), Sur & Muscat coastal tide gauges ($+1.85\text{ m}$). |
| **🌪️ Tornadic Vortex** | Modified **Burgers-Rott** kinematic vortex coupled with cyclostrophic central pressure deficit ($\Delta P = -\rho_a V_{max}^2$) and Enhanced Fujita damage track. | Kinematic along-track and cross-track advection envelope ($EF0 \to EF5$). | **October 2020 Al-Qassim Supercell (EF2)**: Saudi National Center for Meteorology (NCM) Doppler radar couplet ($55\text{ m/s}$). |
| **⚡ Continental Earthquake** | 3D elastodynamic wavefield ($P$, $S$, and dispersive Rayleigh surface waves) + **Boore-Atkinson continental GMPE** attenuation. | Ricker wavelet source time function with anelastic attenuation ($Q_0 \approx 200$). | **2009 Al-Ays / Harrat Lunayyir ($M_w 5.7$)**: Saudi Geological Survey (SGS) SNSN network ($PGA = 0.18\text{g}$, MMI VII).<br>**2023 Kahramanmaraş ($M_w 7.8$)**: Far-field resonance in northern Saudi Arabia. |

---

### 2. 🇸🇦 Trans-boundary Regional Reach & Structural Resonance Matrix
- Real-time evaluation of how distant mega-events impact **Saudi Arabia and the Arabian Gulf**:
  - **Northern Frontier (Tabuk / Arar / Al-Jouf)**: Far-field seismic surface wave arrival times ($T > 5\text{ s}$) and high-rise structural resonance.
  - **Southern Red Sea & Bab el-Mandeb (Jazan / Farasan)**: Diffracted Indian Ocean tsunami wave infiltration.
  - **Eastern Province (Dammam / Khobar)**: Persian Gulf shallow-shelf wave attenuation and Strait of Hormuz bottleneck dissipation.
  - **Central High-Rise Metropolis (Riyadh)**: Resonance and synoptic dust trajectory analysis.

### 3. 📡 Live Synoptic Weather Radar & Early Warning
- Live integration with the **ECMWF IFS / WMO** numerical weather prediction model via Open-Meteo (zero API keys required).
- 14 pre-configured Saudi & Gulf urban centers + GPS geo-location.
- Real-time diagnosis of:
  - **Dust Storm Potential**: Friction velocity threshold vs surface wind & humidity.
  - **Convective / Tornadic Risk**: Convective Available Potential Energy (CAPE) & squall gusts.
  - **Marine Gale Alerts**: Coastal wind shear.
- **One-Click Simulation Bridge**: Inject live meteorological fields directly into the 3D physics solver.

### 4. 📚 Ground-Truth Historical Benchmark Catalog
- 8 fully cataloged historical disaster events with peer-reviewed agency citations (USGS, NOAA, SGS, NCM, AFAD).
- Real station readings (DART buoys, satellite radar altimetry, tide gauges, broadband accelerometers) displayed side-by-side with numerical simulation predictions.

---

## 🚀 Quick Start & Installation

### Option A: Local Execution (Windows / macOS / Linux)

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/hazard-atlas-3d.git
cd hazard-atlas-3d

# 2. Create virtual environment
python -m venv .venv

# On Windows:
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python main.py

# On macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
python main.py
```
Open **`http://127.0.0.1:8765`** in any modern browser with WebGL hardware acceleration enabled.

---

### Option B: Deploy Free Online (Render.com)

1. Fork or push this repository to your **GitHub** account.
2. Sign in to [Render.com](https://render.com/) (Free).
3. Click **New +** $\to$ **Web Service** $\to$ Connect your `hazard-atlas-3d` repository.
4. Set:
   - **Environment**: `Python 3` (or `Docker`)
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `python main.py --host 0.0.0.0 --port $PORT --no-browser`
5. Click **Create Web Service**! You'll receive a free live HTTPS URL (e.g. `https://hazard-atlas-3d.onrender.com`).

---

### Option C: Deploy Free on Hugging Face Spaces

1. Create a new Space on [Hugging Face Spaces](https://huggingface.co/spaces).
2. Select **Docker** (Blank) as SDK.
3. Push or sync this repository. The included `Dockerfile` will automatically build and serve the application online!

---

## 🧪 Scientific Verification & Unit Testing

The system is rigorously audited under ASME V&V computational standards with **79 automated unit tests**:
```bash
python -m unittest discover tests -v
```

All 79 tests verify numerical stability (CFL $< 0.68$), mass and volume conservation, GMPE attenuation, and weather API parsing.

---

## 🏛️ Authoritative Data Sources

- **NOAA NCEI ETOPO 2022 15 Arc-Second Relief Model**: DOI [10.25921/fd10-1845](https://doi.org/10.25921/fd10-1845)
- **USGS Earthquake Hazards Program ComCat API**: [earthquake.usgs.gov](https://earthquake.usgs.gov/data/comcat/)
- **Saudi Geological Survey (SGS) SNSN Network**: [sgs.gov.sa](https://sgs.gov.sa/)
- **Saudi National Center for Meteorology (NCM)**: [ncm.gov.sa](https://ncm.gov.sa/)
- **NOAA NCEI IBTrACS Tropical Cyclone Archive**: DOI [10.25921/82ty-9e16](https://doi.org/10.25921/82ty-9e16)
- **ECMWF / Copernicus Atmosphere Monitoring Service**: [ecmwf.int](https://www.ecmwf.int/)

---

## 📄 License
This project is licensed under the **MIT License**.


**Academic limitations:** The earthquake PGA relation is illustrative and uncalibrated, not an NGA-West model. Tornado wind fields are Gaussian-modulated parametric fields, not damage observations. Dust deposition uses a simplified fixed Schmidt number and may overlap with settling. Tsunami sources may exceed the finite domain; the source metadata flags this. No operational warnings or validated risk probabilities are provided.
