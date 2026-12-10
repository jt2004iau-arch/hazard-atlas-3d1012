"""Georeferenced terrain: NOAA ETOPO 2022 + Natural Earth ocean mask.

NOAA heights are metres relative to EGM2008; horizontal coordinates are
latitude/longitude. A local equirectangular approximation maps metres to
these same coordinates for physics, imagery, probes and globe placement.
Missing data raises an explicit error. Synthetic terrain is never substituted.
"""
from datetime import datetime, timezone
from functools import lru_cache
import gzip
import hashlib
import json
import math
from pathlib import Path
import threading
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'data' / 'terrain'
DEGREE_M = math.pi * 6371008.8 / 180
ETOPO = 'https://oceanwatch.pifsc.noaa.gov/erddap/griddap/ETOPO_2022_v1_30s'
GIBS = 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi'
LOCK = threading.Lock()

# WGS84 Ellipsoid (EPSG:4326) parameters
WGS84_A = 6378137.0                # semi-major axis (metres)
WGS84_F = 1.0 / 298.257223563        # flattening
WGS84_B = WGS84_A * (1.0 - WGS84_F) # semi-minor axis (~6356752.314245 m)
WGS84_E2 = WGS84_F * (2.0 - WGS84_F)# first eccentricity squared (~0.00669437999014)


def wgs84_radii(lat_deg):
    """Return meridional radius M and parallel radius Rp on WGS84 at given latitude."""
    phi = math.radians(lat_deg)
    sin_phi = math.sin(phi)
    denom = math.sqrt(1.0 - WGS84_E2 * sin_phi * sin_phi)
    M = WGS84_A * (1.0 - WGS84_E2) / (denom * denom * denom)
    Rp = (WGS84_A / denom) * math.cos(phi)
    return M, Rp


def meters_from_coordinates(center, lat, lon):
    """Inverse transformation: latitude/longitude to local Cartesian metres (x: East, y: North)."""
    y = (np.asarray(lat) - center['lat']) * DEGREE_M
    x = (np.asarray(lon) - center['lon']) * (DEGREE_M * np.cos(np.deg2rad(center['lat'])))
    return x, y


class GeographyError(ValueError):
    pass


class NoOceanError(ValueError):
    def __init__(self, region):
        super().__init__('This region contains no resolved ocean cells. Real land terrain is shown; the ocean model was not run. Choose a coastal/ocean location, or switch to Dust storm, Tornado or Earthquake.')
        self.region = region


class NoLandError(ValueError):
    def __init__(self, region):
        super().__init__('This region contains mostly ocean cells. Real bathymetry is shown; continental land hazards (Earthquake and Tornado) require land terrain. Choose an inland location (e.g. Al-Ays or Qassim) or switch to Tsunami or Cyclone.')
        self.region = region


def coordinates(center, x, y):
    lat = center['lat'] + np.asarray(y) / DEGREE_M
    lon = center['lon'] + np.asarray(x) / (DEGREE_M * np.cos(np.deg2rad(center['lat'])))
    return lat, lon  # longitude remains unwrapped for interpolation


def read_url(url, limit=25000000):
    req = Request(url, headers={'User-Agent':'HazardAtlas/1.1 educational geography client', 'Accept-Encoding':'gzip'})
    with urlopen(req, timeout=25) as response:
        data = response.read(limit+1)
        if len(data)>limit: raise GeographyError('Geographic response exceeded the allowed size.')
        if response.headers.get('Content-Encoding') == 'gzip': data=gzip.decompress(data)
    return data


def tile_bounds(lat, lon):
    # A whole-degree buffer permits reuse when nearby locations are selected.
    return [math.floor(float(lon.min())-.025), math.floor(float(lat.min())-.025),
            math.ceil(float(lon.max())+.025), math.ceil(float(lat.max())+.025)]


def tile_id(bounds):
    return hashlib.sha256(json.dumps(bounds).encode()).hexdigest()[:20]


