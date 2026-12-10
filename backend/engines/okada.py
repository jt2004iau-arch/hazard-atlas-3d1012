"""Okada (1985) analytical dislocation model for earthquake-generated seafloor deformation.

Computes the vertical surface displacement u_z(x, y) at the free surface (z=0)
caused by a finite rectangular fault in an elastic half-space (Poisson ratio nu = 0.25).
References:
  - Okada, Y. (1985). Surface deformation due to shear and tensile faults in a half-space.
    Bulletin of the Seismological Society of America, 75(4), 1135-1154.
  - Blaser et al. (2010). Scaling relations of earthquake source parameter estimates with
    special focus on subduction zones. BSSA, 100(6), 2914-2926.
  - Hanks, T. C., & Kanamori, H. (1979). A moment magnitude scale. JGR, 84(B5), 2348-2350.
"""
import numpy as np

SHEAR_MODULUS_MU = 3.0e10  # Crustal shear modulus (Pa, 30 GPa)


def seismic_fault_parameters(mw, strike_deg=None, dip_deg=None, rake_deg=None, depth_km=None):
    """
    Derives physical fault geometry and dislocation slip from moment magnitude Mw
    using empirical seismological scaling relations for subduction megathrust earthquakes
    (Blaser et al., 2010; Hanks & Kanamori, 1979).

    NOTE: Tsunami generation depends on fault rupture geometry (length, width, slip, dip, depth)
    and ocean bathymetry, NOT magnitude alone.
    """
    mw = float(mw)
    if not (5.0 <= mw <= 9.6):
        raise ValueError(f"Magnitude Mw={mw} outside valid range [5.0, 9.6].")

    # Scaling relations for subduction thrust faults (Blaser et al., 2010)
    # log10(L) = -2.37 + 0.57 * Mw  (L in km)
    # log10(W) = -1.86 + 0.46 * Mw  (W in km)
    length_km = 10.0 ** (-2.37 + 0.57 * mw)
    width_km = 10.0 ** (-1.86 + 0.46 * mw)

    # Seismic moment M0 in N*m (Hanks & Kanamori 1979)
    # Mw = 2/3 * log10(M0) - 6.07 => log10(M0) = 1.5 * Mw + 9.05 (adopted approximation)
    m0 = 10.0 ** (1.5 * mw + 9.05)

    # Average dislocation slip D = M0 / (mu * L * W)
    area_m2 = (length_km * 1000.0) * (width_km * 1000.0)
    slip_m = m0 / (SHEAR_MODULUS_MU * area_m2)

    # Realistic default subduction megathrust fault orientation
    default_strike = 340.0 if strike_deg is None else float(strike_deg)
    default_dip = 14.0 if dip_deg is None else float(dip_deg)
    default_rake = 90.0 if rake_deg is None else float(rake_deg)  # 90 deg = pure reverse/thrust fault
    default_depth = 15.0 if depth_km is None else float(depth_km)

    return {
        'mw': mw,
        'moment_m0_nm': float(m0),
        'length_km': round(float(length_km), 2),
        'width_km': round(float(width_km), 2),
        'slip_m': round(float(slip_m), 2),
        'focal_depth_km': round(float(default_depth), 2),
        'strike_deg': float(default_strike),
        'dip_deg': float(default_dip),
        'rake_deg': float(default_rake),
        'scaling_reference': 'Blaser et al. (2010) subduction megathrust scaling',
        'scientific_note': 'Actual tsunami height depends on slip, dip, focal depth, and bathymetry, never on Mw alone.',
    }


