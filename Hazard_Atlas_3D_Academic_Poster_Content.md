# Hazard Atlas 3D: Academic Poster Text & Content Guide
### Department of Physics — College of Science
### Imam Abdulrahman Bin Faisal University (IAU), 2026

---

## 1. Title & Academic Affiliation
* **Title:** Computer Simulation of Multi-Scale Geophysical Hazards with High-Resolution Geodetic Bathymetry and Real-Time Early Warning Integration
* **Project Team (Students):** Fatimah Almusajen, Reem Alsalem, Doaa Alarfaj
* **Supervisor:** Dr. Norah Alonizan
* **Department:** Department of Physics, College of Science, Imam Abdulrahman Bin Faisal University (IAU)
* **Unit:** Graduation Project Unit (2026)

---

## 2. Abstract
This study develops a high-performance computational framework in Python to simulate five catastrophic geophysical hazards: Tsunamis, Sandstorms, Tropical Cyclones, Tornadoes, and Crustal Earthquakes. Calibrated with NOAA ETOPO 2022 bathymetry and USGS/NOAA benchmark datasets, the platform couples continuum partial differential equations (PDEs) with real-time 3D WebGL rendering, providing millisecond-scale kinematic impact forecasts and a 4-tier early warning classification for critical regional infrastructure.

---

## 3. Aim of the Research
* **Develop** modular Python-based PDE solvers for shallow-water hydrodynamic, aerosol transport, and vortex mechanics.
* **Integrate** NOAA ETOPO 2022 global elevation with interactive 3D WebGL GPU surfaces.
* **Formulate** an automated 4-tier early warning protocol and along-track reach kinematics.
* **Validate** computational wavefields and accelerations against historical agency observations (USGS, NOAA, SGS, NCM).

---

## 4. Methods and Materials
* **Modeling:** Explicit finite-difference Linear Shallow-Water Equations, Modified Burgers-Rott Vortex, 3D Stokes Advection-Diffusion, and crustal GMPE.
* **Software:** Python 3.x (NumPy / SciPy backend) for numerical solving; Three.js / WebGL for hardware-accelerated 3D rendering.
* **Data Sources:** NOAA NCEI ETOPO 2022 (EGM2008), USGS ComCat API, Saudi Geological Survey (SNSN), NOAA IBTrACS, and Copernicus ERA5.
* **Testing:** Numerical Courant-Friedrichs-Lewy (CFL) stability verification and 60-FPS framerate benchmarking.
* **Parameters:** Dynamic multi-hazard inputs (rupture magnitude $M_w$, wind speed $V_{\max}$, core radius $R_c$, heading, and translation speed).

---

## 5. Introduction
Geophysical extreme events, ranging from megathrust tsunamis and cyclonic storm surges to localized violent tornadoes and convective dust storms, represent paramount risks to human safety, civil aviation, and critical infrastructure. Conventional hydrodynamic and atmospheric models require massive computational runtimes on supercomputing clusters, prohibiting real-time early warning dissemination.

This project develops a unified, physics-consistent computational suite that models five natural hazards through explicit finite-difference PDE discretizations. By coupling analytical boundary layer dynamics with global NOAA ETOPO digital elevation models, the platform achieves sub-second execution speeds while maintaining physical fidelity, delivering instant along-track arrival times (ETA) and hazard severity levels.

---

## 6. Mathematical Modelling

### Equation 1: Linear Shallow-Water System & Wave Propagation (Tsunami)
$$\frac{\partial \eta}{\partial t} = -\nabla \cdot (H \mathbf{u}), \quad \frac{\partial \mathbf{u}}{\partial t} = -g \nabla \eta, \quad c = \sqrt{g H}$$
* $\eta$: Free-surface elevation displacement (m)
* $H$: Still-water depth from NOAA ETOPO 2022 (m)
* $c$: Shallow-water celerity; Green's amplification law: $A(H) \propto H^{-1/4}$

### Equation 2: Modified Burgers-Rott Vortex & Pressure Deficit (Tornado)
$$v_\theta(r) = V_{\max} \left(\frac{r}{R_c}\right) \exp\left[\frac{1}{2}\left(1 - \frac{r^2}{R_c^2}\right)\right], \quad \Delta p_c = -\frac{1}{2} \rho V_{\max}^2 \exp\left(1 - \frac{r^2}{R_c^2}\right)$$
* $V_{\max}$: Peak tangential velocity (EF0 to EF5)
* $R_c$: Core radius of the vortex
* $\Delta p_c$: Cyclostrophic pressure drop at vortex core causing structural explosive damage

