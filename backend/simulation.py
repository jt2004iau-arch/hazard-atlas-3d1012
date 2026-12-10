"""Validated input contract and reproducible simulation output."""
import json
import math
import numpy as np
from .engines.water import coast_depth, integrate
from .engines.okada import okada_displacement, seismic_fault_parameters
from .engines.dust import concentration, moments
from .engines.cyclone import vortex, acceleration
from .engines.tornado import tornado_vortex, ef_rating
from .engines.earthquake import seismic_wavefield, seismic_scaling_relations, ground_motion_prediction, mmi_scale
from .impact import evaluate_early_warning, compute_geographic_impact_reach
from .geography import region, NoOceanError, NoLandError
from .catalog import match_benchmark_by_location, get_catalog_event, DATA_SOURCES

VERSION = '1.6.8'
DEFAULTS = {
    'tsunami': {'amplitude_m': 2.5, 'duration_min': 120.0, 'grid_points': 81, 'mw': 8.5},
    'dust': {'wind_m_s': 12.0, 'direction_deg': 70.0, 'diffusivity_m2_s': 2000.0, 'mass_kg': 500000.0, 'removal_h': 0.12, 'duration_min': 360.0, 'grid_points': 81, 'particle_um': 10.0, 'roughness_m': 0.005},
    'cyclone': {'wind_m_s': 45.0, 'radius_km': 35.0, 'duration_min': 720.0, 'grid_points': 81},
    'tornado': {'wind_m_s': 65.0, 'core_radius_m': 250.0, 'forward_speed_m_s': 15.0, 'heading_deg': 45.0, 'duration_min': 15.0, 'grid_points': 81},
    'earthquake': {'mw': 6.5, 'focal_depth_km': 10.0, 'fault_strike_deg': 45.0, 'duration_min': 2.0, 'grid_points': 81},
}
LIMITS = {
    'amplitude_m': (0.1, 15.0), 'depth_m': (200, 5000), 'duration_min': (0.5, 180),
    'grid_points': (41, 121), 'wind_m_s': (0, 140), 'direction_deg': (0, 360),
    'diffusivity_m2_s': (0, 5000), 'mass_kg': (1000, 2000000),
    'removal_h': (0, 2), 'radius_km': (15, 70),
    'mw': (5.0, 9.6), 'focal_depth_km': (1.0, 100.0), 'strike_deg': (0.0, 360.0), 'fault_strike_deg': (0.0, 360.0),
    'dip_deg': (1.0, 89.0), 'rake_deg': (-180.0, 180.0), 'slip_m': (0.1, 50.0),
    'particle_um': (1.0, 100.0), 'roughness_m': (0.0001, 0.1),
    'core_radius_m': (50.0, 1500.0), 'forward_speed_m_s': (0.0, 45.0), 'heading_deg': (0.0, 360.0),
}
CENTERS = {'tsunami': (4.0, 94.0), 'dust': (24.71, 46.67), 'cyclone': (18.0, 61.0), 'tornado': (26.20, 44.00), 'earthquake': (25.04, 37.95)}


def validate(payload):
    if not isinstance(payload, dict):
        raise ValueError('Input must be a JSON object.')
    kind = payload.get('hazard', 'tsunami')
    if kind == 'sandstorm':
        kind = 'dust'
    if kind not in DEFAULTS:
        raise ValueError('Select tsunami, dust, cyclone, tornado or earthquake.')
    params = {k: (int(v) if k == 'grid_points' else float(v)) for k, v in DEFAULTS[kind].items()}
    custom = payload.get('parameters', {})
    if not isinstance(custom, dict):
        raise ValueError('parameters must be an object.')
    for key, value in custom.items():
        if key not in params:
            raise ValueError(f'Unknown parameter: {key}')
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
            raise ValueError(f'{key} must be a finite number.')
        lo, hi = LIMITS[key]
        if key == 'duration_min':
            lo, hi = {'earthquake': (0.5, 5), 'tsunami': (0.5, 360), 'dust': (0.5, 1440), 'cyclone': (0.5, 1440), 'tornado': (0.5, 60)}[kind]
        if not lo <= value <= hi:
            raise ValueError(f'{key} must be between {lo} and {hi}.')
        if key == 'grid_points':
            if int(value) != value or int(value) % 2 == 0:
                raise ValueError('grid_points must be an odd integer.')
            params[key] = int(value)
        else:
            params[key] = float(value)
    params['grid_points'] = int(params['grid_points'])
    center = payload.get('center', dict(zip(['lat', 'lon'], CENTERS[kind])))
    if not isinstance(center, dict):
        raise ValueError('center must contain lat and lon.')
    for key, bound in [('lat', 65), ('lon', 180)]:
        val = center.get(key)
        if isinstance(val, bool) or not isinstance(val, (float, int)) or not math.isfinite(val) or abs(val) > bound:
            raise ValueError(f'center {key} must be within +/-{bound} degrees.')
    return kind, params, {'lat': float(center['lat']), 'lon': float(center['lon'])}


