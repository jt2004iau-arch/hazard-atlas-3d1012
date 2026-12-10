"""Tornado vortex dynamics and damage swath engine.

Solves cyclostrophic vortex balance (Gaussian-modulated profile),
central atmospheric pressure drop, vertical updraft velocity, and ground damage swath
categorized under the Enhanced Fujita Scale (EF0 - EF5).
"""
import math
import numpy as np

AIR_DENSITY = 1.20  # kg/m^3

EF_LEVELS = [
    (29.0, 'EF0', 'Light damage (29–38 m/s / 65–85 mph): Broken branches, sign boards damaged.'),
    (38.0, 'EF1', 'Moderate damage (38–49 m/s / 86–110 mph): Roof surfaces peeled, mobile homes overturned.'),
    (50.0, 'EF2', 'Considerable damage (50–60 m/s / 111–135 mph): Roofs torn off, large trees snapped.'),
    (61.0, 'EF3', 'Severe damage (61–74 m/s / 136–165 mph): Exterior walls collapsed, heavy trees uprooted.'),
    (75.0, 'EF4', 'Devastating damage (75–89 m/s / 166–200 mph): Well-built houses leveled, cars thrown.'),
    (90.0, 'EF5', 'Incredible damage (≥90 m/s / ≥201 mph): Strong frame houses swept away, severe debarking.')
]


def ef_rating(wind_m_s):
    """Determine Enhanced Fujita rating from peak wind speed."""
    rating = 'Sub-Tornado'
    description = 'Below EF0 damage threshold (<29 m/s).'
    for thresh, name, desc in EF_LEVELS:
        if wind_m_s >= thresh:
            rating = name
            description = desc
    return rating, description


def tornado_vortex(xx, yy, t, total_t, v_max, core_radius_m, forward_speed_m_s, heading_deg, domain_length_m):
    """Calculate instantaneous wind vector (u, v), wind speed magnitude, and pressure deficit."""
    # Translation vector
    rad = math.radians(heading_deg)
    u_trans = forward_speed_m_s * math.sin(rad)
    v_trans = forward_speed_m_s * math.cos(rad)

    # Initial start position upwind so track crosses center
    half_path = 0.5 * forward_speed_m_s * total_t
    x0 = -half_path * math.sin(rad)
    y0 = -half_path * math.cos(rad)

    # Instantaneous center
    cx = x0 + u_trans * t
    cy = y0 + v_trans * t

    # Distance and angle from funnel core
    dx = xx - cx
    dy = yy - cy
    r = np.hypot(dx, dy)
    r_safe = np.maximum(r, 1e-3)
    r_norm = r_safe / core_radius_m

    # Gaussian-modulated tangential velocity profile
    # Smooth core and exponential far-field decay
    v_tangential = v_max * r_norm * np.exp(0.5 * (1.0 - r_norm**2))

    # Cyclonic rotation (counterclockwise in Northern Hemisphere, clockwise in South)
    # Unit vectors for tangential direction: (-dy/r, dx/r)
    u_rot = -v_tangential * (dy / r_safe)
    v_rot = v_tangential * (dx / r_safe)

    # Radial inflow near ground (convergence toward core)
    u_inflow = -0.35 * v_tangential * (dx / r_safe) * np.exp(-r_norm)
    v_inflow = -0.35 * v_tangential * (dy / r_safe) * np.exp(-r_norm)

    # Total ground-level wind vector (translation + rotation + inflow)
    u_total = u_trans + u_rot + u_inflow
    v_total = v_trans + v_rot + v_inflow
    speed = np.hypot(u_total, v_total)

    # Pressure deficit via cyclostrophic balance: dp/dr = rho * Vt^2 / r
    # Closed-form integration for Burgers-Rott profile:
    # Delta p(r) = -0.5 * rho * v_max^2 * exp(1.0 - r_norm^2)
    pressure_deficit_pa = -0.5 * AIR_DENSITY * (v_max**2) * np.exp(1.0 - r_norm**2)
    pressure_pa = 101325.0 + pressure_deficit_pa

    # Vertical updraft velocity w(r) near cloud base
    updraft_m_s = 0.65 * v_max * r_norm * np.exp(-0.5 * r_norm**2)

    return u_total, v_total, speed, pressure_pa, updraft_m_s, float(cx), float(cy)
