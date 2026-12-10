"""Depth-averaged shallow water solver on a staggered Cartesian Arakawa C-grid.

Eta is cell centred; u and v are on faces. A half-step backward velocity start
gives centred time integration for unforced linear waves. Closed wet/land faces
carry no flux (reflective coastline boundary). An optional sponge absorbs waves
near the domain perimeter.

Physics supported:
  - 2D Linear Shallow Water Equations (LSWE): wave propagation, shoaling (Green's law).
  - Evaluated Nonlinear Shallow Water mode with Manning bottom friction.
  - CFL-stability enforced dynamically (dt <= 0.68 / (c_max * hypot(1/dx, 1/dy))).
  - Rigorous volume / mass conservation on closed domains.
"""
import numpy as np

G = 9.81
RHO_WATER = 1025.0
MANNING_DEFAULT = 0.025  # s / m^(1/3)


def coast_depth(x, y, deep_depth):
    """Idealized shelf and coastline, NOT a real bathymetry dataset."""
    xx, yy = np.meshgrid(x, y)
    length = x[-1] - x[0]
    coast = length * (0.30 + 0.035 * np.sin(yy / length * 12.0))
    distance = coast - xx
    wet = distance > 0
    q = np.clip(distance / (0.52 * length), 0, 1)
    depth = np.where(wet, 80.0 + (deep_depth - 80.0) * q**1.35, 0)
    height = np.where(wet, -depth, 25 + 1800 * np.maximum(-distance / length, 0)**0.65)
    height += np.where(wet, 0, 250 * np.sin(yy / length * 20)**2 * np.clip(-distance / (length * 0.1), 0, 1))
    return depth, height