def pack(a, digits=5):
    return np.round(a, digits).ravel().tolist()


def run(payload):
    kind, p, center = validate(payload)
    n = p['grid_points']
    length = 160000.0 if kind == 'earthquake' else (240000.0 if kind == 'dust' else (120000.0 if kind == 'tornado' else 400000.0))
    if kind == 'tsunami':
        fault_extent = seismic_fault_parameters(p['mw'])
        length = max(length, 2000.0 * fault_extent['length_km'], 2 * math.sqrt(9.81 * 5000) * p['duration_min'] * 60)
    elif kind == 'dust':
        length = max(length, 2 * (50000 + p['wind_m_s'] * p['duration_min'] * 60))
    elif kind == 'tornado':
        length = max(12 * p['core_radius_m'], p['forward_speed_m_s'] * p['duration_min'] * 60 + 8 * p['core_radius_m'])
    x = np.linspace(-length/2, length/2, n)
    y = x.copy()
    xx, yy = np.meshgrid(x, y)
    grid = region(center, n, length)
    height = np.array(grid['height_m']).reshape(n, n)
    depth = np.array(grid['depth_m']).reshape(n, n)
    if kind in ('earthquake', 'tornado') and np.count_nonzero(height > 0) < 9:
        raise NoLandError(grid)
    if kind not in ('dust', 'tornado', 'earthquake') and np.count_nonzero(depth) < 9:
        raise NoOceanError(grid)
    times = np.linspace(0, p['duration_min'] * 60, 61)
    frames = []
    diagnostics = {}
    custom_params = payload.get('parameters', {})
    solver = payload.get('solver', 'linear')

    if kind == 'dust':
        values = []
        particle_um = p.get('particle_um', 10.0)
        roughness_m = p.get('roughness_m', 0.005)
        for t in times:
            m = moments(
                float(t), p['wind_m_s'], p['direction_deg'], p['diffusivity_m2_s'], p['removal_h'], p['mass_kg'],
                particle_diameter_um=particle_um, z0=roughness_m, settling=True, dry_deposition=True
            )
            field = concentration(xx, yy, 0.0, m) * 1e9
            frames.append({'values': pack(field, 4), 'moments': m})
            values.append(field)
        data = np.stack(values)
        units, field_name = 'µg/m³', 'ground_dust_concentration_ug_m3'
        model = '3D advection–diffusion–settling dust plume'
        assumptions = [
            'Uniform boundary layer wind and anisotropic turbulent diffusion (Kh horizontal, Kz = 0.02 Kh vertical).',
            'Analytical terrain-following vertical coordinate: z_AGL is height above local measured NOAA DEM terrain.',
            'Stokes gravitational settling velocity vs for mineral dust particles (rho = 2650 kg/m^3).',
            'Dry deposition resistance model (aerodynamic ra and quasi-laminar rb surface resistances).',
            'Image source ground reflection enforces zero normal turbulent flux at ground level (dC/dz = 0 at z_AGL = 0).',
            'Real terrain is draped beneath the calculated density field; mountain flow deflection is not dynamically resolved.'
        ]
        m_final = frames[-1]['moments']
        diagnostics = {
            'method': 'Exact Gaussian image-source solution with Stokes settling and dry deposition',
            'mass_initial_kg': p['mass_kg'],
            'mass_final_kg': m_final['mass_kg'],
            'settling_velocity_m_s': m_final['settling_velocity_m_s'],
            'dry_deposition_velocity_m_s': m_final['dry_deposition_velocity_m_s'],
            'friction_velocity_m_s': m_final['friction_velocity_m_s'],
            'saltation_active': m_final['saltation_active'],
            'particle_diameter_um': m_final['particle_diameter_um'],
            'aerodynamic_roughness_m': m_final['aerodynamic_roughness_m'],
            'vertical_diffusivity_m2_s': p['diffusivity_m2_s'] * 0.02,
            'coordinate_system': 'Terrain-following height above ground level (z_AGL >= 0)',
            'domain_of_validity': 'Valid for neutral/slightly convective PBL over regional topography with synoptic wind.'
        }
    elif kind == 'tornado':
        values = []
        rating, desc = ef_rating(p['wind_m_s'])
        swath = np.zeros((n, n), dtype=np.float32)
        v_max = p['wind_m_s']
        rc = p['core_radius_m']
        spd = p['forward_speed_m_s']
        hdg = p['heading_deg']
        total_sec = float(times[-1])

        for t in times:
            u, v, speed, press, updraft, cx, cy = tornado_vortex(
                xx, yy, float(t), total_sec, v_max, rc, spd, hdg, length
            )
            swath = np.maximum(swath, speed)
            frames.append({
                'values': pack(speed, 2),
                'pressure_pa': pack(press, 1),
                'wind_u_m_s': pack(u, 2),
                'wind_v_m_s': pack(v, 2),
                'updraft_m_s': pack(updraft, 2),
                'center_x_m': cx,
                'center_y_m': cy
            })
            values.append(speed)

        data = np.stack(values)
        units, field_name = 'm/s', 'ground_wind_speed_m_s'
        model = f'Gaussian-modulated parametric vortex ({rating})'
        delta_p_core = round(float(0.5 * 1.20 * (v_max**2) * math.e / 100.0), 1)
        assumptions = [
            'Gaussian-modulated vortex profile with smooth cyclostrophic pressure deficit.',
            'Linear translational track across regional DEM terrain with heading-dependent ground velocity asymmetry.',
            'Vertical updraft velocity parameterized from tangential shear and core convergence.',
            'Wind-speed comparison with EF thresholds; not an observed damage rating.',
            'Real elevation DEM is used as the base surface for 3D track and debris cloud visualization.'
        ]
        diagnostics = {
            'ef_rating': rating,
            'ef_description': desc,
            'peak_wind_speed_m_s': v_max,
            'peak_wind_speed_km_h': round(v_max * 3.6, 1),
            'core_radius_m': rc,
            'translational_speed_m_s': spd,
            'translational_speed_km_h': round(spd * 3.6, 1),
            'heading_deg': hdg,
            'central_pressure_deficit_hpa': delta_p_core,
            'minimum_central_pressure_hpa': round(1013.25 - delta_p_core, 1),
            'max_updraft_m_s': round(0.65 * v_max * math.exp(-0.5), 1),
            'core_resolution_warning': bool(length / (n - 1) > rc),
            'damage_swath_width_m': None if spd == 0 else round(float(np.sum(swath >= 29.0) * (length / (n - 1))**2 / max(spd * p['duration_min'] * 60.0, 1.0)), 1),
            'threshold_swath_area_km2': float(np.sum(swath >= 29.0) * (length / (n - 1))**2 / 1e6),
            'cumulative_swath': pack(swath, 2),
            'tornado': {
                'rating': rating,
                'rating_label': desc,
                'peak_wind_m_s': v_max,
                'peak_wind_km_h': round(v_max * 3.6, 1),
                'core_radius_m': rc,
                'translation_speed_m_s': spd,
                'cyclostrophic_pressure_deficit_hpa': delta_p_core,
                'max_updraft_m_s': round(0.65 * v_max * math.exp(-0.5), 1),
                'track_length_km': round(spd * p['duration_min'] * 60.0 / 1000.0, 1)
            }
        }
    elif kind == 'earthquake':
        values = []
        mw = p['mw']
        depth_km = p['focal_depth_km']
        strike = p.get('fault_strike_deg', 45.0)
        scaling = seismic_scaling_relations(mw)
        cum_pga = np.zeros((n, n), dtype=np.float32)

        for t in times:
            u_vert, pga_frame, max_pga = seismic_wavefield(
                xx, yy, float(t), mw, depth_km, strike,
                rupture_vel_m_s=2800.0, domain_length_m=length
            )
            cum_pga = np.maximum(cum_pga, pga_frame)
            frames.append({
                'values': pack(u_vert, 4),
                'pga_g': pack(pga_frame, 4),
                'time_s': float(t)
            })
            values.append(u_vert)

        data = np.stack(values)
        units, field_name = 'm', 'surface_seismic_displacement_m'
        peak_pga_g = float(np.max(cum_pga))
        mmi_rating, mmi_text = "N/A", "Not evaluated"

        model = f'Kinematic Ricker-pulse ground motion (Mw {mw:.1f})'
        assumptions = [
            'Kinematic Rayleigh Ricker pulse; P and S arrival times are diagnostic only.',
            'Quadrantal radiation pattern representing strike-slip shear faulting with azimuthal focal lobes.',
            'Geometrical spreading (1/sqrt(r)) and anelastic Q-attenuation (Q=200) across continental lithosphere.',
            'PGA: BSSA14 median, strike-slip, reference rock Vs30=760 m/s; approximate vertical fault line projection; shallow active crust only.',
            'Coseismic fault rupture dimensions scaled using Wells & Coppersmith (1994) empirical relations.',
            'PGA is a scenario estimate; official MMI is not evaluated.'
        ]
        diagnostics = {
            'mw': mw,
            'focal_depth_km': depth_km,
            'fault_strike_deg': strike,
            'peak_pga_g': round(peak_pga_g, 4),
            'gmpe_applicability_warning': bool(mw > 7.9 or depth_km > 30),
            'mmi_rating': mmi_rating,
            'mmi_description': mmi_text,
            'seismic_moment_nm': scaling['seismic_moment_nm'],
            'radiated_energy_joules': scaling['radiated_energy_joules'],
            'rupture_length_km': scaling['rupture_length_km'],
            'rupture_width_km': scaling['rupture_width_km'],
            'average_slip_m': scaling['average_slip_m'],
            'rupture_duration_s': scaling['rupture_duration_s'],
            'crustal_p_velocity_km_s': 6.0,
            'crustal_s_velocity_km_s': 3.5,
            'rayleigh_velocity_km_s': 3.15,
            'cumulative_pga_map': pack(cum_pga, 4),
            'earthquake': {
                'mw': mw,
                'focal_depth_km': depth_km,
                'strike_deg': strike,
                'peak_pga_g': round(peak_pga_g, 4),
                'mmi_rating': mmi_rating,
                'mmi_label': mmi_text,
                'rupture_length_km': scaling['rupture_length_km'],
                'rupture_width_km': scaling['rupture_width_km'],
                'average_slip_m': scaling['average_slip_m'],
                'energy_joules': scaling['radiated_energy_joules']
            }
        }
    else:
        eta0 = np.zeros((n, n))
        forcing = None
        source_meta = {}

        if kind == 'tsunami':
            # Identify resolved ocean trench cell (depth >= 100 m) near domain centre
            candidates = np.where(depth >= 100)
            if len(candidates[0]) == 0:
                candidates = np.where(depth > 0)
            q = np.argmin(xx[candidates]**2 + yy[candidates]**2)
            sj, si = int(candidates[0][q]), int(candidates[1][q])
            source_x, source_y = float(x[si]), float(y[sj])

            # Determine whether Okada (1985) dislocation or prescribed Gaussian is requested
            src_type = payload.get('source_type')
            if src_type is None:
                # If amplitude_m was explicitly provided and mw was not, keep Gaussian for backward compatibility
                if 'amplitude_m' in custom_params and 'mw' not in custom_params:
                    src_type = 'gaussian'
                else:
                    src_type = 'okada'

            if src_type == 'okada':
                # Orient strike along regional subduction trench if not explicitly provided:
                # Japan Tohoku trench strike ~ 193 deg; Sunda Sumatra trench strike ~ 330 deg
                default_strike = 193.0 if (center['lat'] > 30 and center['lon'] > 130) else 330.0
                mw = p.get('mw', 8.5)
                fault = seismic_fault_parameters(
                    mw=mw,
                    strike_deg=default_strike,
                    dip_deg=14.0,
                    rake_deg=90.0,
                    depth_km=18.0
                )
                eta0 = okada_displacement(
                    xx, yy, source_x, source_y,
                    depth_m=(fault['focal_depth_km'] + fault['width_km'] * math.sin(math.radians(fault['dip_deg']))) * 1000.0,
                    length_m=fault['length_km'] * 1000.0,
                    width_m=fault['width_km'] * 1000.0,
                    strike_deg=fault['strike_deg'],
                    dip_deg=fault['dip_deg'],
                    rake_deg=fault['rake_deg'],
                    slip_m=fault['slip_m']
                )
                source_meta = {
                    'type': 'Okada (1985) elastic half-space dislocation model',
                    'mw': fault['mw'],
                    'slip_m': fault['slip_m'],
                    'length_km': fault['length_km'],
                    'width_km': fault['width_km'],
                    'focal_depth_km': fault['focal_depth_km'],
                    'depth_reference': 'upper fault edge',
                    'domain_truncation_warning': fault['length_km'] * 1000 > length,
                    'strike_deg': fault['strike_deg'],
                    'dip_deg': fault['dip_deg'],
                    'rake_deg': fault['rake_deg'],
                    'uplift_peak_m': round(float(np.max(eta0)), 2),
                    'subsidence_trough_m': round(float(np.min(eta0)), 2),
                    'scaling_law': fault['scaling_reference'],
                    'scientific_principle': 'Tsunami generation depends on fault rupture geometry and seafloor bathymetry, NOT magnitude alone.'
                }
            else:
                eta0 = p['amplitude_m'] * np.exp(-0.5 * (((xx - source_x) / 18000.0)**2 + ((yy - source_y) / 38000.0)**2))
                source_meta = {
                    'type': 'prescribed Gaussian displacement, not an earthquake dislocation',
                    'prescribed_amplitude_m': p['amplitude_m']
                }

            eta0[depth == 0] = 0.0
        else:
            rotation = 1 if center['lat'] >= 0 else -1
            forcing = lambda t: acceleration(xx, yy, depth, t, times[-1], p['wind_m_s'], p['radius_km'] * 1000, rotation, center['lat'])

        data, diagnostics = integrate(x, y, depth, eta0, times, forcing=forcing, solver=solver)

        if kind == 'tsunami':
            diagnostics['source'] = {
                'x_m': source_x, 'y_m': source_y,
                'lat': grid['latitude_deg'][sj], 'lon': grid['longitude_deg'][si],
                **source_meta
            }
        elif kind == 'cyclone':
            delta_p_hpa = round(float((1.15 * np.e * (p['wind_m_s']**2) / 1.35) / 100.0), 1) if p['wind_m_s'] > 0 else 0.0
            p_central_hpa = round(1013.25 - delta_p_hpa, 1)
            diagnostics['meteorology'] = {
                'vortex_model': 'Holland (1980) gradient-wind balance with Coriolis acceleration',
                'vmax_m_s': p['wind_m_s'],
                'radius_max_wind_km': p['radius_km'],
                'central_pressure_deficit_hpa': delta_p_hpa,
                'minimum_central_pressure_hpa': p_central_hpa,
                'coriolis_parameter_f_s': round(float(2 * 7.2921e-5 * np.sin(np.deg2rad(center['lat']))), 7),
                'inverted_barometer_setup_cm': round(delta_p_hpa * 100.0 / (1025.0 * 9.81) * 100.0, 1),
                'ocean_drag_model': 'Wu (1982) with Powell et al. (2003) high-wind saturation cap at 0.0025',
                'translational_track_speed_km_h': round(float(np.hypot(140000, 85000) / times[-1] * 3.6), 1),
                'storm_category': 'Category 5' if p['wind_m_s'] >= 70 else ('Category 4' if p['wind_m_s'] >= 58 else ('Category 3' if p['wind_m_s'] >= 50 else ('Category 2' if p['wind_m_s'] >= 43 else ('Category 1' if p['wind_m_s'] >= 33 else 'Tropical Storm / Depression'))))
            }

        for k, t in enumerate(times):
            frame = {'values': pack(data[k])}
            if kind == 'cyclone':
                u, v, pressure, cx, cy = vortex(xx, yy, float(t), times[-1], p['wind_m_s'], p['radius_km'] * 1000, rotation, center['lat'])
                frame.update({'wind_u_m_s': pack(u, 3), 'wind_v_m_s': pack(v, 3), 'pressure_pa': pack(pressure, 1), 'center_x_m': cx, 'center_y_m': cy})
            frames.append(frame)

        units, field_name = 'm', 'eta_m'
        if kind == 'tsunami':
            model = '2D linear shallow-water (Okada 1985 dislocation)' if source_meta.get('type', '').startswith('Okada') else '2D linear shallow-water solver'
            assumptions = [
                'Bathymetry sampled from NOAA ETOPO 2022; ocean mask from Natural Earth and negative elevation.',
                'Depth-averaged shallow-water flow, fixed shoreline, no overland inundation run-up; minimum solver depth 20 m.',
                'Reflecting coastline; an outer sponge layer reduces boundary reflections.',
                'Earthquake rupture modeled via Okada (1985) elastic dislocation with dipolar uplift and subsidence.' if source_meta.get('type', '').startswith('Okada') else 'Prescribed Gaussian displacement, not an earthquake source inversion.',
                'Wave propagation velocity c = sqrt(g*H); coastal wave amplification follows Green\'s law A ~ H^(-1/4).'
            ]
        else:
            model = 'Holland (1980) gradient-wind vortex + forced 2D shallow water'
            assumptions = [
                'Bathymetry sampled from NOAA ETOPO 2022; ocean mask from Natural Earth and negative elevation.',
                'Atmospheric forcing: Holland (1980) gradient balance with Coriolis acceleration and dynamic surface drag.',
                'Wind stress and inverted barometer atmospheric pressure gradient force the 2D shallow water solver.',
                '10-minute linear forcing ramp prevents unphysical shock-wave oscillations.',
                'Prescribed straight storm track across the basin; translational speed is included in diagnostics.',
                'Fixed shoreline reflective boundary; overland storm surge inundation runup is not computed.',
                '3D cloud spiral in the renderer is a visual wind-field illustration, not calculated cloud microphysics.'
            ]

    # Check for historical benchmark match or explicit request
    explicit_benchmark = payload.get('benchmark_event')
    validate_obs = bool(payload.get('validate_observations') or explicit_benchmark)
    matched = None
    if explicit_benchmark:
        matched = get_catalog_event(explicit_benchmark)
    if not matched:
        matched = match_benchmark_by_location(kind, center['lat'], center['lon'])

    # Adaptive naming for observation probes based on matched historical benchmark
    if matched and (validate_obs or explicit_benchmark):
        if matched['id'] == 'tohoku_2011':
            probe_names = ['Japan Trench (Rupture Axis)', 'DART 21418 Corridor (Deep Ocean)', 'Nearshore Shelf Margin']
        elif matched['id'] == 'sumatra_2004':
            probe_names = ['Sunda Trench (Rupture Axis)', 'Deep Indian Ocean Basin', 'Sumatra Shelf Margin']
        elif matched['id'] == 'riyadh_dust_2018':
            probe_names = ['Upwind Advection Corridor', 'King Khalid Airport (OERK Corridor)', 'Downwind Dispersion Margin']
        elif matched['id'] == 'cyclone_gonu_2007':
            probe_names = ['Outer Gale Radius', 'Core Eyewall Track', 'Gulf of Oman Coastal Margin']
        elif matched['id'] == 'al_ays_earthquake_2009':
            probe_names = ['Epicentral Rupture Zone (Harrat Lunayyir)', 'Al-Ays Strong Motion Station (SGS)', 'Yanbu Al-Nakhal Regional Station']
        else:
            probe_names = ['Station A', 'Station B', 'Station C']
    else:
        probe_names = ['Station A', 'Station B', 'Station C']

    probes = [
        {'name': probe_names[0], 'x_m': -30000.0, 'y_m': 0.0},
        {'name': probe_names[1], 'x_m': 45000.0, 'y_m': 0.0},
        {'name': probe_names[2], 'x_m': 105000.0 if kind not in ('dust', 'tornado', 'earthquake') else 45000.0, 'y_m': 20000.0}
    ]
    for pr in probes:
        i = int(np.argmin(abs(x - pr['x_m'])))
        j = int(np.argmin(abs(y - pr['y_m'])))
        if kind not in ('dust', 'tornado', 'earthquake') and depth[j, i] <= 0:
            wet_j, wet_i = np.where(depth > 0)
            nearest = np.argmin((x[wet_i] - pr['x_m'])**2 + (y[wet_j] - pr['y_m'])**2)
            j, i = int(wet_j[nearest]), int(wet_i[nearest])
        elif kind in ('dust', 'tornado', 'earthquake') and height[j, i] <= 0 and np.any(height > 0):
            dry_j, dry_i = np.where(height > 0)
            nearest = np.argmin((x[dry_i] - pr['x_m'])**2 + (y[dry_j] - pr['y_m'])**2)
            j, i = int(dry_j[nearest]), int(dry_i[nearest])
        pr.update({'i': i, 'j': j, 'x_m': float(x[i]), 'y_m': float(y[j]), 'lat': grid['latitude_deg'][j], 'lon': grid['longitude_deg'][i], 'series': [f['values'][j*n+i] for f in frames]})

    if matched:
        diagnostics['historical_benchmark'] = {
            'event_id': matched['id'],
            'name': matched['name'],
            'agency_event_id': matched['agency_event_id'],
            'date_utc': matched['date_utc'],
            'doi_citation': matched['doi_citation'],
            'scientific_summary': matched['scientific_summary']
        }

    sources_summary = [
        f"{v['agency']} — {v['name']} (DOI: {v.get('doi', 'N/A')})"
        for v in DATA_SOURCES.values()
    ]

    provenance_data = {
        'scenario_type': 'historical benchmark context (not validated)' if (matched and validate_obs) else 'scientific geophysical simulation over measured terrain',
        'observational_validation': False,
        'benchmark_comparison_requested': bool(matched and validate_obs),
        'assumptions': assumptions,
        'geographic_note': 'Coordinates, ETOPO terrain, imagery and ocean mask share the same geographic bounds. Actual terrain does not make the idealized hazard forcing a historical forecast.',
        'data_sources': sources_summary,
        'authoritative_agencies': DATA_SOURCES
    }
    if matched:
        provenance_data['matched_benchmark'] = {
            'id': matched['id'],
            'name': matched['name'],
            'agency_event_id': matched['agency_event_id'],
            'date_utc': matched['date_utc'],
            'doi_citation': matched['doi_citation']
        }
        provenance_data['observational_stations'] = matched['observational_stations']

    summary_data = {'min': float(data.min()), 'max': float(data.max()), 'peak_abs': float(np.abs(data).max()), 'grid_spacing_m': float(x[1]-x[0]), 'frames': len(times)}
    early_warning = evaluate_early_warning(kind, summary_data, p, diagnostics)
    impact_forecast = compute_geographic_impact_reach(kind, center, p, summary_data, grid, diagnostics)

    return {
        'schema_version': '1.4', 'model_version': VERSION, 'hazard': kind, 'parameters': p, 'center': center,
        'grid': grid,
        'time_s': times.tolist(), 'field': field_name, 'units': units, 'frames': frames, 'probes': probes,
        'summary': summary_data,
        'model': model, 'diagnostics': diagnostics,
        'early_warning': early_warning,
        'impact_forecast': impact_forecast,
        'provenance': provenance_data,
    }


def fingerprint(payload):
    kind, params, center = validate(payload)
    return json.dumps({'version': VERSION, 'hazard': kind, 'parameters': params, 'center': center, 'source_type': payload.get('source_type'), 'solver': payload.get('solver', 'linear'), 'benchmark_event': payload.get('benchmark_event'), 'validate_observations': bool(payload.get('validate_observations')), 'explicit_amplitude_only': 'amplitude_m' in payload.get('parameters', {}) and 'mw' not in payload.get('parameters', {})}, sort_keys=True)
