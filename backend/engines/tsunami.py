from dataclasses import dataclass

import numpy as np


@dataclass(frozen=True)
class TsunamiConfig:
    """Parameters for a one-dimensional linear wave test in SI units."""

    gravity_m_s2: float = 9.81
    depth_m: float = 4000.0
    length_m: float = 800_000.0
    points: int = 801
    cfl: float = 0.4
    duration_s: float = 900.0
    center_m: float = 250_000.0
    width_m: float = 20_000.0
    amplitude_m: float = 1.0


def simulate(config: TsunamiConfig) -> dict:
    """Simulate a small-amplitude wave over constant water depth."""

    if config.points < 3:
        raise ValueError("points must be at least 3.")

    positive_values = (
        config.gravity_m_s2,
        config.depth_m,
        config.length_m,
        config.duration_s,
        config.width_m,
    )
    if not all(np.isfinite(value) and value > 0 for value in positive_values):
        raise ValueError("Physical scales must be finite and positive.")

    if not 0 < config.cfl <= 1:
        raise ValueError("For this scheme, CFL must be between 0 and 1.")

    if not 0 < config.center_m < config.length_m:
        raise ValueError("The source center must lie inside the domain.")

    x_m = np.linspace(0.0, config.length_m, config.points)
    dx_m = x_m[1] - x_m[0]
    wave_speed_m_s = np.sqrt(config.gravity_m_s2 * config.depth_m)

    # Adjust dt so that the simulation ends exactly at duration_s.
    maximum_dt_s = config.cfl * dx_m / wave_speed_m_s
    steps = int(np.ceil(config.duration_s / maximum_dt_s))
    dt_s = config.duration_s / steps

    eta_m = config.amplitude_m * np.exp(
        -((x_m - config.center_m) / config.width_m) ** 2
    )
    eta_m[0] = eta_m[-1] = 0.0

    # Velocity is stored at the interfaces between elevation points.
    velocity_m_s = np.zeros(config.points - 1)

    snapshot_steps = {
        0,
        steps // 3,
        2 * steps // 3,
        steps,
    }
    snapshots = {0.0: eta_m.copy()}

    for step in range(1, steps + 1):
        velocity_m_s -= (
            config.gravity_m_s2 * dt_s / dx_m
            * np.diff(eta_m)
        )

        eta_m[1:-1] -= (
            config.depth_m * dt_s / dx_m
            * np.diff(velocity_m_s)
        )

        # Fixed surface elevation at both boundaries.
        eta_m[0] = eta_m[-1] = 0.0

        if step in snapshot_steps:
            snapshots[step * dt_s] = eta_m.copy()

    return {
        "x_m": x_m,
        "snapshots": snapshots,
        "wave_speed_m_s": float(wave_speed_m_s),
        "dx_m": float(dx_m),
        "dt_s": float(dt_s),
        "cfl": float(wave_speed_m_s * dt_s / dx_m),
        "duration_s": config.duration_s,
    }