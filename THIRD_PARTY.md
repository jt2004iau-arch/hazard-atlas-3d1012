# Included assets and credits

## Three.js 0.170.0

- Files: `frontend/vendor/three.module.js`, `OrbitControls.js`.
- Source: [Three.js](https://threejs.org/), distributed from `https://cdn.jsdelivr.net/npm/three@0.170.0/`.
- License: MIT; the complete bundled license is `frontend/vendor/THREE-LICENSE.txt`.
- OrbitControls is imported from `examples/jsm/controls/OrbitControls.js` in the same release.
- Local bundling avoids runtime CDN requests and version drift.

## NASA Blue Marble imagery

- File: `frontend/assets/earth.png`.
- Credit: NASA / NASA Earth Observatory, Blue Marble land, ocean and ice imagery.
- Downloaded asset: [land_ocean_ice_2048.png](https://eoimages.gsfc.nasa.gov/images/imagerecords/57000/57730/land_ocean_ice_2048.png).
- [NASA images and media usage guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/).
- Used solely as globe imagery. It does not supply bathymetry or model measurements. No NASA endorsement is implied.

## Natural Earth land outlines

- File: `frontend/assets/land.geojson`.
- Dataset: Natural Earth, 1:110m land.
- [Original GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson).
- [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/): public-domain map data.
- Used for the contextual globe only, not the idealized regional shoreline.

The atlas icon and interface elements are code-drawn SVG/CSS. No paid map service or API token is required. NumPy is installed separately through `requirements.txt`; its own license applies. Scientific sources are listed in `docs/MODELS.md` and the in-app notes.

## Geography added in version 1.1

- NOAA NCEI ETOPO 2022, 30 arc-second ice-surface product, served by [NOAA OceanWatch ERDDAP](https://oceanwatch.pifsc.noaa.gov/erddap/griddap/ETOPO_2022_v1_30s.html). Retrieved as 60 arc-second subsamples. The dataset license allows free use and redistribution without accuracy warranties. The exact subset URLs, retrieval dates and hashes are bundled in `data/terrain/*.json`.
- Regional imagery: NASA GIBS `BlueMarble_ShadedRelief_Bathymetry`, EPSG:4326 WMS 1.1.1. Individual GetMap URLs and image hashes are recorded with each subset. Reference imagery is not live weather.
- Natural Earth 1:10m [ocean](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_ocean.geojson) and [lakes](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_lakes.geojson), public domain. Raw files are retained in `data/`. Runtime preprocessing excludes the inland Caspian component and the fictional Null Island hole from ocean classification, and subtracts lake polygons. Original source bytes are not altered.

`data/SOURCES.json` records exact vector-file hashes. The coarse 1:110m land layer remains for global visual outlines only, not regional wet-cell classification.
