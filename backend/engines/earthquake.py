"""Kinematic Ricker pulse and BSSA14 reference-rock median ground motion."""
import math
import numpy as np

# Continental upper crust physical constants
CRUST_DENSITY = 2700.0  # kg/m^3
SHEAR_MODULUS = 3.2e10   # Pa (32 GPa rigidity)
P_WAVE_VELOCITY = 6000.0  # m/s (6.0 km/s)
S_WAVE_VELOCITY = 3500.0  # m/s (3.5 km/s)
RAYLEIGH_VELOCITY = 3150.0  # m/s (3.15 km/s surface wave)
QUALITY_FACTOR_Q = 200.0  # Anelastic attenuation factor

MMI_LEVELS = [
    (0.0017, 'I', 'Instrumental: Not felt except by very few under especially favorable conditions.'),
    (0.014, 'II–III', 'Weak: Felt only by a few persons at rest, especially on upper floors of buildings.'),
    (0.039, 'IV', 'Light: Felt indoors by many, outdoors by few. Dishes, windows, doors disturbed.'),
    (0.092, 'V', 'Moderate: Felt by nearly everyone; many awakened. Some dishes, windows broken.'),
    (0.18, 'VI', 'Strong: Felt by all, many frightened. Some heavy furniture moved; a few instances of fallen plaster.'),
    (0.34, 'VII', 'Very Strong: Damage negligible in buildings of good design; slight to moderate in well-built ordinary structures.'),
    (0.65, 'VIII', 'Severe: Damage slight in specially designed structures; considerable damage in ordinary substantial buildings.'),
    (1.24, 'IX', 'Violent: Damage considerable in specially designed structures; buildings shifted off foundations.'),
    (2.00, 'X+', 'Extreme: Some well-built wooden structures destroyed; most masonry and frame structures destroyed.')
]


def mmi_scale(pga_g):
    """Determine Modified Mercalli Intensity (MMI) rating and description from PGA in g."""
    rating = 'I'
    desc = MMI_LEVELS[0][2]
    for thresh, name, description in MMI_LEVELS:
        if pga_g >= thresh:
            rating = name
            desc = description
    return rating, desc


def seismic_scaling_relations(mw):
    """Compute standard Wells & Coppersmith (1994) and Hanks & Kanamori (1979) scaling parameters."""
    # Seismic moment M0 in N*m: log10(M0) = 1.5 * Mw + 9.05
    m0_nm = 10.0 ** (1.5 * mw + 9.05)

    # Radiated energy in Joules (Gutenberg-Richter): log10(Es) = 4.8 + 1.5 * Mw
    energy_joules = 10.0 ** (4.8 + 1.5 * mw)

    # Empirical subsurface rupture length L in km: log10(L) = 0.59 * Mw - 2.44
    length_km = max(0.5, 10.0 ** (0.59 * mw - 2.44))

    # Empirical fault width W in km: log10(W) = 0.32 * Mw - 1.01
    width_km = max(0.5, 10.0 ** (0.32 * mw - 1.01))

    # Average coseismic slip D in metres: D = M0 / (mu * Area)
    area_m2 = (length_km * 1000.0) * (width_km * 1000.0)
    slip_m = m0_nm / (SHEAR_MODULUS * area_m2)

    # Source rupture duration in seconds
    duration_s = max(1.2, length_km * 1000.0 / 2800.0)

    return {
        'seismic_moment_nm': m0_nm,
        'radiated_energy_joules': energy_joules,
        'rupture_length_km': round(length_km, 2),
        'rupture_width_km': round(width_km, 2),
        'average_slip_m': round(slip_m, 2),
        'rupture_duration_s': round(duration_s, 1)
    }


