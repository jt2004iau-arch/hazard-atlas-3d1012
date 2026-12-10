"""Parametric tropical cyclone vortex with Holland (1980) gradient-wind balance.

Calculates the 2D surface wind vector (u, v) and atmospheric sea-level pressure field p(x, y)
under gradient wind balance including Coriolis acceleration f, central pressure deficit,
and wind-stress drag coupling to shallow-water ocean surge.

References:
  - Holland, G. J. (1980). An analytic model of the wind and pressure profiles in hurricanes.
    Monthly Weather Review, 108(8), 1212-1218.
  - Powell, M. D. et al. (2003). Reduced drag coefficient for high wind speeds in tropical cyclones.
    Nature, 422(6929), 279-283.
  - Wu, J. (1982). Wind-stress coefficients over sea surface from breeze to hurricane. JGR, 87(C12), 9704-9708.
"""
import numpy as np
from .water import RHO_WATER

RHO_AIR = 1.15         # Marine tropical air density (kg/m^3)
P_AMBIENT = 101325.0    # Ambient background atmospheric pressure (Pa, 1013.25 hPa)
OMEGA_EARTH = 7.2921e-5 # Earth angular rotation rate (rad/s)


def coriolis_parameter(latitude_deg):
    """Computes the planetary Coriolis parameter f = 2 * Omega * sin(lat) in s^-1."""
    return float(2.0 * OMEGA_EARTH * np.sin(np.deg2rad(latitude_deg)))


def drag_coefficient(wind_speed):
    """
    Dynamic ocean wind stress drag coefficient Cd based on Wu (1982)
    with Powell et al. (2003) high-wind saturation cap at 0.0025.
    """
    speed = np.asarray(wind_speed)
    cd = (0.8 + 0.065 * speed) * 1.0e-3
    return np.clip(cd, 0.0010, 0.0025)


def vortex(x, y, t, duration, vmax, radius, rotation=1, lat_deg=18.0, model='holland'):
    """
    Computes 2D cyclone wind components (u, v) in m/s and surface pressure p in Pa.

    Parameters:
      x, y: coordinate grids in metres.
      t: elapsed time (s).
      duration: scenario duration (s).
      vmax: peak 10m wind speed (m/s).
      radius: radius of maximum wind Rmax (m).
      rotation: 1 for Northern Hemisphere (counterclockwise), -1 for Southern Hemisphere.
      lat_deg: center latitude in degrees.
      model: 'holland' (Holland 1980 gradient balance) or 'rankine' (modified Rankine).
    """
    # Prescribed cyclone track moving from southwest to northeast across basin
    dur = max(1.0, float(duration))
    cx = -85000.0 + 140000.0 * float(t) / dur
    cy = -45000.0 + 85000.0 * float(t) / dur
    rx = x - cx
    ry = y - cy
    r = np.sqrt(rx * rx + ry * ry)

    f = coriolis_parameter(lat_deg) * rotation

    if vmax <= 0.0:
        return np.zeros_like(r), np.zeros_like(r), np.full_like(r, P_AMBIENT), cx, cy

    if model == 'holland':
        # Holland B parameter (shape parameter, typically 1.2 to 1.6 in tropical basins)
        B = 1.35
        # Central pressure deficit Delta_P (Pa) physically coupled to Vmax:
        # Vmax = sqrt(B * Delta_P / (rho_air * e)) => Delta_P = rho_air * e * Vmax^2 / B
        delta_p = (RHO_AIR * np.e * (vmax**2 + abs(f)*radius*vmax)) / B
        p_central = P_AMBIENT - delta_p

        r_safe = np.maximum(r, 10.0)
        q = float(radius) / r_safe
        exp_term = np.exp(- (q**B))
        pressure = p_central + delta_p * exp_term

        # Cyclostrophic / gradient wind balance including Coriolis force:
        # V = sqrt((f*r/2)^2 + (B*Delta_P/rho_air)*(R/r)^B * exp(-(R/r)^B)) - |f|*r/2
        term1 = (B * delta_p / RHO_AIR) * (q**B) * exp_term
        term_sqrt = np.maximum(0.0, (0.5 * f * r)**2 + term1)
        speed = np.sqrt(term_sqrt) - 0.5 * abs(f) * r

    else:
        # Modified Rankine / Burgess vortex
        q = r / max(1.0, float(radius))
        speed = vmax * q * np.exp(0.5 * (1.0 - q * q))
        deficit = 0.5 * RHO_AIR * (vmax**2) * np.exp(1.0 - q * q)
        pressure = P_AMBIENT - deficit

    # Decompose into eastward (u) and northward (v) wind components
    # rotation=1: Counterclockwise (u = -V * sin(theta), v = +V * cos(theta))
    r_safe = np.maximum(r, 1.0)
    u = -rotation * speed * (ry / r_safe)
    v = rotation * speed * (rx / r_safe)

    # Calm in the central eye (r < 1m)
    u = np.where(r < 1.0, 0.0, u)
    v = np.where(r < 1.0, 0.0, v)

    return u, v, pressure, cx, cy


def acceleration(x, y, depth, t, duration, vmax, radius, rotation=1, lat_deg=18.0):
    """
    Computes horizontal momentum forcing accelerations (ax, ay) in m/s^2 imparted on ocean water:
      a = (tau_wind / (rho_water * H)) - (1 / rho_water) * grad(P_atm)
    incorporating dynamic surface drag Cd(U) and inverted barometer pressure forcing.
    """
    u, v, p, _, _ = vortex(x, y, t, duration, vmax, radius, rotation, lat_deg)
    dy = float(y[1, 0] - y[0, 0]) if y.shape[0] > 1 else 1000.0
    dx = float(x[0, 1] - x[0, 0]) if x.shape[1] > 1 else 1000.0
    dpdy, dpdx = np.gradient(p, dy, dx)

    speed = np.sqrt(u * u + v * v)
    cd = drag_coefficient(speed)
    # Wind stress scale: tau / (rho_water * H)
    scale = (RHO_AIR * cd) / (RHO_WATER * np.maximum(depth, 20.0))

    # 10-minute linear ramp avoids initial shock waves
    ramp = min(1.0, float(t) / 600.0)
    ax = ramp * (scale * speed * u - dpdx / RHO_WATER)
    ay = ramp * (scale * speed * v - dpdy / RHO_WATER)
    return ax, ay