def download_dem(bounds):
    west,south,east,north=bounds
    # ERDDAP uses 0..360. Split around its seam, retaining unwrapped longitudes.
    pieces=[]
    start=west
    while start < east:
        band=math.floor(start/360)
        end=min(east,(band+1)*360)
        lo=max(.004167,start-band*360)
        hi=min(359.995833,end-band*360)
        query=f'z[({south}):2:({north})][({lo}):2:({hi})]'
        url=ETOPO+'.json?'+quote(query,safe='():,')
        raw=json.loads(read_url(url))['table']
        rows=np.asarray(raw['rows'],dtype=float)
        lat=np.unique(rows[:,0]);lon=np.unique(rows[:,1])+band*360
        z=rows[:,2].reshape(len(lat),len(lon))
        if not np.all(np.isfinite(z)) or z.min()<=-90000:
            raise GeographyError('NOAA returned missing elevation cells; this region cannot be simulated.')
        pieces.append((lat,lon,z,url))
        start=end
    latitude=pieces[0][0]
    longitude=np.concatenate([p[1] for p in pieces])
    elevation=np.concatenate([p[2] for p in pieces],axis=1)
    return latitude,longitude,elevation,[p[3] for p in pieces]


def image_request(bounds):
    # WMS 1.1.1 uses west,south,east,north for EPSG:4326.
    return GIBS+'?'+urlencode({'SERVICE':'WMS','VERSION':'1.1.1','REQUEST':'GetMap',
        'LAYERS':'BlueMarble_ShadedRelief_Bathymetry','SRS':'EPSG:4326',
        'BBOX':','.join(map(str,bounds)),'WIDTH':1200,'HEIGHT':1200,'FORMAT':'image/jpeg','STYLES':''})


def satellite_image_request(bounds):
    """High-resolution true-color satellite imagery request (sub-meter Google Maps / Esri World Imagery level)."""
    w, s, e, n = bounds
    return f'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox={w},{s},{e},{n}&bboxSR=4326&imageSR=4326&size=1200,1200&format=jpg&f=image'


def ensure_tile(bounds):
    CACHE.mkdir(parents=True,exist_ok=True)
    key=tile_id(bounds);npz=CACHE/(key+'.npz');meta_path=CACHE/(key+'.json')
    with LOCK:
        if npz.exists() and meta_path.exists():
            return key,json.loads(meta_path.read_text(encoding='utf-8'))
        for cached_meta in sorted(CACHE.glob('*.json')):
            saved=json.loads(cached_meta.read_text(encoding='utf-8'))
            w,s,e,n=saved['bounds'];bw,bs,be,bn=bounds
            if w<=bw and s<=bs and e>=be and n>=bn and cached_meta.with_suffix('.npz').exists():
                return cached_meta.stem,saved
        try:
            lat,lon,z,urls=download_dem(bounds)
        except Exception as exc:
            raise GeographyError('Real terrain could not be downloaded. Connect to the internet or choose a bundled location (Sumatra, Riyadh, Arabian Sea, Red Sea, or 38.56 N / 93.87 E). No artificial coast has been substituted. Details: '+str(exc)) from exc
        np.savez_compressed(npz,latitude=lat,longitude=lon,elevation=z.astype(np.float32))
        meta={'bounds':bounds,'dem':'NOAA NCEI ETOPO 2022, ice-surface, 30 arc-second product',
              'native_spacing_arcsec':30,'download_stride':2,'sample_spacing_arcsec':60,
              'vertical_datum':'EGM2008','urls':urls,'retrieved_utc':datetime.now(timezone.utc).isoformat(),
              'elevation_sha256':hashlib.sha256(npz.read_bytes()).hexdigest(),
              'imagery':'NASA GIBS Blue Marble Shaded Relief / Bathymetry','imagery_available':False}
        try:
            url=image_request(bounds);image=read_url(url)
            if not image.startswith(b'\xff\xd8'): raise GeographyError('Imagery response was not JPEG.')
            (CACHE/(key+'.jpg')).write_bytes(image)
            meta.update(imagery_available=True,imagery_url=url,imagery_sha256=hashlib.sha256(image).hexdigest())
        except Exception as exc:
            meta['imagery_note']='Regional imagery unavailable; use the bundled low-resolution NASA global texture. '+str(exc)
        sat_path = CACHE / (key + '_satellite.jpg')
        if not sat_path.exists():
            try:
                sat_data = read_url(satellite_image_request(bounds))
                if sat_data.startswith(b'\xff\xd8'):
                    sat_path.write_bytes(sat_data)
                    meta['satellite_available'] = True
            except Exception:
                pass
        meta_path.write_text(json.dumps(meta,indent=2),encoding='utf-8')
        return key,meta