def ground_motion_prediction(mw, rjb_km, vs30=760.0):
    """BSSA14 global median, strike-slip, no basin correction. Rjb in km.
    PGA in g, PGV in cm/s. Active shallow crust only; no uncertainty estimate.
    """
    rjb = np.maximum(0., np.asarray(rjb_km, dtype=float))
    def base(c):
        e1,e4,e5,e6,mh,c1,c2,c3,h,site,vc,f4,f5 = c
        dm = mw-mh
        fe = e1 + (e4*dm+e5*dm**2 if dm<=0 else e6*dm)
        r = np.hypot(rjb,h)
        return fe+(c1+c2*(mw-4.5))*np.log(r)+c3*(r-1)
    pga=(.4856,1.431,.05053,-.1662,5.5,-1.134,.1917,-.008088,4.5,-.6,1500,-.15,-.00701)
    pgv=(5.078,1.073,-.1536,.2252,6.2,-1.243,.1489,-.00344,5.3,-.84,1300,-.1,-.00844)
    rock=np.exp(base(pga))
    def calc(c):
        site,vc,f4,f5=c[-4:]
        f2=f4*(np.exp(f5*(min(vs30,760)-360))-np.exp(f5*400))
        return np.exp(base(c)+site*np.log(min(vs30,vc)/760)+f2*np.log((rock+.1)/.1))
    return calc(pga),calc(pgv)


def seismic_wavefield(xx, yy, t, mw, focal_depth_km, strike_deg, rupture_vel_m_s, domain_length_m):
    """Calculate instantaneous dynamic vertical ground displacement and PGA map across DEM grid.

    Combines radiating Rayleigh surface wave pulses, S-wave wavefronts, and geometric/anelastic attenuation.
    """
    focal_depth_m = focal_depth_km * 1000.0
    rad_strike = math.radians(strike_deg)

    # Epicentral distance r in metres
    r_epi = np.hypot(xx, yy)
    r_safe = np.maximum(r_epi, 100.0)

    # 3D hypocentral distance R_hypo
    r_hypo = np.sqrt(r_safe**2 + focal_depth_m**2)
    r_hypo_km = r_hypo / 1000.0

    # Radiation pattern (quadrantal azimuth dependence for strike-slip fault: sin(2 * theta))
    theta = np.arctan2(yy, xx) - rad_strike
    radiation = np.sin(2.0 * theta)
    radiation_factor = 0.35 + 0.65 * np.abs(radiation)

    # Peak amplitude scaling from magnitude Mw
    # Reference surface displacement A0 in metres at 10 km hypocentral distance
    # Mw 6.5 -> ~0.045 m shaking amplitude near epicenter
    a0 = 0.008 * (10.0 ** (0.5 * (mw - 5.0)))

    # Dominant seismic frequency (Hz): lower frequency for larger magnitudes
    f0 = max(0.2, min(3.5, 1.8 / (1.0 + 0.3 * (mw - 5.0))))

    # Wave arrival times
    t_p = r_hypo / P_WAVE_VELOCITY
    t_s = r_hypo / S_WAVE_VELOCITY
    t_rayleigh = r_hypo / RAYLEIGH_VELOCITY

    # Ricker wavelet pulse centered around Rayleigh wave arrival
    tau_r = t - t_rayleigh
    phase_r = math.pi * f0 * tau_r
    ricker = (1.0 - 2.0 * (phase_r**2)) * np.exp(-(phase_r**2))

    # Anelastic attenuation Q and geometric 1/sqrt(r) cylindrical spreading for surface waves
    att_geo = np.sqrt(10000.0 / r_safe)
    att_q = np.exp(-math.pi * f0 * r_safe / (QUALITY_FACTOR_Q * RAYLEIGH_VELOCITY))

    # Dynamic vertical ground displacement in metres
    u_vertical = a0 * radiation_factor * att_geo * att_q * ricker

    # Enforce causality: no surface wave displacement before P-wave arrival
    u_vertical = np.where(t < t_p * 0.95, 0.0, u_vertical)

    # Approximate vertical strike-slip fault surface projection (line segment).
    along = xx*np.sin(rad_strike)+yy*np.cos(rad_strike)
    across = xx*np.cos(rad_strike)-yy*np.sin(rad_strike)
    half = seismic_scaling_relations(mw)['rupture_length_km']*500
    rjb = np.hypot(across, np.maximum(np.abs(along)-half,0))/1000
    pga_map_g, _ = ground_motion_prediction(mw, rjb)

    return u_vertical, pga_map_g, float(np.max(pga_map_g))