def integrate(x, y, depth, eta0, times, forcing=None, sponge=True, solver='linear', manning=MANNING_DEFAULT):
    """
    Integrates the 2D shallow water equations on a staggered C-grid.

    Parameters:
      x, y: 1D arrays of grid coordinates (metres).
      depth: 2D array of water column depth (metres, positive in water, 0 on land).
      eta0: 2D array of initial free surface elevation (metres).
      times: 1D array of output timestamps (seconds).
      forcing: optional callable forcing(t) returning (ax, ay) horizontal acceleration.
      sponge: bool, if True applies boundary damping to absorb edge reflections.
      solver: 'linear' (default, volume conserving) or 'nonlinear' (with variable total depth & friction).
      manning: Manning bottom roughness coefficient (default 0.025 s / m^(1/3)).
    """
    dx, dy = float(x[1] - x[0]), float(y[1] - y[0])
    ny, nx = depth.shape
    max_depth = float(depth.max())
    if max_depth <= 0:
        raise ValueError("Cannot integrate water solver on completely dry terrain (max depth <= 0).")

    c_max = float(np.sqrt(G * max_depth))
    wet_cells = depth > 0
    c_mean = float(np.sqrt(G * depth[wet_cells].mean())) if np.any(wet_cells) else 0.0

    # 2D CFL condition: dt <= 0.68 / (c_max * sqrt(dx^-2 + dy^-2))
    dt_limit = 0.68 / (c_max * np.sqrt(dx**-2 + dy**-2))
    interval = float(times[1] - times[0])
    nsub = max(1, int(np.ceil(interval / dt_limit)))
    dt = float(interval / nsub)
    cfl_2d = float(c_max * dt * np.sqrt(dx**-2 + dy**-2))

    hu = np.zeros((ny, nx + 1))
    hv = np.zeros((ny + 1, nx))
    hu[:, 1:-1] = np.where((depth[:, :-1] > 0) & (depth[:, 1:] > 0), (depth[:, :-1] + depth[:, 1:]) / 2.0, 0.0)
    hv[1:-1, :] = np.where((depth[:-1, :] > 0) & (depth[1:, :] > 0), (depth[:-1, :] + depth[1:, :]) / 2.0, 0.0)

    eta = np.array(eta0, dtype=float, copy=True)
    eta[depth <= 0] = 0.0
    u, v = np.zeros_like(hu), np.zeros_like(hv)

    # Initial half-step velocity start gives centred time integration for unforced waves
    u[:, 1:-1] = 0.5 * G * dt * np.diff(eta, axis=1) / dx
    v[1:-1, :] = 0.5 * G * dt * np.diff(eta, axis=0) / dy
    u[hu == 0] = 0.0
    v[hv == 0] = 0.0

    iy, ix = np.indices(depth.shape)
    edge = np.minimum.reduce([ix, nx - 1 - ix, iy, ny - 1 - iy])
    damping = np.exp(-dt * 0.018 * np.maximum(1 - edge / 8, 0)**2) if sponge else np.ones_like(depth)
    udamp, vdamp = np.ones_like(u), np.ones_like(v)
    udamp[:, 1:-1] = (damping[:, :-1] + damping[:, 1:]) / 2.0
    vdamp[1:-1, :] = (damping[:-1, :] + damping[1:, :]) / 2.0

    frames = [eta.copy()]
    max_velocity = 0.0
    step = 0
    vol_init = float(np.sum(eta) * dx * dy)

    is_nonlinear = (solver == 'nonlinear')

    for _ in times[1:]:
        for _ in range(nsub):
            if is_nonlinear:
                # Variable total water column h = max(depth + eta, 0.1)
                h_tot = np.maximum(depth + eta, 0.1)
                cur_hu = np.zeros_like(hu)
                cur_hv = np.zeros_like(hv)
                cur_hu[:, 1:-1] = np.where((depth[:, :-1] > 0) & (depth[:, 1:] > 0), (h_tot[:, :-1] + h_tot[:, 1:]) / 2.0, 0.0)
                cur_hv[1:-1, :] = np.where((depth[:-1, :] > 0) & (depth[1:, :] > 0), (h_tot[:-1, :] + h_tot[1:, :]) / 2.0, 0.0)

                # Pressure gradient
                u[:, 1:-1] -= G * dt / dx * np.diff(eta, axis=1)
                v[1:-1, :] -= G * dt / dy * np.diff(eta, axis=0)

                # Bottom friction (Manning's formulation)
                speed_u = np.abs(u[:, 1:-1])
                denom_u = np.maximum(cur_hu[:, 1:-1]**(4.0 / 3.0), 1.0)
                fric_u = 1.0 / (1.0 + dt * G * (manning**2) * speed_u / denom_u)
                u[:, 1:-1] *= fric_u

                speed_v = np.abs(v[1:-1, :])
                denom_v = np.maximum(cur_hv[1:-1, :]**(4.0 / 3.0), 1.0)
                fric_v = 1.0 / (1.0 + dt * G * (manning**2) * speed_v / denom_v)
                v[1:-1, :] *= fric_v

                u[cur_hu == 0] = 0.0
                v[cur_hv == 0] = 0.0
                u *= udamp
                v *= vdamp

                # Mass flux conservation
                eta -= dt * (np.diff(cur_hu * u, axis=1) / dx + np.diff(cur_hv * v, axis=0) / dy)
            else:
                # Standard linear shallow water equations
                u[:, 1:-1] -= G * dt / dx * np.diff(eta, axis=1)
                v[1:-1, :] -= G * dt / dy * np.diff(eta, axis=0)

                if forcing is not None:
                    # Explicit time-dependent wind/pressure acceleration at t_n
                    ax, ay = forcing(step * dt)
                    u[:, 1:-1] += dt * (ax[:, :-1] + ax[:, 1:]) / 2.0
                    v[1:-1, :] += dt * (ay[:-1, :] + ay[1:, :]) / 2.0

                u[hu == 0] = 0.0
                v[hv == 0] = 0.0
                u *= udamp
                v *= vdamp

                eta -= dt * (np.diff(hu * u, axis=1) / dx + np.diff(hv * v, axis=0) / dy)

            eta *= damping
            eta[depth == 0] = 0.0
            step += 1

        max_velocity = max(max_velocity, float(np.max(np.abs(u))), float(np.max(np.abs(v))))
        frames.append(eta.copy())

    arr = np.stack(frames)
    if not np.all(np.isfinite(arr)):
        raise ArithmeticError('The solver produced non-finite values.')

    vol_final = float(np.sum(arr[-1]) * dx * dy)

    diagnostics = {
        'dt_s': dt,
        'steps': step,
        'cfl_2d': cfl_2d,
        'wave_speed_max_m_s': round(c_max, 2),
        'wave_speed_max_km_h': round(c_max * 3.6, 2),
        'wave_speed_mean_m_s': round(c_mean, 2),
        'wave_speed_mean_km_h': round(c_mean * 3.6, 2),
        'max_water_velocity_m_s': max_velocity,
        'solver_type': 'nonlinear (with Manning friction)' if is_nonlinear else 'linear shallow-water (Arakawa C-grid)',
        'volume_initial_m3': vol_init,
        'volume_final_m3': vol_final,
        'volume_conserved': bool(abs(vol_final - vol_init) < 1e-6) if not sponge else None,
        'boundary_condition': 'Reflecting coastline at H=0; absorbing sponge at outer boundary',
        'coastal_inundation_note': 'Propagation model resolves open ocean to coastal shelf (H>=20m); does not compute overland inundation run-up.',
        'greens_law_relation': 'Wave amplitude scales as H^(-1/4) in shoaling water, conserving wave energy flux.',
    }
    return arr, diagnostics