@lru_cache(maxsize=2)
def polygons_for(name):
    path=ROOT/'data'/name
    data=json.loads(path.read_text(encoding='utf-8'))
    polygons=[]
    for feature in data['features']:
        g=feature['geometry']
        for polygon in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]):
            exterior=np.asarray(polygon[0],dtype=float)
            # This pinned Natural Earth ocean dataset includes a separate
            # Caspian component (documented by Natural Earth). Its complete
            # exterior lies in this box. It is inland water, not connected sea.
            if name=='ocean.geojson' and (exterior[:,0].min()>46 and exterior[:,0].max()<55
                and exterior[:,1].min()>36 and exterior[:,1].max()<48):
                continue
            rings=[]
            for ring_index,ring in enumerate(polygon):
                a=np.asarray(ring,dtype=float)
                # Natural Earth's deliberately fictional Null Island is a
                # five-vertex interior hole within 0.01 degrees of (0,0).
                # It is not physical land and must not close an ocean cell.
                if name=='ocean.geojson' and ring_index>0 and len(a)==5 and np.max(np.abs(a))<.01:
                    continue
                if not np.array_equal(a[0],a[-1]):a=np.vstack([a,a[0]])
                rings.append(a)
            polygons.append(rings)
    return polygons


def polygon_mask(latitude, longitude,polygons):
    """Scan-line point-in-polygon, including holes and longitude wrapping.

    Ocean polygons exclude inland lakes and continental depressions; elevation
    below sea level alone must never be interpreted as ocean.
    """
    lons=(np.asarray(longitude)+180)%360-180
    result=np.zeros((len(latitude),len(lons)),bool)
    for rings in polygons:
        outer=rings[0]
        if outer[:,1].max()<min(latitude) or outer[:,1].min()>max(latitude):continue
        inside=np.zeros_like(result)
        for ring in rings:
            x0,y0=ring[:-1,0],ring[:-1,1];x1,y1=ring[1:,0],ring[1:,1]
            low,high=float(y0.min()),float(y0.max())
            for j,y in enumerate(latitude):
                if y<low or y>high:continue
                crossing=(y0>y)!=(y1>y)
                if not crossing.any():continue
                intersections=np.sort(x0[crossing]+(y-y0[crossing])*(x1[crossing]-x0[crossing])/(y1[crossing]-y0[crossing]))
                inside[j]^=(np.searchsorted(intersections,lons,side='right')%2==1)
        result|=inside
    return result


def ocean_mask(latitude,longitude):
    # The loader removes the Caspian component; also subtract mapped lakes.
    return polygon_mask(latitude,longitude,polygons_for('ocean.geojson')) & ~polygon_mask(latitude,longitude,polygons_for('lakes.geojson'))


def interpolate_grid(src_lat,src_lon,z,lat,lon):
    # Separable bilinear interpolation; axes are ascending and unwrapped.
    rows=np.array([np.interp(lon,src_lon,row) for row in z])
    return np.array([np.interp(lat,src_lat,rows[:,i]) for i in range(len(lon))]).T


