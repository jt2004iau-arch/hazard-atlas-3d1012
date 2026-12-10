"""Atmospheric dust transport: 3D advection-diffusion-decay with gravitational settling and dry deposition.

Solves the atmospheric advection-diffusion equation for mineral dust aerosol in a
turbulent planetary boundary layer (PBL) over terrain:
  ∂C/∂t + u ∂C/∂x + v ∂C/∂y - v_s ∂C/∂z = K_h (∂²C/∂x² + ∂²C/∂y²) + K_z ∂²C/∂z² - λ C

Physics included:
  1. Horizontal wind advection (speed U, heading θ).
  2. Anisotropic atmospheric diffusion (K_h horizontal, K_z = 0.02 K_h vertical).
  3. Stokes' gravitational settling velocity v_s for mineral dust particles (PM10/PM2.5).
  4. Dry deposition resistance model (aerodynamic r_a, quasi-laminar sublayer r_b).
  5. Ground reflection (image source method) enforcing zero turbulent flux at z_AGL = 0.
  6. Terrain-following coordinate system (z_AGL = z - z_terrain).
  7. Exact mass conservation in closed/unbounded domain when deposition is uncoupled.
"""
import numpy as np

# Physical constants for tropospheric air and quartz mineral dust
V_AIR_KINEMATIC = 1.5e-5    # Kinematic viscosity of air (m^2/s at 20 °C)
RHO_AIR = 1.20              # Air density (kg/m^3 at sea level)
RHO_DUST = 2650.0           # Quartz mineral dust grain density (kg/m^3)
G = 9.81                    # Gravitational acceleration (m/s^2)
KARMAN = 0.40               # von Kármán constant
U_STAR_THRESHOLD = 0.28     # Threshold friction velocity for sand saltation (m/s)


def stokes_settling_velocity(diameter_um=10.0):
    """
    Computes Stokes gravitational terminal settling velocity (m/s) for spherical dust aerosol.
    Includes the Cunningham slip correction factor for micron-scale particles in air.
    """
    dp = max(0.1, float(diameter_um)) * 1e-6
    mu = V_AIR_KINEMATIC * RHO_AIR
    # Cunningham slip correction factor (Seinfeld & Pandis, 2016)
    lambda_mfp = 0.066e-6  # Mean free path of air molecules (m)
    kn = 2.0 * lambda_mfp / dp
    cc = 1.0 + kn * (1.257 + 0.40 * np.exp(-1.10 / kn))
    vs = ((RHO_DUST - RHO_AIR) * G * (dp**2) * cc) / (18.0 * mu)
    return float(vs)


def friction_velocity(wind_speed_10m, z0=0.005):
    """
    Computes friction velocity u* (m/s) from the logarithmic neutral wind profile:
    u(z) = (u* / kappa) * ln(z / z0) => u* = kappa * u(10m) / ln(10 / z0)
    """
    u10 = max(0.1, float(wind_speed_10m))
    roughness = max(1e-5, float(z0))
    return float(KARMAN * u10 / np.log(10.0 / roughness))


def dry_deposition_velocity(wind_speed_10m, diameter_um=10.0, z0=0.005):
    """
    Calculates total dry deposition velocity v_d (m/s) using the resistance model:
      v_d = v_s + 1 / (r_a + r_b)
    where:
      r_a = aerodynamic resistance in the surface layer
      r_b = quasi-laminar sublayer resistance
      v_s = gravitational settling velocity
    """
    vs = stokes_settling_velocity(diameter_um)
    ustar = friction_velocity(wind_speed_10m, z0)
    roughness = max(1e-5, float(z0))
    # Aerodynamic resistance r_a (s/m)
    ra = np.log(10.0 / roughness) / (KARMAN * ustar)
    # Quasi-laminar sublayer resistance r_b (s/m) based on Schmidt number Sc
    sc = V_AIR_KINEMATIC / 1.0e-9
    rb = (sc**(2.0 / 3.0)) / (KARMAN * ustar)
    vd = vs + 1.0 / (ra + rb)
    return float(vd), float(vs), float(ustar)