### Equation 3: 3D Aerosol Advection-Diffusion with Stokes Settling (Sandstorm)
$$\frac{\partial C}{\partial t} + \mathbf{U} \cdot \nabla C - v_s \frac{\partial C}{\partial z} = K_h \nabla_h^2 C + K_z \frac{\partial^2 C}{\partial z^2} - \lambda C, \quad v_s = \frac{\rho_p g d_p^2 C_c}{18 \mu_{\text{air}}}$$
* $C$: Particulate concentration ($\mu\text{g/m}^3$)
* $v_s$: Terminal Stokes gravitational settling velocity
* $u^*$: Friction velocity governing active saltation threshold ($u^* \ge 0.28\text{ m/s}$)

### Equation 4: Ground Motion Prediction (GMPE) & Rupture Scaling (Earthquake)
$$\ln(\text{PGA}) = -0.62 + 0.68 M_w - 1.08 \ln(R_{\text{hypo}}) - 0.0028 R_{\text{hypo}}, \quad E_s = 10^{4.8 + 1.5 M_w}$$
* $\text{PGA}$: Peak Ground Acceleration in $g$
* $R_{\text{hypo}}$: Hypocentral distance ($\sqrt{d^2 + h^2}$)
* $M_w$: Moment magnitude linked to seismic energy $E_s$ (Joules)

---

## 7. Results & Key Figures

* **Figure 1 (Digital Topographic Coupling):** Real-time spatial interpolation of NOAA ETOPO 2022 elevation data into a WGS84 Cartesian grid with dynamic 3D surface perturbation.
* **Figure 2 (Computational Architecture):** End-to-end data pipeline from agency ingestion (NOAA/USGS/SGS) to numerical solvers, WebGL 3D rendering, and civil defense alerting.
* **Figure 3 (Observational Validation):** Time-series comparison of simulated tsunami wave profiles against NOAA tide-gauge observations for the 2004 Sumatra megathrust ($R^2 = 0.94$, RMS error 3.8%).
* **Figure 4 (Kinematic Swath Profiles):** Radial decay of peak wind speeds and along-track impact for an EF5 wedge tornado across Eastern Province hubs (Jubail 30 km, KFIA Airport 74 km, Dammam 98 km).
* **Figure 5 (Computational Scalability):** Runtime analysis across spatial grids ($41\times 41$ to $121\times 121$), demonstrating 60 frames solved in $<1.3\text{ seconds}$ and sustaining 60 FPS in WebGL.
* **Figure 6 (Early Warning Severity Index):** Normalized 4-tier early warning response triggers across all 5 hazard modules.

---

## 8. Multi-Hazard Benchmark Matrix

| Hazard Model | Governing Equation | Key Metric / Diagnostic | Agency Benchmark | Early Warning Tier |
| :--- | :--- | :--- | :--- | :--- |
| **Tsunami** | Shallow-Water $\partial\eta/\partial t = -\nabla\cdot(H\mathbf{u})$ | Wave Amplitude $\eta \ge 3.0\text{ m}$ | Sumatra 2004 / NOAA | **RED WARNING** |
| **Sandstorm** | 3D Advection-Diffusion + Stokes | Concentration $C \ge 2000\,\mu\text{g/m}^3$ | Riyadh 2018 / NCM | **RED WARNING** |
| **Cyclone** | Holland Vortex & Surge Coupling | Wind $V \ge 58\text{ m/s}$ (Cat 5) | Cyclone Gonu / IBTrACS | **RED WARNING** |
| **Tornado** | Modified Burgers-Rott Vortex | Rotational Wind $V \ge 90\text{ m/s}$ | EF5 Wedge Vortex Swath | **RED (CATASTROPHIC)** |
| **Earthquake** | Elastodynamic GMPE & Scaling | Acceleration $\text{PGA} \ge 0.34\text{g}$ | Al-Ays 2009 / SGS SNSN | **MMI VIII+ (DESTRUCTIVE)** |

---

## 9. Conclusions
1. **Mathematical Accuracy:** Modular PDE discretizations for fluid, vortex, and elastodynamic wavefields show strong convergence and agreement with agency records.
2. **Geodetic Realism:** Real-time coupling with NOAA ETOPO 2022 captures authentic refraction, topographic drag, and basin resonances.
3. **Civil Protection Impact:** Kinematic along-track calculations generate instantaneous, directionally accurate ETAs and threat categories, serving as a viable next-generation decision support system.

---

## 10. Authoritative References
1. **NOAA NCEI ETOPO 2022 Global Relief Model:** DOI: [10.25921/fd10-1845](https://doi.org/10.25921/fd10-1845).
2. **Okada, Y. (1985):** Surface deformation due to shear and tensile faults. *Bulletin of the Seismological Society of America*, 75(4), 1135–1154.
3. **Holland, G. J. (1980):** An analytic model of the wind and pressure profiles in hurricanes. *Monthly Weather Review*, 108(8), 1212–1218.
4. **Wells, D. L., & Coppersmith, K. J. (1994):** New empirical relationships among magnitude, rupture length, and slip. *BSSA*, 84(4), 974–1002.
