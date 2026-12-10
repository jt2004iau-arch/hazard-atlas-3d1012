"""Run the local desktop web application: python main.py

Only NumPy is required. JavaScript and map assets are bundled locally.
The HTTP server binds to the loopback interface, not the public network.
"""
import argparse
from collections import OrderedDict
import csv
import gzip
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import io
import json
import os
from pathlib import Path
import threading
import time
from urllib.parse import urlsplit
import webbrowser
import zipfile

import numpy as np
from backend.simulation import DEFAULTS, CENTERS, VERSION, run, fingerprint
from backend.geography import CACHE as TERRAIN_CACHE, NoOceanError, NoLandError, GeographyError
from backend.catalog import all_events_summary, get_catalog_event, DATA_SOURCES
from backend.exporter import export_excel, export_csv, export_audio_sonification, export_pdf_report
from backend.weather import PRESET_CITIES, fetch_open_meteo_forecast, analyze_weather_hazard
from urllib.parse import parse_qs

ROOT = Path(__file__).resolve().parent
CACHE = OrderedDict()
LOCK = threading.Lock()


def calculate(payload):
    key = hashlib.sha256(fingerprint(payload).encode()).hexdigest()[:16]
    with LOCK:
        if key in CACHE:
            CACHE.move_to_end(key)
            return CACHE[key]
        start = time.perf_counter()
        result = run(payload)
        result['run_id'] = key
        result['compute_seconds'] = round(time.perf_counter() - start, 3)
        CACHE[key] = result
        while len(CACHE) > 16:
            CACHE.popitem(last=False)
        return result