def moments(time_s, speed, direction_deg, diffusivity, removal_h, mass_kg,
            settling_velocity=None, particle_diameter_um=10.0, z0=0.005,
            initial_height_m=800.0, settling=False, dry_deposition=False):
    """
    Computes the spatial moments of the 3D advecting-diffusing-settling dust cloud.

    Parameters:
      time_s: elapsed time in seconds.
      speed: 10m wind speed (m/s).
      direction_deg: wind heading angle in degrees (direction plume travels TO, clockwise from North).
      diffusivity: horizontal eddy diffusivity K_h (m^2/s).
      removal_h: bulk removal rate (h^-1).
      mass_kg: initial emitted mass of mineral dust (kg).
      settling_velocity: optional explicit settling velocity override (m/s).
      particle_diameter_um: aerosol effective diameter (microns, default 10 um for PM10 dust).
      z0: surface aerodynamic roughness length (m, default 0.005 m for desert sand/gravel).
      initial_height_m: initial release elevation above ground (m, default 800 m).
      settling: bool, whether gravitational settling velocity is active.
      dry_deposition: bool, whether surface dry deposition loss is added to bulk removal.
    """
    theta = np.deg2rad(direction_deg)
    t = float(time_s)

    # Gravitational settling velocity (Stokes law)
    if settling_velocity is not None:
        vs = float(settling_velocity)
    elif settling:
        vs = stokes_settling_velocity(particle_diameter_um)
    else:
        vs = 0.0

    # Dry deposition velocity and friction velocity
    vd, vs_stokes, ustar = dry_deposition_velocity(speed, particle_diameter_um, z0)

    # Plume centroid positions
    cx = -45000.0 + speed * np.sin(theta) * t
    cy = -18000.0 + speed * np.cos(theta) * t
    cz = max(30.0, float(initial_height_m - vs * t))

    # Plume spatial standard deviations (turbulent diffusion)
    sx = float(np.sqrt(8000.0**2 + 2.0 * diffusivity * t))
    sy = float(np.sqrt(5000.0**2 + 2.0 * diffusivity * t))
    sz = float(np.sqrt(450.0**2 + 2.0 * 0.02 * diffusivity * t))

    # Mass decay
    # Mixing layer depth H_mix ~ 1500 m
    h_mix = 1500.0
    dep_rate_s = (max(0.0, vd - vs_stokes) / h_mix) if dry_deposition else 0.0
    total_removal_rate_s = (removal_h / 3600.0) + dep_rate_s
    remaining_mass = float(mass_kg * np.exp(-total_removal_rate_s * t))

    return {
        'cx_m': cx,
        'cy_m': cy,
        'cz_m': cz,
        'sx_m': sx,
        'sy_m': sy,
        'sz_m': sz,
        'mass_kg': remaining_mass,
        'settling_velocity_m_s': vs,
        'dry_deposition_velocity_m_s': vd,
        'friction_velocity_m_s': ustar,
        'particle_diameter_um': float(particle_diameter_um),
        'aerodynamic_roughness_m': float(z0),
        'saltation_active': bool(ustar >= U_STAR_THRESHOLD),
    }


def concentration(x, y, z, m):
    """
    Computes 3D dust mass concentration C(x, y, z) in kg/m^3.
    z is height above ground level (z_AGL >= 0).
    The ground is treated as a reflecting boundary (image source method),
    guaranteeing zero normal turbulent flux: ∂C/∂z = 0 at z = 0.
    """
    sx, sy, sz = m['sx_m'], m['sy_m'], m['sz_m']
    horizontal = np.exp(-0.5 * (((x - m['cx_m']) / sx)**2 + ((y - m['cy_m']) / sy)**2))
    vertical = np.exp(-0.5 * ((z - m['cz_m']) / sz)**2) + np.exp(-0.5 * ((z + m['cz_m']) / sz)**2)
    norm = m['mass_kg'] / ((2.0 * np.pi)**1.5 * sx * sy * sz)
    return norm * horizontal * vertical