def okada_displacement(xx, yy, x0, y0, depth_m, length_m, width_m, strike_deg, dip_deg, rake_deg, slip_m):
    """
    Computes analytical vertical seafloor deformation dZ (metres) at z=0 using Okada (1985).

    Parameters:
      xx, yy: 2D NumPy coordinate grids in metres (East, North).
      x0, y0: Coordinates of the fault epicenter / surface projection in metres.
      depth_m: Depth to the lower edge of the fault (metres, > 0).
      length_m: Fault length along strike (metres).
      width_m: Fault width down dip (metres).
      strike_deg: Fault strike angle (degrees clockwise from North, 0 to 360).
      dip_deg: Fault dip angle (degrees from horizontal, 1 to 89).
      rake_deg: Slip direction angle (degrees, 90 = thrust/reverse, 0 = left-lateral, 180 = right-lateral, -90 = normal).
      slip_m: Dislocation slip magnitude (metres).
    """
    rad = np.pi / 180.0
    ang_l = float(dip_deg) * rad
    ang_r = float(rake_deg) * rad
    ang_t = float(strike_deg) * rad
    halfl = 0.5 * float(length_m)
    w = float(width_m)
    hh = float(max(depth_m, 100.0))

    ds = float(slip_m) * np.cos(ang_r)  # strike-slip component
    dd = float(slip_m) * np.sin(ang_r)  # dip-slip component
    sn = np.sin(ang_l)
    cs = np.cos(ang_l)

    # Shift fault coordinates so (x0, y0) corresponds to fault center
    del_x = 0.5 * w * cs * np.cos(ang_t)
    del_y = 0.5 * w * cs * np.sin(ang_t)

    dx = (xx - x0) - del_x
    dy = (yy - y0) + del_y

    # Rotate coordinates to along-strike (x1) and perpendicular (x2)
    x1 = dx * np.sin(ang_t) + dy * np.cos(ang_t)
    x2 = -(dx * np.cos(ang_t) - dy * np.sin(ang_t))
    p = x2 * cs + hh * sn

    def _strike_slip(y1, y2):
        d_bar = y2 * sn - (x2 * sn - hh * cs) * cs
        q = x2 * sn - hh * cs
        r = np.sqrt(y1**2 + y2**2 + q**2)
        denom = np.where(np.abs(r + y2) < 1e-10, 1e-10, r + y2)
        denom_d = np.where(np.abs(r + d_bar) < 1e-10, 1e-10, r + d_bar)
        a4 = 0.5 / cs * (np.log(np.maximum(denom_d, 1e-10)) - sn * np.log(np.maximum(denom, 1e-10)))
        f = -(d_bar * q / (r * denom) + q * sn / denom + a4 * sn) / (2.0 * np.pi)
        return np.nan_to_num(f)

    def _dip_slip(y1, y2):
        q = x2 * sn - hh * cs
        d_bar = y2 * sn - q * cs
        r = np.sqrt(y1**2 + y2**2 + q**2)
        xx_dist = np.sqrt(y1**2 + q**2)
        denom1 = np.where(np.abs(r + y1) < 1e-10, 1e-10, r + y1)
        denom2 = np.where(np.abs(y1 * (r + xx_dist) * cs) < 1e-10, 1e-10, y1 * (r + xx_dist) * cs)
        arg_atan = (y2 * (xx_dist + q * cs) + xx_dist * (r + xx_dist) * sn) / denom2
        a5 = (1.0 / cs) * np.arctan(arg_atan)
        denom_q = np.where(np.abs(q * r) < 1e-10, 1e-10, q * r)
        f = -(d_bar * q / (r * denom1) + sn * np.arctan(y1 * y2 / denom_q) - a5 * sn * cs) / (2.0 * np.pi)
        return np.nan_to_num(f)

    # 4-corner evaluation using Chinnery's notation
    f1 = _strike_slip(x1 + halfl, p)
    f2 = _strike_slip(x1 + halfl, p - w)
    f3 = _strike_slip(x1 - halfl, p)
    f4 = _strike_slip(x1 - halfl, p - w)

    g1 = _dip_slip(x1 + halfl, p)
    g2 = _dip_slip(x1 + halfl, p - w)
    g3 = _dip_slip(x1 - halfl, p)
    g4 = _dip_slip(x1 - halfl, p - w)

    us = (f1 - f2 - f3 + f4) * ds
    ud = (g1 - g2 - g3 + g4) * dd
    return us + ud