def validate_geography(grid):
    """Validate WGS84 coordinates, bounding boxes, elevation units, and data consistency."""
    geo = grid['geography']
    n = grid['nx']
    lat = np.asarray(grid['latitude_deg'])
    lon = np.asarray(grid['longitude_deg'])
    height = np.asarray(grid['height_m']).reshape(n, n)
    depth = np.asarray(grid['depth_m']).reshape(n, n)
    ocean = np.asarray(grid['ocean_mask'], dtype=bool).reshape(n, n)

    if not (np.all(np.isfinite(lat)) and np.all(np.isfinite(lon))):
        raise GeographyError("Coordinates contain non-finite numbers.")
    if float(lat.min()) < -90.0 or float(lat.max()) > 90.0:
        raise GeographyError(f"Latitude out of WGS84 range: [{lat.min()}, {lat.max()}].")

    if not (np.all(np.isfinite(height)) and np.all(np.isfinite(depth))):
        raise GeographyError("Elevation or depth contains non-finite numbers.")
    if float(height.min()) < -12000.0 or float(height.max()) > 9000.0:
        raise GeographyError(f"Elevation out of Earth bounds: [{height.min()}, {height.max()}].")

    if np.any(ocean & (depth < 20.0)):
        raise GeographyError("Resolved ocean cells must have depth >= 20.0 m.")
    if np.any(~ocean & (depth > 0.0)):
        raise GeographyError("Dry land cells must have depth == 0.0 m.")

    if geo.get('imagery_available'):
        tb = geo['texture_bounds']
        if not (tb[0] < tb[2] and tb[1] < tb[3]):
            raise GeographyError(f"Invalid texture bounding box: {tb}")

    return True


def region(center,n,length):
    x=np.linspace(-length/2,length/2,n);y=x.copy()
    lat,lon=coordinates(center,x,y)
    bounds=tile_bounds(lat,lon);key,meta=ensure_tile(bounds)
    with np.load(CACHE/(key+'.npz'),allow_pickle=False) as data:
        height=interpolate_grid(data['latitude'],data['longitude'],data['elevation'],lat,lon)
    ocean=ocean_mask(lat,lon)&(height<0)
    depth=np.where(ocean,np.maximum(-height,20.),0.)
    mid=n//2
    res = {'nx':n,'ny':n,'x_m':x.tolist(),'y_m':y.tolist(),'length_m':length,
        'latitude_deg':lat.tolist(),'longitude_deg':lon.tolist(),
        'height_m':np.round(height,2).ravel().tolist(),'depth_m':np.round(depth,2).ravel().tolist(),
        'ocean_mask':ocean.ravel().astype(int).tolist(),'center':center,
        'order':'[y][x], south to north; flat index j*nx+i',
        'coordinate_system':'Local equirectangular metres; WGS84 (EPSG:4326) explicit latitude/longitude axes',
        'geography':{**meta,'tile_id':key,'texture_url':f'/api/imagery/{key}.jpg' if meta['imagery_available'] else '/assets/earth.png',
            'satellite_available':(CACHE/(key+'_satellite.jpg')).exists(),
            'satellite_texture_url':f'/api/imagery/{key}_satellite.jpg' if (CACHE/(key+'_satellite.jpg')).exists() else None,
            'satellite_source':'Esri World Imagery (High-Resolution True-Color Satellite / Aerial Photography; Google Maps equivalent)',
            'texture_bounds':meta['bounds'] if meta['imagery_available'] else [-180,-90,180,90],
            'horizontal_datum':'WGS84 (EPSG:4326)',
            'vertical_datum':'EGM2008 (metres relative to mean sea level)',
            'elevation_units':'metres',
            'spatial_resolution_m':float(round(length/(n-1),2)),
            'effective_resolution_arcsec':60,
            'native_resolution_arcsec':30,
            'source_dataset':'NOAA NCEI ETOPO 2022 (ice-surface relief)',
            'imagery_source':'NASA GIBS Blue Marble Shaded Relief / Bathymetry',
            'ocean_mask_source':'Natural Earth 1:10m ocean minus Caspian and lakes, Null Island placeholder removed, intersected with negative ETOPO elevation',
            'ocean_cells':int(ocean.sum()),'ocean_fraction':float(ocean.mean()),
            'center_surface':'ocean' if ocean[mid,mid] else 'land',
            'center_elevation_m':float(height[mid,mid]),'min_elevation_m':float(height.min()),'max_elevation_m':float(height.max()),
            'minimum_solver_depth_m':20.0,
            'synthetic_coastlines_used':False}}
    validate_geography(res)
    return res