def export_zip(result):
    """Export arrays and provenance for this exact run, without pickle."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        config = {k: result[k] for k in ('hazard', 'parameters', 'center')}
        z.writestr('scenario.json', json.dumps(config, indent=2))
        meta = {k: v for k, v in result.items() if k not in ('frames', 'grid', 'probes')}
        meta['grid'] = {k: v for k, v in result['grid'].items() if k not in ('height_m', 'depth_m','ocean_mask')}
        z.writestr('metadata.json', json.dumps(meta, indent=2, ensure_ascii=False, allow_nan=False))
        if 'provenance' in result:
            z.writestr('provenance.json', json.dumps(result['provenance'], indent=2, ensure_ascii=False))
            if result['provenance'].get('observational_stations'):
                obs = {
                    'matched_benchmark': result['provenance'].get('matched_benchmark'),
                    'observational_stations': result['provenance'].get('observational_stations', [])
                }
                z.writestr('observational_ground_truth.json', json.dumps(obs, indent=2, ensure_ascii=False))
        n = result['grid']['nx']
        arrays = {'time_s': result['time_s'], 'x_m': result['grid']['x_m'], 'y_m': result['grid']['y_m'], 'height_m': np.array(result['grid']['height_m']).reshape(n,n), 'depth_m': np.array(result['grid']['depth_m']).reshape(n,n), result['field']: np.array([f['values'] for f in result['frames']]).reshape(-1,n,n)}
        arrays.update(latitude_deg=result['grid']['latitude_deg'],longitude_deg=result['grid']['longitude_deg'],ocean_mask=np.array(result['grid']['ocean_mask'],dtype=bool).reshape(n,n))
        if result['hazard'] in ('cyclone', 'tornado'):
            for name in ('wind_u_m_s', 'wind_v_m_s', 'pressure_pa', 'updraft_m_s'):
                if name in result['frames'][0]:
                    arrays[name] = np.array([f[name] for f in result['frames']]).reshape(-1,n,n)
        if result['hazard'] == 'earthquake':
            if 'pga_g' in result['frames'][0]:
                arrays['pga_g'] = np.array([f['pga_g'] for f in result['frames']]).reshape(-1,n,n)
            if 'cumulative_pga_map' in result.get('diagnostics', {}):
                arrays['cumulative_pga_g'] = np.array(result['diagnostics']['cumulative_pga_map']).reshape(n,n)
        if result['hazard'] == 'dust':
            z.writestr('cloud_moments.json', json.dumps([f['moments'] for f in result['frames']], indent=2))
        if 'early_warning' in result:
            z.writestr('early_warning_alert.json', json.dumps(result['early_warning'], indent=2, ensure_ascii=False))
        if 'impact_forecast' in result:
            z.writestr('geographic_impact_reach.json', json.dumps(result['impact_forecast'], indent=2, ensure_ascii=False))
        buf = io.BytesIO()
        np.savez_compressed(buf, **arrays)
        z.writestr('results.npz', buf.getvalue())
        txt = io.StringIO(newline='')
        w = csv.writer(txt)
        w.writerow(['time_s'] + [p['name'] + ' [' + result['units'] + ']' for p in result['probes']])
        for k, t in enumerate(result['time_s']):
            w.writerow([t] + [p['series'][k] for p in result['probes']])
        z.writestr('stations.csv', '\ufeff' + txt.getvalue())
        readme_text = (
            f"Hazard Atlas 3D v{VERSION} Simulation Package\n"
            f"Hazard: {result['hazard']}\n"
            f"Scenario Type: {result.get('provenance', {}).get('scenario_type', 'Simulation')}\n"
            f"Observational Validation: {result.get('provenance', {}).get('observational_validation', False)}\n\n"
            "Authoritative Agency Datasets:\n"
            "- NOAA NCEI ETOPO 2022 Global Relief Model (DOI: 10.25921/fd10-1845)\n"
            "- USGS Earthquake Hazards Program ComCat API\n"
            "- Saudi Geological Survey (SGS) National Seismic Network (SNSN)\n"
            "- NOAA NCEI IBTrACS Tropical Cyclone Archive (DOI: 10.25921/82ty-9e16)\n"
            "- NASA GIBS / EOSDIS Blue Marble & MODIS Imagery\n"
            "- ECMWF Copernicus ERA5 Atmospheric Reanalysis (DOI: 10.24381/cds.adbb2d47)\n"
            "- Natural Earth 1:10m Physical Ocean Mask\n\n"
            "Files in this archive:\n"
            "- scenario.json: Runtime configuration parameters and coordinates.\n"
            "- metadata.json: Grid dimensions, spatial resolution, and execution diagnostics.\n"
            "- provenance.json: Authoritative dataset DOIs, model equations, and physical assumptions.\n"
            "- results.npz: Compressed NumPy 3D arrays [time, y, x] for all simulated fields.\n"
            "- stations.csv: Time-series histories for numerical observation probes.\n"
        )
        if result.get('provenance', {}).get('observational_stations'):
            readme_text += "- observational_ground_truth.json: Agency-verified station measurements and ground-truth values.\n"
        z.writestr('README.txt', readme_text)
    return out.getvalue()


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json'}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / 'frontend'), **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def send_bytes(self, body, content_type, status=200, filename=None):
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        if content_type.startswith('application/json') and 'gzip' in self.headers.get('Accept-Encoding', ''):
            body = gzip.compress(body, compresslevel=4)
            self.send_header('Content-Encoding', 'gzip')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        if filename:
            self.send_header('Content-Disposition', f'attachment; filename="{filename}"')
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def json(self, data, status=200):
        self.send_bytes(json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode(), 'application/json; charset=utf-8', status)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == '/api/health':
            return self.json({'status': 'ok', 'version': VERSION})
        if path == '/api/defaults':
            return self.json({'parameters': DEFAULTS, 'centers': CENTERS})
        if path == '/api/catalog':
            return self.json({'events': all_events_summary(), 'sources': DATA_SOURCES})
        if path.startswith('/api/catalog/'):
            ev_id = path.rsplit('/', 1)[-1]
            ev = get_catalog_event(ev_id)
            if ev is None:
                return self.json({'error': 'Event not found in catalog.'}, 404)
            return self.json(ev)
        if path == '/api/weather/cities':
            return self.json({'cities': PRESET_CITIES})
        if path == '/api/weather/forecast':
            qs = parse_qs(urlsplit(self.path).query)
            try:
                lat = float(qs.get('lat', ['24.7136'])[0])
                lon = float(qs.get('lon', ['46.6753'])[0])
            except (ValueError, TypeError):
                lat, lon = 24.7136, 46.6753
            raw_weather = fetch_open_meteo_forecast(lat, lon)
            analysis = analyze_weather_hazard(raw_weather, lat, lon)
            return self.json(analysis)
        if path.startswith('/api/imagery/'):
            filename = path.rsplit('/', 1)[-1]
            is_standard = len(filename) == 24 and filename.endswith('.jpg') and all(c in '0123456789abcdef' for c in filename[:20])
            is_satellite = len(filename) == 34 and filename.endswith('_satellite.jpg') and all(c in '0123456789abcdef' for c in filename[:20])
            if not (is_standard or is_satellite):
                return self.json({'error': 'Unknown imagery tile.'}, 404)
            image = TERRAIN_CACHE / filename
            if not image.exists():
                if is_satellite:
                    fallback = TERRAIN_CACHE / (filename[:20] + '.jpg')
                    if fallback.exists():
                        return self.send_bytes(fallback.read_bytes(), 'image/jpeg')
                return self.json({'error': 'Imagery not cached.'}, 404)
            return self.send_bytes(image.read_bytes(), 'image/jpeg')
        if path.startswith('/api/export/'):
            parts = [p for p in path.split('/') if p]
            fmt = 'excel'
            key = parts[-1]
            if len(parts) >= 4 and parts[2] in ('excel', 'xlsx', 'exl', 'csv', 'pdf', 'audio', 'mp3', 'wav'):
                fmt = parts[2]
                key = parts[3]
            elif len(parts) == 3:
                key = parts[2]
                fmt = 'excel'

            with LOCK:
                result = CACHE.get(key)
            if result is None:
                return self.json({'error': 'Run expired. Run the scenario again before exporting.'}, 404)

            hazard = result.get('hazard', 'simulation')
            if fmt in ('excel', 'xlsx', 'exl'):
                data = export_excel(result)
                return self.send_bytes(data, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename=f'hazard_atlas_{hazard}_{key}.xlsx')
            elif fmt == 'csv':
                data = export_csv(result)
                return self.send_bytes(data, 'text/csv; charset=utf-8', filename=f'hazard_atlas_{hazard}_{key}.csv')
            elif fmt in ('audio', 'mp3', 'wav'):
                data = export_audio_sonification(result)
                return self.send_bytes(data, 'audio/wav', filename=f'hazard_atlas_sonification_{hazard}_{key}.wav')
            elif fmt == 'pdf':
                data = export_pdf_report(result)
                ct = 'application/pdf' if data.startswith(b'%PDF') else 'text/html; charset=utf-8'
                ext = 'pdf' if data.startswith(b'%PDF') else 'html'
                return self.send_bytes(data, ct, filename=f'hazard_atlas_{hazard}_{key}.{ext}')
            else:
                data = export_excel(result)
                return self.send_bytes(data, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename=f'hazard_atlas_{hazard}_{key}.xlsx')
        if path.startswith('/api/'):
            return self.json({'error': 'Unknown endpoint.'}, 404)
        super().do_GET()

    def do_POST(self):
        if urlsplit(self.path).path != '/api/run':
            return self.json({'error': 'Unknown endpoint.'}, 404)
        origin = self.headers.get('Origin')
        is_cloud = bool(os.environ.get('PORT') or os.environ.get('RENDER'))
        if not is_cloud and origin:
            parsed_origin = urlsplit(origin)
            origin_netloc = parsed_origin.netloc.lower()
            origin_host = origin_netloc.split(':')[0]
            server_port = str(getattr(self.server, 'server_port', ''))
            allowed_hosts = {
                '127.0.0.1',
                'localhost',
                f'127.0.0.1:{server_port}',
                f'localhost:{server_port}',
            }
            host_header = self.headers.get('Host')
            if host_header:
                h = host_header.strip().lower()
                allowed_hosts.add(h)
                allowed_hosts.add(h.split(':')[0])
            fwd_host = self.headers.get('X-Forwarded-Host')
            if fwd_host:
                fh = fwd_host.strip().lower()
                allowed_hosts.add(fh)
                allowed_hosts.add(fh.split(':')[0])

            if origin_netloc not in allowed_hosts and origin_host not in allowed_hosts:
                return self.json({'error': 'Only same-origin requests are accepted.'}, 403)
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 16384:
                raise ValueError('Invalid request size.')
            payload = json.loads(self.rfile.read(length))
            result = calculate(payload)
            self.json(result)
        except NoOceanError as exc:
            self.json({'error':str(exc),'code':'no_ocean','region':exc.region},422)
        except NoLandError as exc:
            self.json({'error':str(exc),'code':'no_land','region':exc.region},422)
        except GeographyError as exc:
            self.json({'error':str(exc),'code':'geography_unavailable'},503)
        except (ValueError, TypeError, KeyError, ArithmeticError) as exc:
            self.json({'error': str(exc)}, 400)
        except Exception as exc:
            print(f'Simulation error: {exc}')
            self.json({'error': 'Simulation failed. Check the terminal for details.'}, 500)


def main():
    parser = argparse.ArgumentParser(description='Hazard Atlas 3D simulation lab')
    parser.add_argument('--host', type=str, default=None)
    parser.add_argument('--port', type=int, default=None)
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()

    port = int(os.environ.get('PORT', args.port or 8778))
    host = args.host or os.environ.get('HOST', '0.0.0.0' if os.environ.get('PORT') else '127.0.0.1')
    server = None
    for try_port in ([port] if args.port else [port, 8779, 8780]):
        try:
            server = ThreadingHTTPServer((host, try_port), Handler)
            port = try_port
            break
        except OSError:
            if args.port:
                print(f'Cannot open {host}:{port}')
                raise SystemExit(1)
            continue
    if server is None:
        print(f'Cannot open server on {host}')
        raise SystemExit(1)
    url = f'http://{("localhost" if host == "0.0.0.0" else host)}:{port}'
    print(f'\nHazard Atlas 3D v{VERSION}\nRunning at {url} (Bound to {host}:{port})\n')
    if not args.no_browser and not os.environ.get('PORT'):
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nStopped.')
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
