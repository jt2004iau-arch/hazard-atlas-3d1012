import { AtlasScene } from './scene.js?v=1.6.4';
import { setLanguage, getLanguage, t } from './i18n.js?v=1.6.8';

const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const state={hazard:'tsunami',result:null,frame:0,playing:false,busy:false,mode:'local',probe:null,dirty:false};
const centers={tsunami:{lat:4,lon:94},dust:{lat:24.71,lon:46.67},cyclone:{lat:18,lon:61},tornado:{lat:26.20,lon:44.00},earthquake:{lat:25.04,lon:37.95}};
const regions=[
  ['sumatra','Sumatra · Indian Ocean (Tsunami Benchmark)',4,94],
  ['riyadh','Riyadh · Arabian Peninsula',24.71,46.67],
  ['rubalkhali','Rub\' al Khali · Empty Quarter (Desert Benchmark)',20,50],
  ['arabian','Arabian Sea · Cyclone Basin',18,61],
  ['redsea','Red Sea · Coastal Rift Basin',22,38],
  ['japan','Japan · Tohoku Coastline (Pacific Benchmark)',38.3,142.4],
  ['china','China · Qaidam Plateau (38.56° N, 93.87° E)',38.56,93.87],
  ['qassim','Al-Qassim · Central Plains (Tornado Benchmark)',26.20,44.00],
  ['alays','Al-Ays · Harrat Lunayyir (Seismic Benchmark)',25.04,37.95]
];
const fields={
  tsunami:[['mw','قوة الزلزال اللحظية','Mw',6.5,9.5,.1],['amplitude_m','إزاحة القاع الافتراضية','m',.1,10,.1],['duration_min','مدة المحاكاة','min',5,360,5]],
  dust:[['wind_m_s','سرعة الرياح','m/s',0,70,1],['direction_deg','اتجاه هبوب الرياح','°',0,360,5],['diffusivity_m2_s','الانتشار المضطرب الأفقي','m²/s',0,5000,100],['mass_kg','كتلة الغبار المنبعثة','kg',1000,2000000,1000],['particle_um','قطر الحبيبات (PM)','µm',2.5,50,2.5],['removal_h','معدل الترسيب والتحلل','h⁻¹',0,2,.02],['duration_min','مدة المحاكاة','min',5,1440,5]],
  cyclone:[['wind_m_s','أقصى سرعة رياح','m/s',0,70,1],['radius_km','نصف قطر أقصى رياح','km',15,70,1],['duration_min','مدة المحاكاة','min',5,1440,5]],
  tornado:[['wind_m_s','أقصى سرعة رياح','m/s',25,135,1],['core_radius_m','نصف قطر قمع الإعصار','m',50,1500,25],['forward_speed_m_s','سرعة تقدم الإعصار','m/s',0,45,1],['heading_deg','مسار تقدم الإعصار','°',0,360,5],['duration_min','مدة المحاكاة','min',3,60,1]],
  earthquake:[['mw','قوة الزلزال (درجة العزم Mw)','Mw',4.5,9.2,0.1],['focal_depth_km','العمق البؤري للزلزال','km',1,70,1],['fault_strike_deg','زاوية اتجاه الصدع','°',0,360,5],['duration_min','مدة المحاكاة','min',0.5,5,0.5]]
};
function getParamLabel(key, defaultLabel) {
  const trans = t('param_' + key);
  if (trans) return trans;
  if (defaultLabel && getLanguage()==='ar') return defaultLabel;
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

const titles={tsunami:'Ocean wave propagation',dust:'Dust transport & diffusion',cyclone:'Cyclone & ocean response',tornado:'Tornado vortex dynamics & damage swath',earthquake:'Continental earthquake & seismic wavefield'};
const context={
  tsunami:['Linear shallow water','A two-dimensional ocean model, displayed as a moving 3D water surface over the selected NOAA bathymetry.'],
  dust:['3D Gaussian transport','Analytical dust transport above real terrain; mountain effects on wind are not resolved.'],
  cyclone:['Wind-driven ocean response','A prescribed moving vortex forces the ocean through wind stress and air-pressure gradients.'],
  tornado:['Gaussian-modulated parametric vortex','Calculates intense rotational cyclostrophic pressure deficit, vertical updraft and ground damage swath.'],
  earthquake:['Kinematic Ricker-pulse ground motion','Illustrative Rayleigh pulse and uncalibrated PGA attenuation; not an official MMI assessment.']
};
let defaults,scene,toastTimer,lastPaint=0;
const format=(v,d=2)=>Number(v).toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d});
const clock=t=>`${Math.floor(t/60).toString().padStart(2,'0')}:${Math.floor(t%60).toString().padStart(2,'0')}`;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
function markDirty(){
  if(!state.result)return;
  state.dirty=true;
  $('#run-state').textContent=t('status_changed');
  const btnText=$('#run-btn-text');
  if(btnText) btnText.textContent=t('run_btn_dirty');
  else if($('#run-btn').firstChild) $('#run-btn').firstChild.textContent=t('run_btn_dirty');

  const actEl=$('#impact-warning-action');
  if(actEl && !state.result.preview){
    const lang = getLanguage();
    actEl.innerHTML = '<span style="color:#f59e0b">⚠️ ' + (lang==='ar' ? 'تم تعديل المتغيرات — اضغط زر تطبيق وبدء المحاكاة للتحديث' : 'Parameters modified — Click Run simulation to update') + '</span>';
  }
}

function populateRegions(){
  const curVal=$('#region').value;
  $('#region').innerHTML=regions.map(([value,label])=>{
    const locLabel=t('region_'+value)||label;
    return `<option value="${value}">${locLabel}</option>`;
  }).join('')+`<option value="custom" data-i18n="geo_custom">${t('geo_custom')}</option>`;
  if(curVal)$('#region').value=curVal;
}

function updateGainLabel(){
  const gain=$('#gain');
  if(!gain)return;
  const h=state.hazard;
  const prefix = h==='dust' ? t('gain_dust') : (h==='tornado' ? t('gain_tornado') : (h==='earthquake' ? t('gain_earthquake') : t('gain_wave')));
  $('#gain-label').textContent=`${prefix}${format(gain.value,0)}`;
}

function configure(hazard,keepLocation=false){
  state.hazard=hazard;
  $$('.hazard').forEach(el=>{const active=el.dataset.hazard===hazard;el.classList.toggle('active',active);el.setAttribute('aria-selected',active);});
  $('#parameters').innerHTML='';
  for(const [key,defaultLabel,unit,min,max,step] of fields[hazard]){
    const label=getParamLabel(key,defaultLabel);
    const control=document.createElement('div');control.className='control';
    control.innerHTML=`<div class="control-head"><label for="${key}">${label}</label><div class="control-value"><input id="${key}" name="${key}" type="text" inputmode="decimal" data-numeric="true" lang="en-US" dir="ltr" min="${min}" max="${max}" step="${step}" value="${defaults[hazard][key]}" aria-label="${label}"><span>${unit}</span></div></div><input type="range" min="${min}" max="${max}" step="${step}" value="${defaults[hazard][key]}" aria-label="${label} slider">`;
    const [number,slider]=control.querySelectorAll('input');slider.addEventListener('input',()=>{number.value=slider.value;markDirty();});number.addEventListener('input',()=>{slider.value=number.value;markDirty();});$('#parameters').append(control);
  }
  $('#resolution').value=defaults[hazard].grid_points;
  populateRegions();
  const defaultRegion={tsunami:'sumatra',dust:'riyadh',cyclone:'arabian',tornado:'qassim',earthquake:'alays'}[hazard];
  const defaultCenter={...centers[hazard]};
  let targetCenter=defaultCenter;
  if(keepLocation&&state.center){
    const isOceanHazard=hazard==='tsunami'||hazard==='cyclone';
    const currentIsLandOnly=state.result?.grid?.geography?.ocean_cells===0||(state.center.lat===24.71&&state.center.lon===46.67)||(state.center.lat===20&&state.center.lon===50)||(state.center.lat===38.56&&state.center.lon===93.87)||(state.center.lat===26.20&&state.center.lon===44.00)||(state.center.lat===25.04&&state.center.lon===37.95);
    if(isOceanHazard&&currentIsLandOnly){
      targetCenter=defaultCenter;
    }else if((hazard==='dust'||hazard==='tornado'||hazard==='earthquake')&&(state.center.lat===4&&state.center.lon===94)){
      targetCenter=defaultCenter;
    }else{
      targetCenter={...state.center};
    }
  }
  state.center=targetCenter;
  const matchingPreset = regions.find(r => r[2] === targetCenter.lat && r[3] === targetCenter.lon);
  if(matchingPreset){
    $('#region').value = matchingPreset[0];
    state.regionName = t('region_'+matchingPreset[0]) || matchingPreset[1];
  } else {
    $('#region').value = defaultRegion;
    state.regionName = $('#region').selectedOptions[0]?.textContent || '';
  }
  syncCoordinates();
  $('#region-note').textContent=t('region_note_ready');
  const isLand = hazard==='dust'||hazard==='tornado'||hazard==='earthquake';
  const gain=$('#gain');gain.min=isLand?1:100;gain.max=hazard==='earthquake'?250:(isLand?50:25000);gain.step=isLand?1:100;gain.value=hazard==='dust'?18:(hazard==='tornado'?20:(hazard==='earthquake'?35:10000));
  updateGainLabel();
  if(scene?.result&&scene.result.hazard===hazard)scene.setGain(gain.value);
}
function geoLabel(lat,lon){lon=((lon+180)%360+360)%360-180;return `${format(Math.abs(lat),4)}° ${lat>=0?'N':'S'} · ${format(Math.abs(lon),4)}° ${lon>=0?'E':'W'}`;}
function syncCoordinates(){
  $('#latitude').value=state.center.lat;$('#longitude').value=state.center.lon;
  const preset=regions.find(r=>Math.abs(r[2]-state.center.lat)<0.001&&Math.abs(r[3]-state.center.lon)<0.001);
  let opt=$('#region option[value="custom"]');
  if(!opt){opt=document.createElement('option');opt.value='custom';$('#region').append(opt);}
  if(preset){
    $('#region').value=preset[0];
    state.regionName=preset[1];
    opt.textContent=t('geo_custom');
  }else{
    opt.textContent='📍 Custom · '+geoLabel(state.center.lat,state.center.lon);
    $('#region').value='custom';
    state.regionName=opt.textContent;
  }
}
function showGeography(g){
  const foundPreset = regions.find(r => Math.abs(r[2] - g.center.lat) < 0.05 && Math.abs(r[3] - g.center.lon) < 0.05);
  const nameLabel = foundPreset ? foundPreset[1].toUpperCase() : (state.regionName ? state.regionName.toUpperCase() : 'CUSTOM REGION');
  $('#location-label').textContent = `${nameLabel} · ${geoLabel(g.center.lat, g.center.lon)}`;
  const satInfo = g.geography.satellite_available ? ' · 🛰️ True-Color Satellite Photography' : '';
  $('#geography-info').textContent=`NOAA ETOPO 2022 (EGM2008)${satInfo} · Elev: [${format(g.geography.min_elevation_m,0)}m to ${format(g.geography.max_elevation_m,0)}m] · ${format(g.geography.ocean_fraction*100,0)}% ocean · Res: ${g.geography.spatial_resolution_m?format(g.geography.spatial_resolution_m/1000,1)+' km':'1.8 km'} · Terrain ×8`;
  $('#geography-info').title=`Horizontal: WGS84 EPSG:4326. Vertical: EGM2008 datum (${g.geography.min_elevation_m}m to ${g.geography.max_elevation_m}m). Tile: ${g.geography.tile_id}. Native ETOPO: 30 arcsec. High-res imagery: Esri World Imagery (Google Maps level).`;
}
function showTerrain(grid,message,code='no_ocean'){
  const n=grid.nx,mid=Math.floor(n/2),points=[[mid,Math.round(n*.3)],[mid,mid],[mid,Math.round(n*.7)]];
  const probes=points.map(([j,i],q)=>({name:`Station ${String.fromCharCode(65+q)}`,i,j,x_m:grid.x_m[i],y_m:grid.y_m[j],lat:grid.latitude_deg[j],lon:grid.longitude_deg[i],series:Array(61).fill(grid.height_m[j*n+i])}));
  const result={hazard:'terrain',preview:true,grid,center:grid.center,frames:Array(61).fill({values:grid.height_m}),time_s:Array(61).fill(0),parameters:{duration_min:0},probes,units:'m',summary:{min:grid.geography.min_elevation_m,max:grid.geography.max_elevation_m,peak_abs:Math.max(Math.abs(grid.geography.min_elevation_m),Math.abs(grid.geography.max_elevation_m))},provenance:{assumptions:[],geographic_note:'Terrain is loaded from real elevation data. No hazard calculation was performed.'}};
  state.result=result;state.frame=0;state.playing=false;state.dirty=false;scene.setResult(result);showGeography(grid);
  $('#scene-title').textContent=t('status_terrain_preview')||'Real terrain preview';
  $('#scene-tag').textContent=code==='no_land'?'OPEN OCEAN BATHYMETRY':'INLAND TERRAIN PREVIEW';
  let switchButtonsHtml='';
  if(code==='no_land'){
    switchButtonsHtml=`
      <button id="switch-tsunami-btn" style="margin-inline-start:8px;background:#185368;border:1px solid #38bdf8;color:#e0f2fe;padding:4px 10px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px">${t('switch_to_tsunami')||'Tsunami ↗'}</button>
      <button id="switch-cyclone-btn" style="margin-inline-start:6px;background:#1e3a5f;border:1px solid #60a5fa;color:#dbeafe;padding:4px 10px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px">${t('switch_to_cyclone')||'Cyclone ↗'}</button>
      <button id="switch-inland-btn" style="margin-inline-start:6px;background:#581c87;border:1px solid #c084fc;color:#f3e8ff;padding:4px 10px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px">${t('switch_to_inland')||'Inland (Al-Ays) ↗'}</button>
    `;
  }else{
    switchButtonsHtml=`
      <button id="switch-dust-btn" style="margin-inline-start:8px;background:#204a3e;border:1px solid #5aa58c;color:#a4edd9;padding:4px 10px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px">${t('switch_to_dust')||'Dust storm ↗'}</button>
      <button id="switch-tornado-btn" style="margin-inline-start:6px;background:#1e3a5f;border:1px solid #38bdf8;color:#bae6fd;padding:4px 10px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px">${t('switch_to_tornado')||'Tornado ↗'}</button>
      <button id="switch-earthquake-btn" style="margin-inline-start:6px;background:#581c87;border:1px solid #c084fc;color:#f3e8ff;padding:4px 10px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px">${t('switch_to_earthquake')||'Earthquake ↗'}</button>
    `;
  }
  $('#geography-warning').innerHTML=`${message} ${switchButtonsHtml}`;
  $('#geography-warning').hidden=false;
  const btnTsunami=document.getElementById('switch-tsunami-btn');
  if(btnTsunami) btnTsunami.onclick=()=>{configure('tsunami',true);run();};
  const btnCyclone=document.getElementById('switch-cyclone-btn');
  if(btnCyclone) btnCyclone.onclick=()=>{configure('cyclone',true);run();};
  const btnInland=document.getElementById('switch-inland-btn');
  if(btnInland) btnInland.onclick=()=>{
    const alAys=regions.find(r=>r[0]==='alays');
    if(alAys){
      state.center={lat:alAys[2],lon:alAys[3]};
      $('#region').value='alays';
      state.regionName=alAys[1];
      syncCoordinates();
      configure('earthquake',false);
      run();
    }
  };
  const btnDust=document.getElementById('switch-dust-btn');
  if(btnDust) btnDust.onclick=()=>{configure('dust',true);run();};
  const btnTornado=document.getElementById('switch-tornado-btn');
  if(btnTornado) btnTornado.onclick=()=>{configure('tornado',true);run();};
  const btnEarthquake=document.getElementById('switch-earthquake-btn');
  if(btnEarthquake) btnEarthquake.onclick=()=>{configure('earthquake',true);run();};

  const tbody=$('#impact-tbody');
  if(tbody){
    tbody.innerHTML=`<tr><td colspan="5" style="text-align:center;padding:14px;color:#789ca7;">${t('status_terrain_preview_note')||'وضع معاينة التضاريس — اختر إعدادات المحاكاة واضغط "تطبيق وبدء المحاكاة" لحساب نطاق التأثير والإنذار المبكر.'}</td></tr>`;
  }
  const actEl=$('#impact-warning-action');
  if(actEl) actEl.textContent=message;
  const badge=$('#alert-badge');
  if(badge) badge.className='alert-badge advisory';
  const stEl=$('#alert-status-text');
  if(stEl) stEl.textContent=t('status_terrain_preview')||'TERRAIN PREVIEW';

  $('#metric-label-1').textContent='CENTRE ELEVATION';$('#metric-1').innerHTML=`${format(grid.geography.center_elevation_m,0)} <i>m</i>`;$('#metric-label-2').textContent='CENTRE SURFACE';$('#metric-2').textContent=grid.geography.center_surface.toUpperCase();$('#metric-grid').innerHTML=`${format(grid.length_m/(n-1)/1000,1)} <i>km</i>`;
  $('#legend-title').textContent='Terrain elevation range · m';$('#legend-gradient').hidden=true;$('#legend-scale').textContent=`${format(grid.geography.min_elevation_m,0)} … ${format(grid.geography.max_elevation_m,0)}`;$('#legend-gradient').style.background='linear-gradient(90deg,#405e48,#bca885,#e0dccc)';$('#chart-label').textContent='Terrain elevation (static)';$('#context-title').textContent='Geographic terrain preview';$('#context-text').textContent=message;$('#model-label').textContent='Real terrain · no hazard simulation';$('#compute-label').textContent='NOAA elevation + NASA reference imagery';
  $('#stations').innerHTML='';probes.forEach((p,index)=>{const b=document.createElement('button');b.className='station';b.dataset.index=index;b.innerHTML=`<span>${p.name}</span><strong>—</strong>`;b.onclick=()=>selectProbe(p);$('#stations').append(b);});selectProbe(probes[1]);setFrame(0);$('#metric-time').textContent='—';$('#time-label').textContent='STATIC TERRAIN';$('#half-time').textContent='';$('#end-time').textContent='';
  const rbText=$('#run-btn-text');if(rbText)rbText.textContent=t('run_btn_preview');else if($('#run-btn').firstChild)$('#run-btn').firstChild.textContent=t('run_btn_preview');
  $('#region-note').textContent=t('region_note_preview')||'Land terrain loaded at the selected coordinates.';setView('local');updatePlay();
}
function validateNumeric(el){
  el.value=normalizeDigits(el.value);
  const v=Number(el.value), min=Number(el.getAttribute('min')), max=Number(el.getAttribute('max'));
  const valid=el.value.trim()!=='' && Number.isFinite(v) && v>=min && v<=max;
  el.setCustomValidity(valid?'':(getLanguage()==='ar'?'أدخل رقماً ضمن النطاق المسموح':'Enter a number within the allowed range'));
  return valid;
}
function normalizeDigits(s){return String(s).replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632))).replace(/٫/g,'.').replace(/٬/g,'');}
document.addEventListener('input',e=>{if(e.target.matches('[data-numeric]')){e.target.value=normalizeDigits(e.target.value);e.target.setCustomValidity('');}},true);
function readSettings(){
  for(const id of ['latitude','longitude']){
    const el=document.getElementById(id);
    if(!validateNumeric(el)){el.reportValidity();throw new Error('Enter valid latitude and longitude.');}
  }
  state.center={lat:Number($('#latitude').value),lon:Number($('#longitude').value)};
  syncCoordinates();
  const p={grid_points:Number($('#resolution').value)};
  for(const [key] of fields[state.hazard]){
    const input=document.getElementById(key);
    if(input){
      if(!validateNumeric(input)){input.reportValidity();throw new Error('Check the highlighted parameter.');}
      p[key]=Number(input.value);
    }
  }
  const payload={hazard:state.hazard,parameters:p,center:state.center};
  const bm=$('#benchmark-event');
  if(bm&&bm.value){
    payload.benchmark_event=bm.value;
    payload.validate_observations=true;
  }
  return payload;
}
function busy(value){
  state.busy=value;
  $('#loading').hidden=!value;
  $('#run-btn').disabled=value;
  $$('.hazard, #parameters input, #region, #latitude, #longitude, #resolution, #timeline, #play-btn, #restart-btn').forEach(el=>el.disabled=value);
  $('#reset-btn').disabled=value;
  $('#export-btn').disabled=value||!state.result||!!state.result.preview;
  $('#run-state').textContent=value?t('status_computing'):t('status_ready');
}
let runSequence=0,abortController=null;
async function run(){
  let config;try{config=readSettings();}catch(e){toast(e.message);return;}
  if(abortController){try{abortController.abort();}catch(_){}}
  abortController=new AbortController();
  const thisSeq=++runSequence;
  state.playing=false;updatePlay();busy(true);$('#error').hidden=true;
  showImpactLoading();
  try{
    const response=await fetch('/api/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(config),signal:abortController.signal});
    if(thisSeq!==runSequence)return;
    const result=await response.json();
    if(thisSeq!==runSequence)return;
    if(response.status===422&&(result.code==='no_ocean'||result.code==='no_land')){
      showTerrain(result.region,result.error,result.code);
      busy(false);
      $('#export-btn').disabled=true;
      $('#timeline').disabled=true;
      $('#play-btn').disabled=true;
      $('#restart-btn').disabled=true;
      $('#run-state').textContent=t('status_terrain_preview');
      const rb=$('#run-btn-text');
      if(rb) rb.textContent=t('run_btn_preview');
      return;
    }
    if(!response.ok)throw new Error(result.error||'The simulation could not run.');
    state.result=result;state.frame=0;state.dirty=false;$('#geography-warning').hidden=true;$('#legend-gradient').hidden=false;scene.setResult(result);scene.setGain(Number($('#gain').value));
    $('#scene-title').textContent=t('hazard_'+result.hazard+'_title')||titles[result.hazard];
    showGeography(result.grid);
    $('#region-note').textContent=t('region_note_ready');
    $('#scene-tag').textContent={
      tsunami:(result.diagnostics?.source?.type?.startsWith('Okada')?'OKADA (1985) DISLOCATION · SHALLOW WATER':'CALCULATED WATER SURFACE'),
      dust:'CALCULATED 3D DUST DENSITY · STOKES SETTLING',
      cyclone:'HOLLAND (1980) VORTEX · WIND-DRIVEN SURGE',
      tornado:'MODIFIED BURGERS-ROTT VORTEX · EF-SCALE SWATH',
      earthquake:'ELASTODYNAMIC SEISMIC WAVEFIELD · GMPE'
    }[result.hazard];
    const [name,description]=context[result.hazard];$('#context-title').textContent=name;
    if(result.hazard==='tsunami'&&result.diagnostics?.source?.type?.startsWith('Okada')){
      const s=result.diagnostics.source,w=result.diagnostics;
      $('#context-text').textContent=`Mw ${s.mw} subduction megathrust (slip: ${s.slip_m}m, dip: ${s.dip_deg}°). Seafloor dipole deformation (uplift: +${s.uplift_peak_m}m, trough: ${s.subsidence_trough_m}m). Max wave speed: ${w.wave_speed_max_km_h} km/h (depth: ${format(Math.abs(result.grid.geography.min_elevation_m),0)}m). Reflective shoreline; overland run-up not computed.`;
    }else if(result.hazard==='dust'&&result.diagnostics?.settling_velocity_m_s){
      const d=result.diagnostics;
      $('#context-text').textContent=`3D advection–diffusion–settling model with Stokes gravitational settling (vs: ${format(d.settling_velocity_m_s*100,2)} cm/s for ${d.particle_diameter_um}µm dust) and dry deposition over terrain. Friction velocity u* = ${format(d.friction_velocity_m_s,2)} m/s (${d.saltation_active?'active sand saltation':'below saltation threshold'}).`;
    }else if(result.hazard==='cyclone'&&result.diagnostics?.meteorology){
      const m=result.diagnostics.meteorology;
      $('#context-text').textContent=`${m.storm_category} (${result.parameters.wind_m_s} m/s, Rmax: ${m.radius_max_wind_km} km). Holland gradient balance with Coriolis (f: ${m.coriolis_parameter_f_s} s⁻¹). Central pressure deficit: Δp = ${m.central_pressure_deficit_hpa} hPa (pc: ${m.minimum_central_pressure_hpa} hPa, inverted barometer setup: ${m.inverted_barometer_setup_cm} cm). Dynamic drag Cd capped at 0.0025.`;
    }else if(result.hazard==='tornado'&&result.diagnostics?.tornado){
      const tr=result.diagnostics.tornado;
      $('#context-text').textContent=`${tr.rating} (${tr.rating_label}) · Peak wind: ${tr.peak_wind_m_s} m/s (${tr.peak_wind_km_h} km/h). Cyclostrophic pressure deficit Δp_c: ${tr.cyclostrophic_pressure_deficit_hpa} hPa. Core radius: ${tr.core_radius_m} m. Translation speed: ${tr.translation_speed_m_s} m/s. Convective updraft w_max: ${tr.max_updraft_m_s} m/s. Damage swath length: ${tr.track_length_km} km.`;
    }else if(result.hazard==='earthquake'&&result.diagnostics?.earthquake){
      const eq=result.diagnostics.earthquake;
      $('#context-text').textContent=`Mw ${eq.mw} continental crustal earthquake (depth: ${eq.focal_depth_km} km, strike: ${eq.strike_deg}°). Peak Ground Acceleration PGA: ${eq.peak_pga_g}g (${eq.mmi_rating}: ${eq.mmi_label}). Rupture length: ${eq.rupture_length_km} km, width: ${eq.rupture_width_km} km, slip: ${eq.average_slip_m} m. Crustal S-wave velocity: 3.5 km/s, Rayleigh: 3.15 km/s.`;
    }else{
      $('#context-text').textContent=description;
    }
    $('#model-label').textContent=name;
    $('#compute-label').textContent=`${result.frames.length} frames · ${format(result.compute_seconds,2)} s incl. geography`;
    if(result.hazard==='tornado'){
      $('#metric-label-1').textContent=t('metric_tornado_wind');
      $('#metric-1').innerHTML=`${format(result.summary.peak_abs,1)} <i>m/s</i>`;
      $('#metric-label-2').textContent=t('metric_tornado_pressure');
      $('#metric-2').innerHTML=`${format(Math.abs(result.diagnostics?.tornado?.cyclostrophic_pressure_deficit_hpa||0),1)} <i>hPa</i>`;
      $('#legend-title').textContent=t('legend_ground_wind');
      const peak=Math.max(result.summary.peak_abs,10);
      $('#legend-scale').textContent=`0 → ${format(peak,1)} m/s`;
      $('#legend-gradient').style.background='linear-gradient(90deg,#2b83ba,#abdda4,#ffffbf,#fdae61,#d7191c,#7b1fa2)';
      const ticks=$('#legend-ticks');
      if(ticks)ticks.innerHTML=`<span>0</span><span>EF2 (50)</span><span>${format(peak,0)} m/s</span>`;
      $('#chart-label').textContent=t('legend_ground_wind');
    }else if(result.hazard==='dust'){
      $('#metric-label-1').textContent=t('metric_dust_conc');
      $('#metric-1').innerHTML=`${format(result.summary.peak_abs,0)} <i>${result.units}</i>`;
      $('#metric-label-2').textContent=t('metric_wind_speed');
      $('#metric-2').innerHTML=`${format(result.parameters.wind_m_s,0)} <i>m/s</i>`;
      $('#legend-title').textContent=t('legend_dust_conc');
      const peak=Math.max(result.summary.peak_abs,.05);
      $('#legend-scale').textContent=`0 → ${format(peak,0)}`;
      $('#legend-gradient').style.background='linear-gradient(90deg,#bc9a65,#dfb685)';
      const ticks=$('#legend-ticks');if(ticks)ticks.innerHTML=`<span>0</span><span>${format(peak/2,0)}</span><span>${format(peak,0)} µg/m³</span>`;
      $('#chart-label').textContent=t('legend_dust_conc');
    }else if(result.hazard==='earthquake'){
      $('#metric-label-1').textContent=t('metric_eq_pga');
      $('#metric-1').innerHTML=`${format(result.diagnostics?.peak_pga_g||0,3)} <i>g</i>`;
      $('#metric-label-2').textContent=t('metric_eq_mmi');
      $('#metric-2').innerHTML=`MMI ${result.diagnostics?.mmi_rating||'—'}`;
      $('#legend-title').textContent=t('legend_eq_disp');
      const peak=Math.max(result.summary.peak_abs,0.01);
      $('#legend-scale').textContent=`-${format(peak,3)} → +${format(peak,3)} m`;
      $('#legend-gradient').style.background='linear-gradient(90deg,#1e3a8a,#3b82f6,#f3f4f6,#ef4444,#7f1d1d)';
      const ticks=$('#legend-ticks');
      if(ticks)ticks.innerHTML=`<span>-${format(peak,2)}m</span><span>0</span><span>+${format(peak,2)}m</span>`;
      $('#chart-label').textContent=t('legend_eq_disp');
    }else{
      $('#metric-label-1').textContent=t('metric_peak_level');
      $('#metric-1').innerHTML=`${format(result.summary.peak_abs,2)} <i>${result.units}</i>`;
      $('#metric-label-2').textContent=result.hazard==='tsunami'?(t('metric_speed_depth')||'MAX WAVE SPEED'):(t('metric_wind_speed')||'WIND SPEED');
      $('#metric-2').innerHTML=result.hazard==='tsunami'?(result.diagnostics?.wave_speed_max_km_h?`${format(result.diagnostics.wave_speed_max_km_h,0)} <i>km/h</i>`:`${format(Math.max(0,-result.grid.geography.center_elevation_m)/1000,1)} <i>km</i>`):`${format(result.parameters.wind_m_s,0)} <i>m/s</i>`;
      $('#legend-title').textContent=t('legend_sea_disp');
      const peak=Math.max(result.summary.peak_abs,.05);
      $('#legend-scale').textContent=`−${format(peak,2)} → +${format(peak,2)}`;
      $('#legend-gradient').style.background='linear-gradient(90deg,#3868d6,#187f9d,#ffbf71)';
      const ticks=$('#legend-ticks');if(ticks)ticks.innerHTML=`<span>−${format(peak,2)} m</span><span>0 (MSL)</span><span>+${format(peak,2)} m</span>`;
      $('#chart-label').textContent=t('legend_sea_disp');
    }
    $('#metric-grid').innerHTML=`${format(result.summary.grid_spacing_m/1000,1)} <i>km</i>`;
    $('#half-time').textContent=`${format(result.parameters.duration_min/2,0)} MIN`;$('#end-time').textContent=`${result.parameters.duration_min} MIN`;
    renderImpactAndAlert(result);
    $('#stations').innerHTML='';result.probes.forEach((p,index)=>{const b=document.createElement('button');b.className='station';b.dataset.index=index;b.innerHTML=`<span>${p.name}</span><strong>—</strong>`;b.addEventListener('click',()=>selectProbe(p));$('#stations').append(b);});
    const gtCard=$('#ground-truth-card');
    if(gtCard){
      const obs=result.provenance?.observational_stations;
      if(obs&&obs.length>0){
        gtCard.hidden=false;
        const bm=result.provenance.matched_benchmark;
        $('#ground-truth-title').textContent=bm?`${bm.name}`:'Observational Ground Truth';
        $('#ground-truth-text').textContent=result.diagnostics?.historical_benchmark?.scientific_summary||'Agency-recorded benchmark measurements.';
        $('#ground-truth-stations').innerHTML=obs.map(s=>`
          <div style="margin-top:6px;padding-top:6px;border-top:1px solid #233b47">
            <strong>${s.name}</strong> <span style="color:#789ca7">(${s.kind})</span><br>
            ${s.observed_peak_m!==undefined?`Recorded peak: <span style="color:#a5ebd7">${s.observed_peak_m} m</span> (${s.arrival_min} min)<br>`:''}
            ${s.observed_sustained_wind_m_s!==undefined?`Observed wind: <span style="color:#a5ebd7">${s.observed_sustained_wind_m_s} m/s</span> (gust: ${s.observed_gust_m_s} m/s)<br>`:''}
            ${s.observed_surge_residual_m!==undefined?`Surge residual: <span style="color:#a5ebd7">+${s.observed_surge_residual_m} m</span><br>`:''}
            <span style="font-size:8px;color:#859da5">Ref: ${s.citation||'Agency catalog'}</span>
          </div>
        `).join('');
      }else{
        gtCard.hidden=true;
      }
    }
    selectProbe(result.probes[1]);setFrame(0);
    const rb=$('#run-btn-text');
    if(rb) rb.textContent=t('run_btn');
    else if($('#run-btn').firstChild) $('#run-btn').firstChild.textContent=t('run_btn');
    setView(state.mode);busy(false);
    state.playing=true;updatePlay();
  }catch(e){
    if(e.name==='AbortError')return;
    if(thisSeq!==runSequence)return;
    busy(false);
    $('#run-state').textContent=t('status_failed');
    $('#error').hidden=false;
    const em=$('#error-message');
    if(em) em.textContent=`${e.message}`;
    else $('#error').textContent=`${e.message}`;
    console.error(e);
  }
}
function showImpactLoading(){
  const lang = getLanguage();
  const msg = {
    ar: 'جاري تحديث المحاكاة ونطاق التأثير والإنذار المبكر...',
    en: 'Updating simulation, geographic impact, and early warning...',
    zh: '正在更新模拟、地理影响与预警...',
    ja: 'シミュレーションと早期警報を更新中...'
  }[lang] || 'Updating geographic impact...';
  const spinner = `<span class="spinner" style="display:inline-block;vertical-align:middle;margin-inline-end:8px;border:2px solid #1e3a5f;border-top-color:#38bdf8;border-radius:50%;width:14px;height:14px;animation:spin 1s linear infinite"></span>`;
  const tbody = $('#impact-tbody');
  if(tbody){
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:16px;color:#38bdf8;">${spinner}${msg}</td></tr>`;
  }
  const modalTbody = $('#modal-impact-tbody');
  if(modalTbody){
    modalTbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:26px;color:#38bdf8;">${spinner}${msg}</td></tr>`;
  }
  const badge = $('#alert-badge');
  if(badge) badge.className = 'alert-badge advisory';
  const stEl = $('#alert-status-text');
  if(stEl) stEl.textContent = lang === 'ar' ? '⏳ جاري الحساب والتحديث...' : '⏳ CALCULATING...';
  const modalBadge = $('#modal-alert-badge');
  if(modalBadge) modalBadge.className = 'alert-badge advisory';
  const modalStatus = $('#modal-alert-status-text');
  if(modalStatus) modalStatus.textContent = lang === 'ar' ? '⏳ جاري الحساب والتحديث...' : '⏳ CALCULATING...';
  const actEl = $('#impact-warning-action');
  if(actEl) actEl.textContent = lang === 'ar' ? 'جاري معالجة معطيات السيناريو وحساب انتشار الظاهرة نحو المراكز الحيوية...' : 'Computing hazard propagation across regional settlements...';
}
function downloadImpactCSV(){
  if(!state.result || !state.result.impact_forecast){
    toast(getLanguage()==='ar' ? 'لا توجد بيانات محاكاة متاحة للتصدير. شغّل المحاكاة أولاً.' : 'No simulation impact data available to export.');
    return;
  }
  const imp = state.result.impact_forecast;
  const settlements = imp.affected_settlements || [];
  if(settlements.length === 0){
    toast(getLanguage()==='ar' ? 'لا توجد مراكز متأثرة في النطاق الحالي.' : 'No settlements in the current impact range.');
    return;
  }
  const lang = getLanguage();
  const h = state.result.hazard;
  const center = state.result.center || {lat:0,lon:0};
  
  const headers = [
    lang === 'ar' ? 'المدينة / المنشأة الحيوية' : 'Settlement / Hub',
    lang === 'ar' ? 'نوع المنشأة' : 'Facility Type',
    lang === 'ar' ? 'خط العرض (WGS84)' : 'Latitude (N)',
    lang === 'ar' ? 'خط الطول (WGS84)' : 'Longitude (E)',
    lang === 'ar' ? 'المسافة (كم)' : 'Distance (km)',
    lang === 'ar' ? 'زمن الوصول المتوقع (ETA)' : 'ETA (Arrival Time)',
    lang === 'ar' ? 'مستوى التهديد' : 'Threat Level',
    lang === 'ar' ? 'التأثير الفيزيائي التفصيلي والتوجيهات' : 'Detailed Expected Impact'
  ];

  const rows = settlements.map(s => {
    const name = s[`name_${lang}`] || s.name_en || (lang==='ar'?s.name_ar:'Unnamed location');
    const kind = s.kind || 'Strategic Center';
    const impact = s.impact[lang] || s.impact['en'] || '';
    const eta = s.eta_min > 0 ? `${s.eta_min} min` : (s.eta_sec ? `+${s.eta_sec} s` : '< 1 min');
    return [
      `"${name.replace(/"/g, '""')}"`,
      `"${kind.replace(/"/g, '""')}"`,
      s.lat.toFixed(4),
      s.lon.toFixed(4),
      s.distance_km,
      `"${eta}"`,
      `"${s.threat}"`,
      `"${impact.replace(/"/g, '""')}"`
    ];
  });

  const metadataHeader = [
    `# Hazard Atlas 3D - Geographic Impact & Early Warning Matrix`,
    `# Hazard Type: ${h.toUpperCase()}`,
    `# Center Coordinates: Lat ${center.lat}, Lon ${center.lon}`,
    `# Timestamp (UTC): ${new Date().toISOString()}`,
    `# Propagation Speed: ${imp.propagation_speed_km_h || 0} km/h`,
    `# Footprint Area: ${imp.estimated_footprint_km2 || 0} km2`,
    ''
  ].join('\r\n');

  const csvContent = '\ufeff' + metadataHeader + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Hazard_Atlas_3D_Geographic_Impact_${h}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast(lang === 'ar' ? '✅ تم تنزيل جدول نطاق التأثير كـ CSV بنجاح!' : '✅ Impact table downloaded as CSV successfully!');
}

function renderImpactAndAlert(result){
  if(!result)return;
  const lang = getLanguage();
  const ew = result.early_warning;
  if(ew){
    const badge = $('#alert-badge');
    if(badge){
      badge.className = `alert-badge ${ew.status.toLowerCase()}`;
      const statusText = ew.titles[lang] || ew.titles['en'];
      const stEl = $('#alert-status-text');
      if(stEl) stEl.textContent = statusText;
    }
    const actionText = ew.actions[lang] || ew.actions['en'];
    const actEl = $('#impact-warning-action');
    if(actEl) actEl.textContent = actionText;

    // Expanded Modal Alert & Action
    const modalBadge = $('#modal-alert-badge');
    if(modalBadge){
      modalBadge.className = `alert-badge ${ew.status.toLowerCase()}`;
      const modalStatus = $('#modal-alert-status-text');
      if(modalStatus) modalStatus.textContent = ew.titles[lang] || ew.titles['en'];
    }
    const modalAction = $('#modal-impact-action-box');
    if(modalAction) modalAction.textContent = actionText;
  }

  const modalHazard = $('#modal-hazard-badge');
  if(modalHazard && result.hazard){
    const hTitles = {
      tsunami: lang==='ar'?'أمواج تسونامي':'TSUNAMI WAVE',
      dust: lang==='ar'?'عاصفة غبارية':'SANDSTORM',
      cyclone: lang==='ar'?'إعصار مداري':'CYCLONE',
      tornado: lang==='ar'?'إعصار قمعي (تورنيدو)':'TORNADO VORTEX',
      earthquake: lang==='ar'?'زلزال بري سيزمي':'EARTHQUAKE'
    };
    modalHazard.textContent = hTitles[result.hazard] || result.hazard.toUpperCase();
  }

  const imp = result.impact_forecast;
  const tbody = $('#impact-tbody');
  const modalTbody = $('#modal-impact-tbody');

  const isTrans = state.impactTab === 'transboundary';
  const rows = (isTrans && imp?.transboundary_reach) ? imp.transboundary_reach : (imp?.affected_settlements || []);

  if(rows && rows.length > 0){

    // Inline Sidebar Table (Compact)
    if(tbody){
      tbody.innerHTML = rows.map(s => {
        const name = s[`name_${lang}`] || s.name_en || (lang==='ar'?s.name_ar:'Unnamed location');
        const impactDesc = s.impact?.[lang] || s['impact_'+lang] || s.impact?.en || s.impact_en || '—';
        const threatClass = s.threat.toLowerCase();
        const threatLabel = {
          ar: { high: 'مرتفع', moderate: 'متوسط', minor: 'طفيف', none: 'لا يوجد خطر' },
          en: { high: 'High', moderate: 'Moderate', minor: 'Minor', none: 'No Threat' },
          zh: { high: '严重', moderate: '中等', minor: '轻微', none: '无威胁' },
          ja: { high: '警戒', moderate: '注意', minor: '軽微', none: '危険なし' }
        }[lang]?.[threatClass] || (threatClass === 'none' ? 'No Threat' : s.threat);
        const etaDisplay = isTrans ? (lang==='ar' ? s.eta_str : s.eta_str_en) || '—' : (s.eta_min > 0 ? s.eta_min + ' min' : (s.eta_sec ? '+' + s.eta_sec + ' s' : '< 1 min'));
        const badgeTerritory = (isTrans && s.territory_ar) ? `<span class="modal-kind-badge" style="font-size:9px;margin-right:4px;">${lang==='ar'?s.territory_ar:s.territory_en}</span>` : '';
        return `<tr>
          <td><strong>${name}</strong> ${badgeTerritory}</td>
          <td><code>${s.lat.toFixed(2)}°, ${s.lon.toFixed(2)}°</code></td>
          <td>${s.distance_km} km</td>
          <td><span class="eta-tag">${etaDisplay}</span></td>
          <td><span class="threat-tag ${threatClass}">${threatLabel}</span> <span class="impact-val">${impactDesc}</span></td>
        </tr>`;
      }).join('');
    }

    // Expanded Modal Table (Full Width & Spacious)
    if(modalTbody){
      modalTbody.innerHTML = rows.map(s => {
        const name = s[`name_${lang}`] || s.name_en || (lang==='ar'?s.name_ar:'Unnamed location');
        const subName = (lang !== 'en' && s.name_en) ? `<span style="font-size:10px;color:#859da5;display:block;">${s.name_en}</span>` : '';
        const kindLabel = s.kind || 'Strategic Center';
        const impactDesc = s.impact?.[lang] || s['impact_'+lang] || s.impact?.en || s.impact_en || '—';
        const threatClass = s.threat.toLowerCase();
        const threatLabel = {
          ar: { high: 'مرتفع', moderate: 'متوسط', minor: 'طفيف', none: 'لا يوجد خطر' },
          en: { high: 'High', moderate: 'Moderate', minor: 'Minor', none: 'No Threat' },
          zh: { high: '严重', moderate: '中等', minor: '轻微', none: '无威胁' },
          ja: { high: '警戒', moderate: '注意', minor: '軽微', none: '危険なし' }
        }[lang]?.[threatClass] || (threatClass === 'none' ? 'No Threat' : s.threat);

        const etaDisplay = isTrans ? (lang==='ar' ? s.eta_str : s.eta_str_en) || '—' : (s.eta_min > 0 ? s.eta_min + ' min' : (s.eta_sec ? '+' + s.eta_sec + ' s' : '< 1 min'));
        const territoryTag = (isTrans && s.territory_ar) ? `<span class="modal-kind-badge" style="background:#1e3a5f;color:#7dd3fc;border-color:#38bdf8;">${lang==='ar'?s.territory_ar:s.territory_en}</span> ` : '';
        return `<tr>
          <td>${territoryTag}<strong>${name}</strong>${subName}</td>
          <td><span class="modal-kind-badge">${kindLabel}</span></td>
          <td><code>${s.lat.toFixed(4)}° N, ${s.lon.toFixed(4)}° E</code></td>
          <td><strong>${s.distance_km}</strong> <span style="font-size:10px;color:#64748b">km</span></td>
          <td><span class="eta-tag" style="font-size:11px;padding:3px 7px;">${etaDisplay}</span></td>
          <td><span class="threat-tag ${threatClass}" style="font-size:10px;padding:3px 8px;">${threatLabel}</span></td>
          <td><span class="impact-val" style="font-size:11.5px;color:#f1f5f9;font-weight:500;">${impactDesc}</span></td>
        </tr>`;
      }).join('');
    }

    // Modal Footer Statistics
    const modalStats = $('#modal-footer-stats');
    if(modalStats){
      const count = rows.length;
      const speed = imp.propagation_speed_km_h || 0;
      const area = imp.estimated_footprint_km2 || 0;
      modalStats.innerHTML = lang === 'ar' ? `
        <span>المراكز الحيوية المرصودة: <strong>${count}</strong></span>
        <span>سرعة انتشار الظاهرة: <strong>${speed} كم/س</strong></span>
        <span>مساحة الرقعة المتأثرة: <strong>${area.toLocaleString('en-US')} كم²</strong></span>
      ` : `
        <span>Tracked Settlements: <strong>${count}</strong></span>
        <span>Propagation Speed: <strong>${speed} km/h</strong></span>
        <span>Estimated Footprint: <strong>${area.toLocaleString('en-US')} km²</strong></span>
      `;
    }
  }
}
function setFrame(frame){if(!state.result)return;state.frame=Math.max(0,Math.min(60,frame));scene.setFrame(state.frame);$('#timeline').value=state.frame;const t=scene.time;$('#metric-time').textContent=clock(t);$('#time-label').textContent=`${clock(t)} / ${clock(state.result.time_s[60])}`;updateProbe();}
function updateProbe(){
  if(!state.probe||!state.result)return;const r=state.result,p=state.probe;const k=p.j*r.grid.nx+p.i;$('#probe-value').textContent=format(scene.values[k],r.preview?0:r.hazard==='dust'?1:3);$('#probe-units').textContent=r.units;
  $$('.station').forEach((el,i)=>{const pr=r.probes[i];el.querySelector('strong').textContent=`${format(scene.values[pr.j*r.grid.nx+pr.i],r.preview?0:r.hazard==='dust'?1:3)} ${r.units}`;el.classList.toggle('selected',p.name===pr.name);});drawChart();
}
function selectProbe(probe){state.probe=probe;scene.setProbe(probe);$('#probe-name').textContent=probe.name;const g=state.result.grid;$('#probe-coords').textContent=geoLabel(g.latitude_deg[probe.j],g.longitude_deg[probe.i]);updateProbe();}
function picked(point){
  if(!state.result||state.busy)return;
  if(point.globe){
    if(Math.abs(point.lat)>65){toast('Choose latitude between 65°S and 65°N.');return;}
    state.center={lat:+point.lat.toFixed(4),lon:+point.lon.toFixed(4)};
    syncCoordinates();
    $('#region-note').textContent='Coordinates selected. Run to load real terrain here.';
    markDirty();
    toast(`📍 ${geoLabel(state.center.lat,state.center.lon)} selected! Click Run to solve here.`);
    setTimeout(()=>{
      if(state.mode==='globe'){
        setView('local');
      }
    },900);
    return;
  }
  const g=state.result.grid,i=Math.max(0,Math.min(g.nx-1,Math.round((point.x+g.length_m/2)/(g.length_m/(g.nx-1))))),j=Math.max(0,Math.min(g.ny-1,Math.round((point.y+g.length_m/2)/(g.length_m/(g.ny-1)))));
  const isLand = state.result.hazard === 'dust' || state.result.hazard === 'tornado' || state.result.hazard === 'earthquake';
  if(!isLand && !state.result.preview && g.depth_m[j*g.nx+i] === 0){toast(t('choose_water_point')||'Choose a point on the water surface.');return;}
  selectProbe({name:'Selected point',i,j,x_m:g.x_m[i],y_m:g.y_m[j],series:state.result.frames.map(f=>f.values[j*g.nx+i])});
}
function drawChart(){
  const canvas=$('#chart'),rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2),w=rect.width,h=rect.height;if(!w||!state.probe)return;if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  const series=state.probe.series,lo=Math.min(0,...series),hi=Math.max(.001,...series),range=hi-lo,left=34,right=w-4,top=12,bottom=h-12;const X=i=>left+i/60*(right-left),Y=v=>bottom-(v-lo)/range*(bottom-top);
  c.font='8px Consolas,monospace';c.textAlign='right';for(let i=0;i<=2;i++){const v=lo+range*i/2,y=Y(v);c.strokeStyle='#2a404c';c.lineWidth=.6;c.beginPath();c.moveTo(left,y);c.lineTo(right,y);c.stroke();c.fillStyle='#67899c';c.fillText(format(v,Math.max(Math.abs(lo),hi)>100?0:2),left-5,y+3);}
  c.beginPath();series.forEach((v,i)=>{i?c.lineTo(X(i),Y(v)):c.moveTo(X(i),Y(v));});c.strokeStyle='#9be1ce';c.lineWidth=1.6;c.stroke();c.lineTo(right,bottom);c.lineTo(left,bottom);c.closePath();const grad=c.createLinearGradient(0,top,0,bottom);grad.addColorStop(0,'#82d9c528');grad.addColorStop(1,'#82d9c502');c.fillStyle=grad;c.fill();
  const a=Math.floor(state.frame),b=Math.min(60,a+1),v=series[a]+(series[b]-series[a])*(state.frame-a),x=X(state.frame);c.beginPath();c.moveTo(x,top);c.lineTo(x,bottom);c.strokeStyle='#89b5bd66';c.stroke();c.beginPath();c.arc(x,Y(v),3,0,Math.PI*2);c.fillStyle='#bff4df';c.fill();
}
function updateGain(){
  const value=Number($('#gain').value);
  updateGainLabel();
  if(scene?.result)scene.setGain(value);
}
function setView(mode){
  state.mode=mode;
  scene.setMode(mode);
  $('#local-btn').classList.toggle('selected',mode==='local');
  $('#globe-btn').classList.toggle('selected',mode==='globe');
  const pBtn = $('#pick-on-map-btn');
  const mBtn = $('#manual-input-btn');
  if(pBtn && mBtn){
    pBtn.classList.toggle('active', mode==='globe');
    mBtn.classList.toggle('active', mode==='local');
  }
  $('.exaggeration').hidden=mode==='globe'||!!state.result?.preview;
  $('.axis-info').hidden=mode==='globe';
  $('#scene-caption').textContent=mode==='local'?'Drag to orbit · Scroll to zoom · Click the surface to inspect':'NASA Earth imagery · Click to select coordinates, then Run';
}
function updatePlay(){$('#play-btn').textContent=state.playing?'Ⅱ':'▶';$('#play-btn').setAttribute('aria-label',state.playing?'Pause simulation':'Play simulation');}
function notes() {
  const r = state.result;
  if (!r) return;

  const ar = getLanguage() === 'ar';
  const p = r.provenance || {};

  const tr = (en, arabic) => ar ? arabic : en;

  // Section heading
  const section = (number, title) => `
    <h3 style="
      color:#a5ebd7;
      font-size:16px;
      margin-top:26px;
      padding-bottom:9px;
      border-bottom:1px solid #304653;">
      ${number} — ${title}
    </h3>`;

  // Equation and physical explanation
  const equation = (title, formula, description) => `
    <div style="
      background:#0b1821;
      border:1px solid #29404d;
      border-radius:8px;
      padding:15px;
      margin:12px 0;">
      <h4 style="color:#9bd9ec;font-size:14px;margin:0 0 10px;">
        ${title}
      </h4>
      <div dir="ltr" style="
        font-family:Cambria Math,Times New Roman,serif;
        font-size:18px;
        color:#f1f5f9;
        white-space:pre-wrap;
        overflow-wrap:anywhere;
        line-height:1.8;
        padding:12px;
        background:#08131b;
        border-radius:5px;">
        ${formula}
      </div>
      <p style="font-size:13px;line-height:1.8;margin-bottom:0;">
        ${description}
      </p>
    </div>`;

  // Parameter table
  const table = (rows, headers) => `
    <div style="overflow-x:auto;margin:12px 0;">
      <table style="
        width:100%;
        border-collapse:collapse;
        font-size:12px;
        line-height:1.7;">
        <thead>
          <tr>
            ${headers.map(h => `
              <th style="
                background:#1b3442;
                color:#a5ebd7;
                padding:10px;
                border:1px solid #304653;
                text-align:start;">
                ${h}
              </th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map((row,i) => `
            <tr style="background:${i%2 ? '#10212b' : '#142832'};">
              ${row.map(cell => `
                <td style="
                  padding:10px;
                  border:1px solid #304653;
                  color:#dce8ed;">
                  ${cell}
                </td>`).join('')}
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

  const parameters = rows => table(rows, [
    tr('Symbol','الرمز'),
    tr('Unit','الوحدة'),
    tr('Physical meaning','المعنى الفيزيائي')
  ]);

  const paragraph = text => `
    <p style="font-size:13px;line-height:1.9;">
      ${text}
    </p>`;

  const overview = text =>
    section('01',tr('Model Overview','نبذة عن النموذج')) +
    paragraph(text);

  const equationsTitle =
    section('02',tr('Governing Equations','المعادلات الفيزيائية'));

  const parametersTitle =
    section('03',tr('Physical Parameters','المتغيرات الفيزيائية'));

  // ==========================================
  // TSUNAMI MODEL
  // ==========================================

  const tsunami =

    overview(tr(
      'The tsunami model calculates ocean wave propagation over real bathymetry using depth-averaged shallow-water equations. The initial disturbance may be generated from an earthquake-related seafloor deformation.',
      'يحسب نموذج التسونامي انتشار الأمواج فوق تضاريس قاع المحيط الحقيقية باستخدام معادلات المياه الضحلة. ويمكن توليد الاضطراب الأولي نتيجة تشوه قاع البحر المرتبط بالزلزال.'
    )) +

    equationsTitle +

    equation(
      tr('Continuity Equation','معادلة حفظ الكتلة'),
      '∂η/∂t = −∂(Hu)/∂x − ∂(Hv)/∂y',
      tr(
        'Describes changes in sea-surface elevation caused by horizontal water transport.',
        'تصف تغير ارتفاع سطح الماء نتيجة انتقال المياه في الاتجاهات الأفقية.'
      )
    ) +

    equation(
      tr('Momentum Equations','معادلات حفظ الزخم'),
      '∂u/∂t = −g ∂η/∂x\n∂v/∂t = −g ∂η/∂y',
      tr(
        'Describe water acceleration caused by gradients in sea-surface elevation in the linear model.',
        'تصف تسارع المياه الناتج عن اختلاف ارتفاع سطح الماء في النموذج الخطي.'
      )
    ) +

    equation(
      tr('Wave Propagation Speed','سرعة انتشار الموجة'),
      'c = √(gH)',
      tr(
        'Tsunami waves travel faster in deeper water and slow down near shallow coastal regions.',
        'تنتشر موجات التسونامي بسرعة أكبر في المياه العميقة وتتباطأ بالقرب من المناطق الساحلية الضحلة.'
      )
    ) +

    equation(
      tr("Green's Law",'قانون غرين'),
      'A ∝ H⁻¹⁄⁴',
      tr(
        'Describes approximate wave amplification as water depth decreases under ideal shoaling conditions.',
        'يصف الزيادة التقريبية في سعة الموجة عند انخفاض عمق المياه في ظروف مثالية.'
      )
    ) +

    equation(
      tr('Numerical Stability — CFL','شرط الاستقرار العددي'),
      'Δt ≤ 0.68 / [cₘₐₓ √(1/Δx² + 1/Δy²)]',
      tr(
        'Restricts the numerical time step to maintain stability of the water solver.',
        'يحدد الحد الأعلى للخطوة الزمنية للحفاظ على استقرار الحل العددي.'
      )
    ) +

    parametersTitle +

    parameters([
      ['η','m',tr('Sea-surface displacement','إزاحة سطح الماء')],
      ['H','m',tr('Still-water depth','عمق المياه الساكنة')],
      ['u, v','m/s',tr('Horizontal water velocity','مركبات سرعة المياه')],
      ['g','m/s²',tr('Gravitational acceleration (9.81)','تسارع الجاذبية (9.81)')],
      ['c','m/s',tr('Wave propagation speed','سرعة انتشار الموجة')],
      ['A','m',tr('Wave amplitude','سعة الموجة')],
      ['Δt','s',tr('Numerical time step','الخطوة الزمنية')],
      ['Δx, Δy','m',tr('Spatial grid spacing','المسافة بين نقاط الشبكة')]
    ]) +

    section('04',tr('Numerical Method & Source','الطريقة العددية ومصدر الموجة')) +

    paragraph(tr(
      'The linear shallow-water solver uses an Arakawa C-grid with CFL-controlled time stepping. Earthquake-generated scenarios may use an Okada-based seafloor deformation source. Other scenarios may use a prescribed initial disturbance.',
      'يستخدم الحل الخطي شبكة Arakawa C-grid مع ضبط الخطوة الزمنية وفق شرط CFL. وقد تستخدم السيناريوهات الزلزالية مصدر تشوه لقاع البحر مبنيًا على نموذج Okada، بينما تستخدم سيناريوهات أخرى اضطرابًا أوليًا مفترضًا.'
    )) +

    section('05',tr('Model Limitations','حدود النموذج')) +

    paragraph(tr(
      'The model is depth-averaged. The 3D surface is a visualization of the calculated elevation. Overland inundation and detailed coastal run-up are not resolved.',
      'يعتمد النموذج على متوسط التدفق عبر العمق. ويمثل السطح ثلاثي الأبعاد الارتفاع المحسوب بصريًا، ولا يحسب الغمر البري أو صعود المياه على اليابسة بالتفصيل.'
    ));

  // ==========================================
  // DUST STORM MODEL
  // ==========================================

  const dust =

    overview(tr(
      'A three-dimensional analytical model describes mineral dust transport through wind advection, turbulent diffusion, gravitational settling and dry deposition.',
      'نموذج تحليلي ثلاثي الأبعاد يصف انتقال الغبار المعدني بفعل الرياح والانتشار المضطرب والترسيب بالجاذبية والترسيب الجاف.'
    )) +

    equationsTitle +

    equation(
      tr('Advection–Diffusion–Settling','معادلة النقل والانتشار والترسيب'),
      '∂C/∂t + U∂C/∂x + V∂C/∂y − vₛ∂C/∂z\n= Kₕ(∂²C/∂x² + ∂²C/∂y²)\n+ Kz∂²C/∂z² − λC',
      tr(
        'Wind transports the dust cloud, turbulence spreads it, gravity moves particles downward, and removal processes reduce airborne mass.',
        'تنقل الرياح سحابة الغبار، ويؤدي الاضطراب إلى انتشارها، بينما تسحب الجاذبية الجسيمات نحو الأسفل وتقلل عمليات الإزالة كتلة الغبار المعلق.'
      )
    ) +

    equation(
      tr('Gaussian Cloud Expansion','تمدد سحابة الغبار'),
      'σx = √(8000² + 2Kₕt)\nσy = √(5000² + 2Kₕt)\nσz = √(450² + 2Kzt)\nKz = 0.02 Kₕ',
      tr(
        'The Gaussian cloud expands over time. Vertical diffusivity is set to 2% of horizontal diffusivity.',
        'تتمدد سحابة الغبار الغاوسية مع الزمن، ويُضبط معامل الانتشار الرأسي عند 2% من معامل الانتشار الأفقي.'
      )
    ) +

    equation(
      tr('Stokes Settling Velocity','سرعة الترسيب وفق قانون ستوكس'),
      'vₛ = ρₚ g dₚ² C꜀ / (18μₐᵢᵣ)',
      tr(
        'Estimates gravitational settling of spherical dust particles. Larger particles generally settle faster within the Stokes approximation.',
        'تقدر سرعة سقوط جسيمات الغبار الكروية بفعل الجاذبية. وتترسب الجسيمات الأكبر بسرعة أعلى ضمن تقريب ستوكس.'
      )
    ) +

    equation(
      tr('Vertical Cloud Position','ارتفاع مركز سحابة الغبار'),
      'z꜀(t) = max(30, z₀ − vₛt)',
      tr(
        'The cloud center descends with time, with a prescribed minimum height of 30 metres.',
        'ينخفض مركز سحابة الغبار مع الزمن، مع فرض حد أدنى للارتفاع يبلغ 30 مترًا.'
      )
    ) +

    equation(
      tr('Friction Velocity','سرعة الاحتكاك'),
      'u* = κU₁₀ / ln(10/zᵣ)\nu* threshold = 0.28 m/s',
      tr(
        'Estimates surface shear. The model uses a friction-velocity threshold of 0.28 m/s to diagnose active saltation.',
        'تقدر تأثير الاحتكاك السطحي، ويستخدم النموذج قيمة حدية تبلغ 0.28 م/ث لتحديد نشاط حركة حبيبات الرمل القفزية.'
      )
    ) +

    equation(
      tr('Dry Deposition','الترسيب الجاف'),
      'v_d = vₛ + 1/(rₐ + r_b)',
      tr(
        'Combines gravitational settling with aerodynamic and quasi-laminar surface resistances.',
        'تجمع بين الترسيب بالجاذبية وتأثير مقاومة الهواء ومقاومة الطبقة القريبة من السطح.'
      )
    ) +

    equation(
      tr('Airborne Mass Removal','تناقص كتلة الغبار المعلق'),
      'λdep = max(0, v_d − vₛ) / 1500\nλtotal = λh/3600 + λdep\nM(t) = M₀ exp(−λtotal t)',
      tr(
        'Airborne mass decreases exponentially. The deposition loss excludes the settling contribution already represented by the descending cloud center.',
        'تتناقص كتلة الغبار المعلق أسيًا، ويستبعد معدل فقد الكتلة مساهمة الترسيب بالجاذبية الممثلة مسبقًا بانخفاض مركز السحابة.'
      )
    ) +

    parametersTitle +

    parameters([
      ['C','kg/m³',tr('Dust mass concentration; display may use µg/m³','التركيز الكتلي للغبار؛ قد يعرض بوحدة ميكروغرام/م³')],
      ['U, V','m/s',tr('Horizontal wind components','مركبات سرعة الرياح الأفقية')],
      ['Kₕ','m²/s',tr('Horizontal turbulent diffusivity','معامل الانتشار الأفقي')],
      ['Kz','m²/s',tr('Vertical turbulent diffusivity','معامل الانتشار الرأسي')],
      ['σx, σy, σz','m',tr('Gaussian cloud widths','أبعاد انتشار السحابة الغاوسية')],
      ['vₛ','m/s',tr('Gravitational settling velocity','سرعة الترسيب بالجاذبية')],
      ['v_d','m/s',tr('Total dry deposition velocity','سرعة الترسيب الجاف الكلية')],
      ['dₚ','m',tr('Particle diameter in the equation','قطر جسيم الغبار في المعادلة')],
      ['ρₚ','kg/m³',tr('Particle density','كثافة الجسيمات')],
      ['μₐᵢᵣ','Pa·s',tr('Dynamic viscosity of air','اللزوجة الديناميكية للهواء')],
      ['C꜀','—',tr('Cunningham slip correction','معامل تصحيح الانزلاق')],
      ['κ','—',tr('Von Kármán constant','ثابت فون كارمان')],
      ['zᵣ','m',tr('Surface roughness length','طول خشونة السطح')],
      ['z₀','m',tr('Initial cloud-center height','الارتفاع الأولي لمركز السحابة')],
      ['u*','m/s',tr('Friction velocity','سرعة الاحتكاك')],
      ['rₐ, r_b','s/m',tr('Deposition resistances','مقاومات الترسيب')],
      ['λh','h⁻¹',tr('Bulk removal rate','معدل الإزالة العام')],
      ['λtotal','s⁻¹',tr('Combined removal rate','معدل الإزالة الكلي')],
      ['M₀, M(t)','kg',tr('Initial and remaining airborne mass','كتلة الغبار الأولية والمتبقية')]
    ]) +

    section('04',tr('Computational Method','الطريقة الحسابية')) +

    paragraph(tr(
      'The concentration field is evaluated analytically using a moving three-dimensional Gaussian distribution. A reflected image source represents the ground boundary. Settling and deposition are included through cloud-center displacement and mass decay.',
      'يُحسب مجال التركيز تحليليًا باستخدام توزيع غاوسي متحرك ثلاثي الأبعاد، مع مصدر انعكاسي لتمثيل حدود سطح الأرض. ويُمثل الترسيب من خلال انخفاض مركز السحابة وتناقص كتلتها.'
    )) +

    section('05',tr('Model Limitations','حدود النموذج')) +

    paragraph(tr(
      'The model assumes prescribed wind and diffusivity. It does not resolve full atmospheric turbulence, precipitation scavenging or terrain-induced wind circulation.',
      'يفترض النموذج رياحًا ومعاملات انتشار محددة، ولا يحل الاضطرابات الجوية الكاملة أو إزالة الغبار بالأمطار أو تغير حركة الرياح بسبب التضاريس.'
    ));

  // ==========================================
  // TROPICAL CYCLONE MODEL
  // ==========================================

  const cyclone =

    overview(tr(
      'The tropical cyclone model couples a prescribed Holland atmospheric vortex to the shallow-water ocean response through wind stress and atmospheric pressure gradients.',
      'يربط نموذج الإعصار المداري دوامة جوية مبنية على نموذج Holland باستجابة مياه المحيط من خلال إجهاد الرياح وتدرج الضغط الجوي.'
    )) +

    equationsTitle +

    equation(
      tr('Coriolis Parameter','معامل كوريوليس'),
      'f = 2Ω sin(φ)',
      tr(
        'Represents the effect of Earth rotation at the selected latitude.',
        'يمثل تأثير دوران الأرض عند خط العرض المحدد.'
      )
    ) +

    equation(
      tr('Central Pressure Deficit','انخفاض الضغط المركزي'),
      'Δp = ρₐᵢᵣ e [Vₘₐₓ² + |f|RₘₐₓVₘₐₓ] / B\np꜀ = pₐₘᵦ − Δp',
      tr(
        'Relates the pressure deficit to maximum wind speed, radius and Coriolis acceleration. The Holland vortex uses B = 1.35.',
        'تربط انخفاض الضغط بأقصى سرعة للرياح ونصف القطر وتأثير كوريوليس. ويستخدم نموذج Holland قيمة B تساوي 1.35.'
      )
    ) +

    equation(
      tr('Holland Pressure Profile','توزيع الضغط وفق نموذج هولاند'),
      'p(r) = p꜀ + Δp exp[−(Rₘₐₓ/r)ᴮ]',
      tr(
        'Atmospheric pressure increases outward from the low-pressure cyclone center.',
        'يزداد الضغط الجوي تدريجيًا بالابتعاد عن مركز الإعصار منخفض الضغط.'
      )
    ) +

    equation(
      tr('Gradient Wind Balance','اتزان الرياح المتدرجة'),
      'q = Rₘₐₓ/r\nVg = √[(fr/2)² + (BΔp/ρₐᵢᵣ)qᴮ exp(−qᴮ)] − |f|r/2',
      tr(
        'Calculates rotational wind speed from pressure-gradient, centrifugal and Coriolis effects.',
        'تحسب سرعة الرياح الدورانية اعتمادًا على تدرج الضغط وتأثير الطرد المركزي وكوريوليس.'
      )
    ) +

    equation(
      tr('Dynamic Drag Coefficient','معامل السحب الديناميكي'),
      'Cd = clip[(0.8 + 0.065|W|) × 10⁻³,\n0.0010, 0.0025]',
      tr(
        'Controls momentum transfer from the atmosphere to the ocean surface. The coefficient is bounded at both low and high wind speeds.',
        'يتحكم في انتقال الزخم من الغلاف الجوي إلى سطح المحيط، مع فرض حد أدنى وحد أعلى للمعامل.'
      )
    ) +

    equation(
      tr('Wind Stress','إجهاد الرياح'),
      'τ = ρₐᵢᵣ Cd |W|W',
      tr(
        'Represents the force per unit area exerted by atmospheric wind on the ocean surface.',
        'يمثل القوة المؤثرة من الرياح على وحدة المساحة من سطح المحيط.'
      )
    ) +

    equation(
      tr('Ocean Surge Forcing','القوى المسببة لارتفاع مياه المحيط'),
      'a = τ/(ρwater H) − ∇pₐₜₘ/ρwater',
      tr(
        'Wind stress and atmospheric pressure gradients accelerate the water and generate storm surge.',
        'يؤدي إجهاد الرياح وتدرج الضغط الجوي إلى تسارع المياه وتوليد ارتفاع مياه العاصفة.'
      )
    ) +

    parametersTitle +

    parameters([
      ['Vₘₐₓ','m/s',tr('Maximum wind speed','أقصى سرعة للرياح')],
      ['Rₘₐₓ','m',tr('Radius of maximum wind','نصف قطر أقصى رياح')],
      ['r','m',tr('Distance from cyclone center','المسافة من مركز الإعصار')],
      ['B','—',tr('Holland shape parameter','معامل شكل نموذج هولاند')],
      ['p꜀','Pa',tr('Central pressure','الضغط المركزي')],
      ['pₐₘᵦ','Pa',tr('Ambient pressure','الضغط المحيط')],
      ['Δp','Pa',tr('Central pressure deficit','مقدار انخفاض الضغط')],
      ['ρₐᵢᵣ','kg/m³',tr('Air density','كثافة الهواء')],
      ['ρwater','kg/m³',tr('Water density','كثافة المياه')],
      ['f','s⁻¹',tr('Coriolis parameter','معامل كوريوليس')],
      ['Ω','rad/s',tr('Earth angular velocity','السرعة الزاوية للأرض')],
      ['φ','°',tr('Latitude','خط العرض')],
      ['Cd','—',tr('Surface drag coefficient','معامل السحب السطحي')],
      ['W','m/s',tr('Wind velocity vector','متجه سرعة الرياح')],
      ['τ','Pa',tr('Wind stress','إجهاد الرياح')],
      ['H','m',tr('Water depth','عمق المياه')],
      ['a','m/s²',tr('Ocean forcing acceleration','تسارع مياه المحيط')]
    ]) +

    section('04',tr('Computational Method','الطريقة الحسابية')) +

    paragraph(tr(
      'The parametric atmospheric vortex supplies time-dependent wind and pressure fields to the numerical shallow-water solver over real bathymetry.',
      'تزود الدوامة الجوية البارامترية محلل معادلات المياه الضحلة بمجالات الرياح والضغط المتغيرة مع الزمن فوق تضاريس قاع المحيط الحقيقية.'
    )) +

    section('05',tr('Model Limitations','حدود النموذج')) +

    paragraph(tr(
      'Cyclone formation and intensification are not predicted. The atmospheric spiral is a visual representation rather than a fully resolved 3D atmospheric simulation.',
      'لا يتنبأ النموذج بتكون الإعصار أو تطور شدته، كما أن الشكل الحلزوني الجوي تمثيل بصري وليس محاكاة كاملة للغلاف الجوي ثلاثي الأبعاد.'
    ));

  // ==========================================
  // TORNADO MODEL
  // ==========================================

  const tornado =

    overview(tr(
      'A moving parametric vortex represents rotational wind, radial inflow, vertical updraft and the resulting ground-level wind footprint.',
      'تمثل الدوامة البارامترية المتحركة الرياح الدورانية والتدفق الشعاعي نحو المركز والتيارات الصاعدة ونطاق الرياح عند سطح الأرض.'
    )) +

    equationsTitle +

    equation(
      tr('Tangential Wind Velocity','سرعة الرياح المماسية'),
      'q = r/R꜀\nVθ = Vₘₐₓ q exp[0.5(1 − q²)]',
      tr(
        'Wind speed increases toward the core radius and decreases outside it.',
        'تزداد سرعة الرياح حتى نصف قطر قلب الدوامة ثم تنخفض خارجه.'
      )
    ) +

    equation(
      tr('Radial Inflow','التدفق الشعاعي الداخلي'),
      'Vr = −0.35 Vθ exp(−q)',
      tr(
        'Represents air flowing inward toward the tornado center.',
        'يمثل تدفق الهواء نحو مركز الإعصار القمعي.'
      )
    ) +

    equation(
      tr('Cyclostrophic Pressure Profile','توزيع الضغط وفق الاتزان الدوراني'),
      'dp/dr = ρVθ²/r\nΔp(r) = −0.5ρVₘₐₓ² exp(1 − q²)',
      tr(
        'The rotating wind field produces a pressure deficit near the vortex center.',
        'ينتج عن مجال الرياح الدورانية انخفاض في الضغط بالقرب من مركز الدوامة.'
      )
    ) +

    equation(
      tr('Vertical Updraft','التيار الهوائي الصاعد'),
      'w(r) = 0.65 Vₘₐₓ q exp(−0.5q²)',
      tr(
        'Describes the prescribed upward air velocity within the vortex.',
        'تصف السرعة الرأسية الصاعدة المفترضة للهواء داخل الدوامة.'
      )
    ) +

    equation(
      tr('Total Horizontal Wind','الرياح الأفقية الكلية'),
      'Vtotal = Vrotation + Vinflow + Vtranslation\n|Vtotal| = √(u² + v²)',
      tr(
        'The resulting ground-level wind combines rotation, radial inflow and forward motion.',
        'تنتج الرياح عند سطح الأرض من الجمع المتجهي بين الدوران والتدفق الداخلي وحركة الإعصار الانتقالية.'
      )
    ) +

    parametersTitle +

    parameters([
      ['Vₘₐₓ','m/s',tr('Maximum rotational wind speed','أقصى سرعة رياح دورانية')],
      ['R꜀','m',tr('Vortex core radius','نصف قطر قلب الدوامة')],
      ['r','m',tr('Radial distance','المسافة الشعاعية')],
      ['q','—',tr('Normalized radial distance','المسافة الشعاعية المعيارية')],
      ['Vθ','m/s',tr('Tangential velocity','السرعة المماسية')],
      ['Vr','m/s',tr('Radial inflow velocity','سرعة التدفق الشعاعي')],
      ['w','m/s',tr('Vertical updraft velocity','سرعة التيار الصاعد')],
      ['ρ','kg/m³',tr('Air density','كثافة الهواء')],
      ['Δp','Pa',tr('Pressure perturbation','اضطراب الضغط')],
      ['Vtranslation','m/s',tr('Forward translation velocity','سرعة تقدم الإعصار')],
      ['u, v','m/s',tr('Horizontal wind components','مركبات الرياح الأفقية')]
    ]) +

    section('04',tr('Computational Method','الطريقة الحسابية')) +

    paragraph(tr(
      'The prescribed vortex equations are evaluated across the spatial grid at each output time. The moving wind field produces an estimated wind-exposure footprint.',
      'تُقيّم معادلات الدوامة المفترضة على الشبكة المكانية عند كل زمن إخراج، ويحدد مجال الرياح المتحرك نطاق التعرض التقديري للرياح.'
    )) +

    section('05',tr('Model Limitations','حدود النموذج')) +

    paragraph(tr(
      'The model does not solve tornado formation or full atmospheric fluid dynamics. EF categories inferred from simulated wind speeds are indicative and are not official damage-survey ratings.',
      'لا يحل النموذج آلية تكون الإعصار أو ديناميكا الموائع الجوية الكاملة. وتصنيفات EF المستنتجة من سرعات الرياح المحسوبة تقديرية وليست تصنيفات رسمية مبنية على مسح الأضرار.'
    ));

  // ==========================================
  // EARTHQUAKE MODEL
  // ==========================================

  const earthquake =

    overview(tr(
      'The earthquake model combines empirical seismic source scaling, a kinematic Ricker wavelet and the BSSA14 ground-motion prediction equation.',
      'يجمع نموذج الزلازل بين العلاقات التجريبية لمصدر الزلزال ونبضة Ricker الحركية ومعادلة التنبؤ بالحركة الأرضية BSSA14.'
    )) +

    equationsTitle +

    equation(
      tr('Seismic Moment','العزم الزلزالي'),
      'M₀ = 10^(1.5Mw + 9.05)',
      tr(
        'Relates moment magnitude to the physical size of the earthquake source.',
        'تربط مقدار العزم الزلزالي بالحجم الفيزيائي لمصدر الزلزال.'
      )
    ) +

    equation(
      tr('Radiated Seismic Energy','الطاقة الزلزالية المنبعثة'),
      'Eₛ = 10^(4.8 + 1.5Mw)',
      tr(
        'Estimates the energy radiated by the earthquake in joules.',
        'تقدر الطاقة المنبعثة من الزلزال بوحدة الجول.'
      )
    ) +

    equation(
      tr('Fault Rupture Dimensions','أبعاد تمزق الصدع'),
      'L = max(0.5, 10^(0.59Mw − 2.44))\nW = max(0.5, 10^(0.32Mw − 1.01))',
      tr(
        'Empirical magnitude-dependent relations estimate rupture length and width in kilometres.',
        'تقدر العلاقات التجريبية المعتمدة على مقدار الزلزال طول وعرض تمزق الصدع بالكيلومتر.'
      )
    ) +

    equation(
      tr('Average Fault Slip','متوسط انزلاق الصدع'),
      'D = M₀/(μA)\nA = (1000L)(1000W)',
      tr(
        'Estimates average fault displacement using seismic moment, rigidity and rupture area.',
        'تقدر متوسط إزاحة الصدع باستخدام العزم الزلزالي ومعامل القص ومساحة التمزق.'
      )
    ) +

    equation(
      tr('Hypocentral Distance and Arrival','المسافة البؤرية وزمن الوصول'),
      'r = max(100, √(x² + y²))\nRh = √(r² + h²)\ntP = Rh/vP\ntS = Rh/vS\ntR = Rh/vR',
      tr(
        'Estimates wave arrival times from the source distance and the corresponding seismic wave velocities.',
        'تقدر أزمنة وصول الموجات اعتمادًا على المسافة من المصدر وسرعة كل نوع من الموجات الزلزالية.'
      )
    ) +

    equation(
      tr('Source Amplitude and Frequency','سعة المصدر وتردده'),
      'A₀ = 0.008 × 10^[0.5(Mw − 5)]\nf₀ = clip[1.8/(1 + 0.3(Mw − 5)), 0.2, 3.5]',
      tr(
        'Larger magnitudes increase the prescribed displacement amplitude and generally reduce the dominant frequency.',
        'تؤدي زيادة مقدار الزلزال إلى زيادة سعة الإزاحة المفترضة وانخفاض التردد السائد بصورة عامة.'
      )
    ) +

    equation(
      tr('Ricker Wavelet','نبضة ريكر'),
      'ξ = πf₀(t − tR)\nRicker(ξ) = (1 − 2ξ²) exp(−ξ²)',
      tr(
        'Represents a localized seismic pulse centered around the Rayleigh wave arrival time.',
        'تمثل نبضة زلزالية متمركزة حول زمن وصول موجة رايلي.'
      )
    ) +

    equation(
      tr('Vertical Ground Displacement','الإزاحة الرأسية للأرض'),
      'uz = A₀ Fθ √(10000/r)\n× exp[−πf₀r/(QvR)] × Ricker(ξ)\nFθ = 0.35 + 0.65|sin(2θ)|',
      tr(
        'Combines source amplitude, directional radiation, geometric spreading, anelastic attenuation and the Ricker pulse.',
        'تجمع بين سعة المصدر ونمط الإشعاع الاتجاهي والانتشار الهندسي والتوهين غير المرن ونبضة ريكر.'
      )
    ) +

    equation(
      tr('BSSA14 Ground-Motion Prediction','معادلة التنبؤ بالحركة الأرضية BSSA14'),
      'ln(Y) = FE + FP + FS\nR = √(Rjb² + h₀²)\nFP = [c₁ + c₂(Mw − 4.5)]ln(R) + c₃(R − 1)',
      tr(
        'The Boore et al. (2014) model estimates median PGA and PGV using magnitude, distance to the projected rupture and site conditions. The simulation uses a reference-rock Vs30 of 760 m/s.',
        'يقدر نموذج Boore وزملائه (2014) القيم الوسيطة لتسارع الأرض وسرعتها اعتمادًا على مقدار الزلزال والمسافة إلى إسقاط الصدع وظروف الموقع. وتستخدم المحاكاة قيمة مرجعية للصخور Vs30 تساوي 760 م/ث.'
      )
    ) +

    equation(
      tr('BSSA14 Magnitude Scaling','اعتماد BSSA14 على مقدار الزلزال'),
      'ΔM = Mw − Mh\nFE = e₁ + e₄ΔM + e₅ΔM²   (ΔM ≤ 0)\nFE = e₁ + e₆ΔM            (ΔM > 0)',
      tr(
        'The magnitude contribution changes across a hinge magnitude. Coefficients differ between PGA and PGV.',
        'تتغير مساهمة مقدار الزلزال عند قيمة فاصلة محددة، وتختلف المعاملات بين تسارع الأرض وسرعتها.'
      )
    ) +

    parametersTitle +

    parameters([
      ['Mw','—',tr('Moment magnitude','مقدار العزم الزلزالي')],
      ['M₀','N·m',tr('Seismic moment','العزم الزلزالي')],
      ['Eₛ','J',tr('Radiated seismic energy','الطاقة الزلزالية المنبعثة')],
      ['L, W','km',tr('Rupture length and width','طول وعرض تمزق الصدع')],
      ['A','m²',tr('Rupture area','مساحة التمزق')],
      ['D','m',tr('Average fault slip','متوسط انزلاق الصدع')],
      ['μ','Pa',tr('Shear modulus','معامل القص')],
      ['h','m',tr('Focal depth','العمق البؤري')],
      ['r','m',tr('Epicentral distance with numerical floor','المسافة السطحية مع حد عددي أدنى')],
      ['Rh','m',tr('Hypocentral distance','المسافة البؤرية')],
      ['vS','m/s',tr('S-wave velocity (3500)','سرعة موجات S')],
      ['vR','m/s',tr('Rayleigh wave velocity (3150)','سرعة موجات رايلي')],
      ['f₀','Hz',tr('Dominant frequency','التردد السائد')],
      ['Q','—',tr('Attenuation quality factor','معامل جودة التوهين')],
      ['A₀','m',tr('Reference displacement amplitude','سعة الإزاحة المرجعية')],
      ['uz','m',tr('Vertical ground displacement','الإزاحة الرأسية للأرض')],
      ['θ','rad',tr('Angle relative to fault strike','الزاوية بالنسبة لاتجاه الصدع')],
      ['Rjb','km',tr('Distance to projected rupture','المسافة إلى الإسقاط السطحي للصدع')],
      ['Vs30','m/s',tr('Reference near-surface shear velocity','سرعة موجات القص المرجعية قرب السطح')],
      ['PGA','g',tr('Peak ground acceleration','أقصى تسارع أرضي')],
      ['PGV','cm/s',tr('Peak ground velocity','أقصى سرعة أرضية')],
      ['FE, FP, FS','—',tr('Magnitude, path and site terms','حدود المصدر والمسار والموقع')],
      ['eᵢ, cᵢ, Mh, h₀','—',tr('Empirical BSSA14 coefficients; units depend on term','معاملات BSSA14 التجريبية وتختلف وحداتها حسب الحد')]
    ]) +

    section('04',tr('Computational Method','الطريقة الحسابية')) +

    paragraph(tr(
      'The seismic displacement field is evaluated analytically at each grid point and output time. PGA is calculated separately using the BSSA14 median ground-motion relation and an approximate projected fault segment.',
      'يُحسب مجال الإزاحة الزلزالية تحليليًا عند كل نقطة في الشبكة وكل زمن إخراج. ويُحسب أقصى تسارع أرضي بصورة منفصلة باستخدام علاقة BSSA14 وإسقاط تقريبي لامتداد الصدع.'
    )) +

    section('05',tr('Model Limitations','حدود النموذج')) +

    paragraph(tr(
      'The model is kinematic rather than a full elastodynamic solver. BSSA14 is intended for active shallow crustal earthquakes. Local soil variation, basin effects and prediction uncertainty are not resolved in the reference-rock calculation. MMI estimates are indicative.',
      'النموذج حركي وليس حلًا كاملًا لمعادلات الديناميكا المرنة. ويخصص نموذج BSSA14 للزلازل القشرية الضحلة النشطة. ولا يحسب اختلاف التربة المحلية وتأثير الأحواض وعدم اليقين في التنبؤ ضمن الحساب المرجعي للصخور. كما أن تقديرات MMI استرشادية.'
    ));

  // ==========================================
  // SELECT ACTIVE HAZARD
  // ==========================================

  const models = {
    tsunami,
    dust,
    cyclone,
    tornado,
    earthquake
  };

  const model = models[r.hazard] || paragraph(tr(
    'Terrain preview only. No hazard calculation was performed.',
    'معاينة التضاريس فقط، دون إجراء حسابات للمحاكاة.'
  ));

  // ==========================================
  // SIMULATION INPUT PARAMETERS
  // ==========================================

  const effects = {
    mw: tr(
      'Controls earthquake source magnitude.',
      'يتحكم في مقدار مصدر الزلزال.'
    ),
    amplitude_m: tr(
      'Controls the prescribed initial disturbance.',
      'يحدد سعة الاضطراب الأولي المفترض.'
    ),
    wind_m_s: tr(
      'Controls wind transport or vortex intensity.',
      'يتحكم في انتقال الغبار أو شدة الدوامة.'
    ),
    direction_deg: tr(
      'Controls the direction of dust transport.',
      'يحدد اتجاه انتقال الغبار.'
    ),
    diffusivity_m2_s: tr(
      'Controls the spreading of the dust cloud.',
      'يتحكم في مدى انتشار سحابة الغبار.'
    ),
    mass_kg: tr(
      'Controls the initial airborne dust mass.',
      'يحدد كتلة الغبار المعلق الأولية.'
    ),
    particle_um: tr(
      'Affects gravitational settling and deposition.',
      'يؤثر على الترسيب بالجاذبية والترسيب الجاف.'
    ),
    removal_h: tr(
      'Controls bulk airborne mass decay.',
      'يتحكم في معدل تناقص كتلة الغبار المعلق.'
    ),
    radius_km: tr(
      'Controls the cyclone wind-field scale.',
      'يتحكم في الحجم المكاني لمجال رياح الإعصار.'
    ),
    core_radius_m: tr(
      'Controls the tornado vortex size.',
      'يتحكم في حجم قلب الإعصار القمعي.'
    ),
    forward_speed_m_s: tr(
      'Controls vortex translation speed.',
      'يتحكم في سرعة تقدم الدوامة.'
    ),
    heading_deg: tr(
      'Controls the tornado track direction.',
      'يحدد اتجاه مسار الإعصار القمعي.'
    ),
    focal_depth_km: tr(
      'Affects hypocentral distance and wave arrival.',
      'يؤثر على المسافة البؤرية وزمن وصول الموجات.'
    ),
    fault_strike_deg: tr(
      'Controls fault orientation and radiation pattern.',
      'يحدد اتجاه الصدع ونمط الإشعاع الزلزالي.'
    ),
    duration_min: tr(
      'Controls the simulated time interval.',
      'يحدد الفترة الزمنية للمحاكاة.'
    )
  };

  const inputRows = (fields[r.hazard] || []).map(
    ([key,label,unit,min,max]) => [
      getParamLabel(key,label),
      unit,
      defaults?.[r.hazard]?.[key] ?? '—',
      r.parameters?.[key] ?? '—',
      `${min} – ${max}`,
      effects[key] || '—'
    ]
  );

  const inputHtml = inputRows.length ?
    section('06',tr('Simulation Controls','متغيرات التحكم بالمحاكاة')) +
    paragraph(tr(
      'The current values below correspond to the completed simulation, not unapplied changes in the controls.',
      'تمثل القيم الحالية أدناه إعدادات المحاكاة المنفذة، وليس التعديلات التي لم يتم تطبيقها بعد.'
    )) +
    table(inputRows,[
      tr('Parameter','المتغير'),
      tr('Unit','الوحدة'),
      tr('Default','الافتراضي'),
      tr('Current','الحالي'),
      tr('Range','النطاق'),
      tr('Effect','التأثير')
    ]) : '';

  // ==========================================
  // HISTORICAL BENCHMARK
  // ==========================================

  const bm = p.matched_benchmark;

  const benchmarkHtml = bm ?
    section('07',tr('Historical Benchmark','الحدث التاريخي المرجعي')) +
    paragraph(`
      <strong>${bm.name || ''}</strong><br>
      ${tr('Agency Catalog ID','معرف الحدث')}:
      ${bm.agency_event_id || '—'}<br>
      ${tr('Origin Time','وقت الحدث')}:
      ${bm.date_utc || '—'}<br>
      <em>${bm.doi_citation || ''}</em>
    `) : '';

  // ==========================================
  // REPRODUCIBILITY AND ASSUMPTIONS
  // ==========================================

  const assumptionsHtml =
    section('08',tr('Reproducibility & Display','قابلية إعادة الإنتاج والعرض')) +

    paragraph(p.geographic_note || '') +

    paragraph(tr(
      'The geographic terrain is based on real elevation data. A three-dimensional visualization does not necessarily imply that the governing equations are solved in three dimensions.',
      'تعتمد التضاريس الجغرافية على بيانات ارتفاعات حقيقية. ولا يعني العرض ثلاثي الأبعاد بالضرورة أن المعادلات الفيزيائية تُحل في ثلاثة أبعاد.'
    )) +

    `<ul style="font-size:12px;line-height:1.9;">
      ${(p.assumptions || []).map(a => `<li>${a}</li>`).join('')}
    </ul>`;

  // ==========================================
  // SCIENTIFIC REFERENCES
  // ==========================================

  const references = {
    tsunami: [
      'Okada, Y. (1985). Surface deformation due to shear and tensile faults in a half-space.',
      'Linear shallow-water theory and Green’s law.'
    ],
    dust: [
      'Stokes gravitational settling law.',
      'Cunningham slip correction.',
      'Gaussian advection–diffusion and resistance-based dry deposition.'
    ],
    cyclone: [
      'Holland, G. J. (1980). An analytic model of the wind and pressure profiles in hurricanes.',
      'Wu, J. (1982). Wind-stress coefficients over sea surface from breeze to hurricane.',
      'Powell et al. (2003). Reduced drag coefficient for high wind speeds in tropical cyclones.'
    ],
    tornado: [
      'Gaussian-modulated parametric vortex.',
      'Cyclostrophic balance.',
      'Enhanced Fujita Scale — indicative wind-speed classification.'
    ],
    earthquake: [
      'Hanks & Kanamori (1979). A moment magnitude scale.',
      'Wells & Coppersmith (1994). New empirical relationships among magnitude, rupture length, rupture width, rupture area, and surface displacement.',
      'Boore et al. (2014). NGA-West2 equations for predicting PGA, PGV, and response spectra.',
      'Ricker wavelet and seismic attenuation theory.'
    ]
  };

  const sourcesHtml =
    section('09',tr('Scientific References & Data Sources','المراجع العلمية ومصادر البيانات')) +

    `<ul style="font-size:12px;line-height:1.9;">
      ${(references[r.hazard] || []).map(s => `<li>${s}</li>`).join('')}
      ${(p.data_sources || []).map(s => `<li>${s}</li>`).join('')}
    </ul>` +

    paragraph(`
      <a href="https://www.ncei.noaa.gov/products/etopo-global-relief-model"
         target="_blank" rel="noopener">NOAA ETOPO 2022</a><br>

      <a href="https://earthquake.usgs.gov/data/comcat/"
         target="_blank" rel="noopener">USGS ComCat</a><br>

      <a href="https://sgs.gov.sa/"
         target="_blank" rel="noopener">Saudi Geological Survey</a><br>

      <a href="https://www.ncei.noaa.gov/products/international-best-track-archive"
         target="_blank" rel="noopener">NOAA IBTrACS</a><br>

      <a href="https://cds.climate.copernicus.eu/"
         target="_blank" rel="noopener">Copernicus ERA5</a><br>

      <a href="https://gibs.earthdata.nasa.gov/"
         target="_blank" rel="noopener">NASA GIBS Blue Marble</a><br>

      <small>See THIRD_PARTY.md for licensing and attribution.</small>
    `);

  // ==========================================
  // RENDER MODEL NOTES
  // ==========================================

  $('#science-content').innerHTML = `
    <div dir="${ar ? 'rtl' : 'ltr'}"
         style="font-size:13px;line-height:1.8;">

      <span class="pill">
        ${p.observational_validation
          ? tr('HISTORICAL BENCHMARK · AGENCY OBSERVATIONS',
               'حدث تاريخي مرجعي · بيانات رصد')
          : tr('REAL TERRAIN · IDEALIZED HAZARDS',
               'تضاريس حقيقية · نماذج فيزيائية مثالية')}
      </span>

      ${model}
      ${inputHtml}
      ${benchmarkHtml}
      ${assumptionsHtml}
      ${sourcesHtml}

    </div>`;

  $('#science-modal').showModal();
  
}
function bind(){
  $$('.hazard').forEach(el=>el.addEventListener('click',()=>{
    if(el.dataset.hazard===state.hazard)return;
    const bm=$('#benchmark-event');
    if(bm)bm.value='';
    showImpactLoading();
    configure(el.dataset.hazard,true);
    run();
  }));
  $('#parameters').addEventListener('submit',e=>{e.preventDefault();run();});$('#run-btn').addEventListener('click',run);
  $('#reset-btn').addEventListener('click',()=>{const bm=$('#benchmark-event');if(bm)bm.value='';configure(state.hazard);run();});$('#resolution').addEventListener('change',markDirty);
  const regionHazardMap = {
    'sumatra': 'tsunami',
    'japan': 'tsunami',
    'redsea': 'tsunami',
    'riyadh': 'dust',
    'rubalkhali': 'dust',
    'china': 'dust',
    'arabian': 'cyclone',
    'qassim': 'tornado',
    'alays': 'earthquake'
  };
  $('#region').addEventListener('change',()=>{
    const val = $('#region').value;
    if(val === 'custom'){
      $('#latitude').focus();
      const mBtn = $('#manual-input-btn');
      const pBtn = $('#pick-on-map-btn');
      if(mBtn) mBtn.classList.add('active');
      if(pBtn) pBtn.classList.remove('active');
      toast(t('coord_picker_hint'));
      return;
    }
    const region = regions.find(r=>r[0]===val);
    if(region){
      state.center={lat:region[2],lon:region[3]};
      state.regionName=region[1];
      showImpactLoading();
      const targetHazard=regionHazardMap[val];
      const bm=$('#benchmark-event');
      if(bm)bm.value='';
      if(targetHazard&&targetHazard!==state.hazard){
        configure(targetHazard,true);
        const hazardName = t('hazard_' + targetHazard + '_title') || targetHazard;
        toast(`${t('auto_switched_to') || 'Auto-switched to'} ${hazardName}`);
      }else{
        syncCoordinates();
      }
      run();
    }
  });
  const bmSelect=$('#benchmark-event');
  if(bmSelect){
    bmSelect.addEventListener('change',()=>{
      const val=bmSelect.value;
      if(!val){
        markDirty();
        return;
      }
      showImpactLoading();
      if(val==='sumatra_2004'){
        configure('tsunami');$('#region').value='sumatra';state.center={lat:4,lon:94};syncCoordinates();
        const mwInput=document.getElementById('mw');if(mwInput){mwInput.value=9.1;mwInput.dispatchEvent(new Event('input'));}
      }else if(val==='tohoku_2011'){
        configure('tsunami');$('#region').value='japan';state.center={lat:38.3,lon:142.4};syncCoordinates();
        const mwInput=document.getElementById('mw');if(mwInput){mwInput.value=9.0;mwInput.dispatchEvent(new Event('input'));}
      }else if(val==='riyadh_dust_2018'){
        configure('dust');$('#region').value='riyadh';state.center={lat:24.71,lon:46.67};syncCoordinates();
        const wInput=document.getElementById('wind_m_s');if(wInput)wInput.value=14;
        const dInput=document.getElementById('direction_deg');if(dInput)dInput.value=65;
      }else if(val==='cyclone_gonu_2007'){
        configure('cyclone');$('#region').value='arabian';state.center={lat:18,lon:61};syncCoordinates();
        const wInput=document.getElementById('wind_m_s');if(wInput)wInput.value=55;
        const rInput=document.getElementById('radius_km');if(rInput)rInput.value=35;
      }else if(val==='al_qassim_tornado_2020'){
        configure('tornado');$('#region').value='qassim';state.center={lat:26.20,lon:44.00};syncCoordinates();
        const wInput=document.getElementById('wind_m_s');if(wInput)wInput.value=55;
        const rInput=document.getElementById('core_radius_m');if(rInput)rInput.value=250;
        const sInput=document.getElementById('forward_speed_m_s');if(sInput)sInput.value=18;
      }else if(val==='al_ays_earthquake_2009'){
        configure('earthquake');$('#region').value='alays';state.center={lat:25.04,lon:37.95};syncCoordinates();
        const mwInput=document.getElementById('mw');if(mwInput){mwInput.value=5.7;mwInput.dispatchEvent(new Event('input'));}
        const dInput=document.getElementById('focal_depth_km');if(dInput){dInput.value=8.0;dInput.dispatchEvent(new Event('input'));}
        const sInput=document.getElementById('fault_strike_deg');if(sInput){sInput.value=340.0;sInput.dispatchEvent(new Event('input'));}
      }
      run();
    });
  }
  $('#play-btn').addEventListener('click',()=>{if(!state.result||state.busy)return;if(state.frame>=60)setFrame(0);state.playing=!state.playing;updatePlay();});
  $('#restart-btn').addEventListener('click',()=>{state.playing=false;setFrame(0);updatePlay();});
  $('#timeline').addEventListener('input',()=>{state.playing=false;setFrame(Number($('#timeline').value));updatePlay();});
  const pickMapBtn = $('#pick-on-map-btn');
  const manualBtn = $('#manual-input-btn');
  const myLocBtn = $('#my-location-btn');

  if(pickMapBtn){
    pickMapBtn.addEventListener('click', () => {
      pickMapBtn.classList.add('active');
      if(manualBtn) manualBtn.classList.remove('active');
      setView('globe');
      toast(t('coord_picker_hint'));
    });
  }

  if(manualBtn){
    manualBtn.addEventListener('click', () => {
      manualBtn.classList.add('active');
      if(pickMapBtn) pickMapBtn.classList.remove('active');
      if(state.mode === 'globe') setView('local');
      $('#latitude').focus();
    });
  }

  if(myLocBtn){
    myLocBtn.addEventListener('click', () => {
      if(!navigator.geolocation){
        toast('Geolocation is not supported by your browser.');
        return;
      }
      toast('Detecting GPS coordinates...');
      navigator.geolocation.getCurrentPosition(
        pos => {
          const lat = Math.max(-65, Math.min(65, +pos.coords.latitude.toFixed(4)));
          const lon = Math.max(-180, Math.min(180, +pos.coords.longitude.toFixed(4)));
          state.center = { lat, lon };
          syncCoordinates();
          markDirty();
          toast(`GPS: ${geoLabel(lat, lon)}. Run to load terrain.`);
          if(state.mode === 'globe') setView('local');
        },
        err => {
          toast('Could not retrieve location. Please enter coordinates manually.');
        },
        { timeout: 8000 }
      );
    });
  }

  for(const id of ['latitude','longitude']){
    const el=document.getElementById(id);
    el.addEventListener('input',()=>{
      const latVal = Number($('#latitude').value);
      const lonVal = Number($('#longitude').value);
      if(!isNaN(latVal) && !isNaN(lonVal)){
        state.center = { lat: latVal, lon: lonVal };
        syncCoordinates();
        if(manualBtn) manualBtn.classList.add('active');
        if(pickMapBtn) pickMapBtn.classList.remove('active');
      }
      markDirty();
    });
    el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();run();}});
  }
  $('#viewport').addEventListener('imagery-error',()=>toast('Terrain loaded, but the image could not be displayed.'));$('#gain').addEventListener('input',updateGain);$('#local-btn').addEventListener('click',()=>setView('local'));$('#globe-btn').addEventListener('click',()=>setView('globe'));
  const satBtn=$('#basemap-sat-btn');
  const reliefBtn=$('#basemap-relief-btn');
  if(satBtn&&reliefBtn){
    satBtn.addEventListener('click',()=>{
      satBtn.classList.add('selected');
      reliefBtn.classList.remove('selected');
      scene.setBasemap('satellite');
      toast('Switched to photorealistic satellite basemap (Google Maps level).');
    });
    reliefBtn.addEventListener('click',()=>{
      reliefBtn.classList.add('selected');
      satBtn.classList.remove('selected');
      scene.setBasemap('relief');
      toast('Switched to NOAA bathymetric / shaded relief basemap.');
    });
  }
  $('#home-btn').addEventListener('click',()=>scene.home());$('#rotate-btn').addEventListener('click',()=>{$('#rotate-btn').classList.toggle('active');scene.controls.autoRotate=!scene.controls.autoRotate;});
  $('#capture-btn').addEventListener('click',()=>{const a=document.createElement('a');a.download=`hazard-atlas-${state.result?.hazard||'scene'}.png`;a.href=scene.capture();a.click();toast('Saved the scene image. Export run also saves the numerical data.');});
    const exportModal = $('#export-modal');
  $('#export-btn').addEventListener('click', () => {
    if (!state.result || state.result.preview) {
      toast(t('status_terrain_preview_note') || 'Run the simulation before exporting.');
      return;
    }
    if (exportModal) {
      const pWrap = $('#export-progress-wrap');
      if (pWrap) pWrap.hidden = true;
      exportModal.showModal();
    }
  });

  const closeExp = $('#close-export-modal');
  if (closeExp && exportModal) closeExp.addEventListener('click', () => exportModal.close());
  const closeExpBtn = $('#export-modal-close-btn');
  if (closeExpBtn && exportModal) closeExpBtn.addEventListener('click', () => exportModal.close());
  if (exportModal) {
    exportModal.addEventListener('click', e => {
      if (e.target === exportModal) {
        const r = e.target.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) exportModal.close();
      }
    });
  }

  async function triggerDownload(endpointFormat, fallbackFilename) {
    if (!state.result || state.result.preview) return;
    const progressWrap = $('#export-progress-wrap');
    const progressLabel = $('#export-progress-label');
    const progressFill = $('#export-progress-fill');
    try {
      if (progressWrap) {
        progressWrap.hidden = false;
        if (progressFill) progressFill.style.width = '35%';
        if (progressLabel) progressLabel.textContent = t('export_generating') || 'Generating file...';
      }
      const response = await fetch(`/api/export/${endpointFormat}/${state.result.run_id}`);
      if (!response.ok) throw new Error('Simulation run not found. Please run the scenario again.');
      if (progressFill) progressFill.style.width = '80%';
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fallbackFilename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (progressFill) progressFill.style.width = '100%';
      if (progressLabel) progressLabel.textContent = t('export_success') || 'File downloaded!';
      setTimeout(() => { if (progressWrap) progressWrap.hidden = true; }, 1800);
      toast(t('export_success') || 'Downloaded successfully.');
    } catch (e) {
      if (progressWrap) progressWrap.hidden = true;
      toast(e.message);
    }
  }

  // 1. PDF Report Download
  const pdfBtn = $('#export-pdf-btn');
  if (pdfBtn) {
    pdfBtn.addEventListener('click', () => {
      triggerDownload('pdf', `hazard_atlas_${state.result.hazard}_${state.result.run_id}.pdf`);
    });
  }

  // 2. EXL (Excel .xlsx) Download
  const exlBtn = $('#export-excel-btn');
  if (exlBtn) {
    exlBtn.addEventListener('click', () => {
      triggerDownload('excel', `hazard_atlas_${state.result.hazard}_${state.result.run_id}.xlsx`);
    });
  }

  // 3. CSV Dataset Download
  const csvBtn = $('#export-csv-btn');
  if (csvBtn) {
    csvBtn.addEventListener('click', () => {
      triggerDownload('csv', `hazard_atlas_${state.result.hazard}_${state.result.run_id}.csv`);
    });
  }

  // 4. 3D Simulation Video Clip Recording
  const videoBtn = $('#export-video-btn');
  if (videoBtn) {
    videoBtn.addEventListener('click', async () => {
      if (!state.result || state.result.preview) return;
      const progressWrap = $('#export-progress-wrap');
      const progressLabel = $('#export-progress-label');
      const progressFill = $('#export-progress-fill');
      try {
        if (progressWrap) {
          progressWrap.hidden = false;
          if (progressFill) progressFill.style.width = '5%';
          if (progressLabel) progressLabel.textContent = `${t('export_recording_progress') || 'Recording clip... '}0%`;
        }

        const canvas = document.querySelector('#viewport canvas');
        if (!canvas) throw new Error('Simulation 3D canvas not found.');

        if (typeof MediaRecorder === 'undefined') {
          throw new Error('Video recording not supported by browser. Please use Chrome or Edge.');
        }

        let mimeType = 'video/webm;codecs=vp9';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'video/webm;codecs=vp8';
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = 'video/webm';
            if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = '';
          }
        }

        const stream = canvas.captureStream(30);
        const recorder = mimeType ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4500000 }) : new MediaRecorder(stream);
        const chunks = [];
        recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };

        const stoppedPromise = new Promise((resolve, reject) => {
          recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
          recorder.onerror = e => reject(e.error || new Error('Video recording failed'));
        });

        const prevPlaying = state.playing;
        state.playing = false;
        updatePlay();

        recorder.start();

        const totalSteps = 60;
        for (let f = 0; f <= totalSteps; f += 0.5) {
          setFrame(f);
          scene.render();
          const pct = Math.round((f / totalSteps) * 100);
          if (progressFill) progressFill.style.width = `${pct}%`;
          if (progressLabel) progressLabel.textContent = `${t('export_recording_progress') || 'Recording clip... '}${pct}%`;
          await new Promise(r => setTimeout(r, 45));
        }

        await new Promise(r => setTimeout(r, 300));
        recorder.stop();
        if (progressLabel) progressLabel.textContent = t('export_generating') || 'Packaging video file...';

        const videoBlob = await stoppedPromise;
        const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
        const url = URL.createObjectURL(videoBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `hazard_atlas_${state.result.hazard}_simulation_clip.${ext}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);

        if (progressFill) progressFill.style.width = '100%';
        if (progressLabel) progressLabel.textContent = t('export_success') || 'Video clip downloaded!';
        setTimeout(() => { if (progressWrap) progressWrap.hidden = true; }, 1800);
        toast(t('export_success') || 'Video clip downloaded successfully!');

        if (prevPlaying) {
          state.playing = true;
          updatePlay();
        }
      } catch (e) {
        if (progressWrap) progressWrap.hidden = true;
        toast(`Video recording: ${e.message}`);
      }
    });
  }
  $('#science-btn').addEventListener('click',notes);$('#details-btn').addEventListener('click',notes);$('#close-modal').addEventListener('click',()=>$('#science-modal').close());$('#science-modal').addEventListener('click',e=>{if(e.target===$('#science-modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
  const closeErr = $('#close-error');
  if(closeErr) closeErr.addEventListener('click', () => { $('#error').hidden = true; });

  // Expanded Impact Modal & Download Handlers
  const expandImpactBtn = $('#expand-impact-btn');
  const impactModal = $('#impact-modal');
  const closeImpactModal = $('#close-impact-modal');
  if(expandImpactBtn && impactModal){
    expandImpactBtn.addEventListener('click', () => {
      impactModal.showModal();
    });
  }
  if(closeImpactModal && impactModal){
    closeImpactModal.addEventListener('click', () => impactModal.close());
    impactModal.addEventListener('click', e => {
      if(e.target === impactModal) impactModal.close();
    });
  }
  const dlDirectBtn = $('#download-impact-direct-btn');
  const dlModalCsvBtn = $('#modal-download-csv-btn');
  if(dlDirectBtn) dlDirectBtn.addEventListener('click', downloadImpactCSV);
  if(dlModalCsvBtn) dlModalCsvBtn.addEventListener('click', downloadImpactCSV);

  const dlModalXlsBtn = $('#modal-download-excel-btn');
  if(dlModalXlsBtn){
    dlModalXlsBtn.addEventListener('click', () => {
      if(!state.result || state.result.preview || !state.result.run_id){
        toast(getLanguage()==='ar' ? 'يرجى تشغيل المحاكاة أولاً لتوليد ملف Excel.' : 'Run simulation first to generate Excel.');
        return;
      }
      window.location.href = `/api/export/excel/${state.result.run_id}`;
    });
  }

  const printTableBtn = $('#modal-print-table-btn');
  if(printTableBtn){
    printTableBtn.addEventListener('click', () => window.print());
  }
  const langSelect = $('#lang-select');
  if(langSelect){
    langSelect.addEventListener('change', e => {
      localStorage.setItem('atlas-language',e.target.value);
      setLanguage(e.target.value);
    });
  }
  window.addEventListener('language-changed', () => {
    populateRegions();
    for(const [key,label] of fields[state.hazard]){
      const input=document.getElementById(key); if(!input) continue;
      const text=getParamLabel(key,label); const control=input.closest('.control');
      control.querySelector('label').textContent=text; input.setAttribute('aria-label',text);
      control.querySelector('input[type=range]').setAttribute('aria-label',text+' slider');
    }
    updateGainLabel();
    $('#run-state').textContent=t(state.busy?'status_computing':state.dirty?'status_changed':'status_ready');
    if(state.dirty) markDirty();
    if(state.result && !state.result.preview){
      const h=state.result.hazard;
      const keys={tsunami:['metric_peak_level','metric_speed_depth','legend_sea_disp'],cyclone:['metric_peak_level','metric_wind_speed','legend_sea_disp'],dust:['metric_dust_conc','metric_wind_speed','legend_dust_conc'],tornado:['metric_tornado_wind','metric_tornado_pressure','legend_ground_wind'],earthquake:['metric_eq_pga','metric_eq_mmi','legend_eq_disp']}[h];
      if(keys){for(const [id,key] of [['metric-label-1',keys[0]],['metric-label-2',keys[1]],['legend-title',keys[2]],['chart-label',keys[2]]]) if($('#'+id)) $('#'+id).textContent=t(key);}
      $('#half-time').textContent=`${format(state.result.parameters.duration_min/2,0)} min`;
      $('#end-time').textContent=`${state.result.parameters.duration_min} min`;
    }
    if(state.weatherData) renderWeatherView(state.weatherData);
    if($('#benchmarks-modal')?.open) loadAndRenderBenchmarks($('.bm-filter-btn.active')?.dataset.filter || 'all');
    if($('#weather-city-select')?.options.length) loadWeatherCities(true);
    if(state.result) {
      renderImpactAndAlert(state.result);
      $('#scene-title').textContent = t('hazard_'+state.result.hazard+'_title') || titles[state.result.hazard];
    }
  });
  
  // ==========================================
  // Impact Tab Switchers (Local vs Transboundary)
  // ==========================================
  function setImpactTab(tab) {
    state.impactTab = tab;
    const isTrans = tab === 'transboundary';
    $('#tab-impact-local')?.classList.toggle('active', !isTrans);
    $('#tab-impact-transboundary')?.classList.toggle('active', isTrans);
    $('#modal-tab-local')?.classList.toggle('active', !isTrans);
    $('#modal-tab-transboundary')?.classList.toggle('active', isTrans);
    if (state.result) renderImpactAndAlert(state.result);
  }

  $('#tab-impact-local')?.addEventListener('click', () => setImpactTab('local'));
  $('#tab-impact-transboundary')?.addEventListener('click', () => setImpactTab('transboundary'));
  $('#modal-tab-local')?.addEventListener('click', () => setImpactTab('local'));
  $('#modal-tab-transboundary')?.addEventListener('click', () => setImpactTab('transboundary'));

  // ==========================================
  // Live Weather Forecast & Radar Modal
  // ==========================================
  const weatherModal = $('#weather-modal');
  const weatherBtn = $('#weather-radar-btn');
  const closeWeatherBtn = $('#close-weather-modal');
  const citySelect = $('#weather-city-select');

  async function loadWeatherCities(force=false) {
    if (!citySelect || (!force && citySelect.options.length > 0)) return;
    const selected=citySelect.value;
    try {
      const res = await fetch('/api/weather/cities');
      const data = await res.json();
      const lang = getLanguage();
      citySelect.innerHTML = data.cities.map(c => `<option value="${c.lat},${c.lon}">${lang === 'ar' ? c.name_ar : c.name_en}</option>`).join('');
      if(selected) citySelect.value=selected;
    } catch (e) {
      console.warn('Cities load failed:', e);
    }
  }

  async function fetchAndRenderWeather(lat, lon) {
    const banner = $('#weather-action-banner');
    if (banner) banner.textContent = getLanguage() === 'ar' ? '⏳ جاري الاتصال بنماذج ECMWF وسحب التوقعات العددية...' : 'Fetching numerical weather prediction...';
    try {
      const res = await fetch(`/api/weather/forecast?lat=${lat}&lon=${lon}`);
      const data = await res.json();
      state.weatherData = data;
      renderWeatherView(data);
    } catch (e) {
      if (banner) banner.textContent = `Weather fetch error: ${e.message}`;
    }
  }

  function englishRating(value){return String(value??'—').match(/\(([^)]+)\)/)?.[1] || String(value??'—');}
  function renderWeatherView(data) {
    if (!data) return;
    const lang = getLanguage();
    const cur = data.current_metrics || {};
    const sum = data.forecast_72h_summary || {};

    const badge = $('#weather-risk-badge');
    const st = $('#weather-risk-status');
    if (badge && st) {
      badge.className = `alert-badge ${data.alert_status.toLowerCase()}`;
      st.textContent = data.alert_titles[lang] || data.alert_titles['en'];
    }

    const banner = $('#weather-action-banner');
    if (banner) {
      banner.textContent = data.actions[lang] || data.actions['en'];
    }

    if ($('#w-temp')) $('#w-temp').innerHTML = `${cur.temperature_c ?? '—'} <i>°C</i>`;
    if ($('#w-rh')) $('#w-rh').innerHTML = `${cur.humidity_pct ?? '—'} <i>%</i>`;
    if ($('#w-press')) $('#w-press').innerHTML = `${cur.pressure_hpa ?? '—'} <i>hPa</i>`;
    if ($('#w-wind')) $('#w-wind').innerHTML = `${cur.wind_speed_km_h ?? '—'} <i>km/h</i> (${cur.wind_speed_m_s} m/s)`;
    if ($('#w-wind-sub')) $('#w-wind-sub').textContent = `${lang==='ar'?'هبات قصوى':'Max Gust'}: ${cur.wind_gust_km_h} km/h`;
    if ($('#w-dir')) $('#w-dir').textContent = cur.wind_cardinal || '—';
    if ($('#w-dir-sub')) $('#w-dir-sub').textContent = `${lang==='ar'?'زاوية السمت':'Azimuth'}: ${cur.wind_direction_deg}°`;
    if ($('#w-cape')) $('#w-cape').innerHTML = `${sum.max_cape_j_kg ?? 0} <i>J/kg</i>`;

    const dustText = $('#diag-dust-text');
    if (dustText) {
      dustText.textContent = lang === 'ar'
        ? `تقييم خطر الغبار: ${sum.dust_risk_rating} · سرعة الاحتكاك والرياح السطحية تصل إلى ${sum.max_wind_speed_km_h} كم/س مع جفاف ملحوظ.`
        : `Dust Risk: ${englishRating(sum.dust_risk_rating)} · Peak wind speeds reaching ${sum.max_wind_speed_km_h} km/h with low soil moisture.`;
    }

    const convText = $('#diag-convective-text');
    if (convText) {
      convText.textContent = lang === 'ar'
        ? `تقييم الرياح العنيفة والتورنيدو: ${sum.convective_risk_rating} · طاقة الحمل الحراري CAPE تبلغ ${sum.max_cape_j_kg} J/kg وهبات تصل إلى ${sum.max_wind_gust_km_h} كم/س.`
        : `Convective/Tornado Risk: ${englishRating(sum.convective_risk_rating)} · CAPE at ${sum.max_cape_j_kg} J/kg with peak gusts ${sum.max_wind_gust_km_h} km/h.`;
    }

    // Timeline bars
    const tBars = $('#weather-timeline-bars');
    if (tBars && data.hourly_timeline) {
      const maxG = Math.max(...data.hourly_timeline.map(h => h.gust_km_h || 10), 40);
      tBars.innerHTML = data.hourly_timeline.map(h => {
        const hTime = h.time ? h.time.split('T')[1] || h.time : '';
        const pct = Math.min(100, Math.max(8, (h.gust_km_h / maxG) * 100));
        const isDanger = h.gust_km_h >= 60;
        const isGust = h.gust_km_h >= 40;
        const barClass = isDanger ? 'danger' : (isGust ? 'gust' : '');
        return `<div class="time-bar-col" title="${hTime} - Gust: ${h.gust_km_h} km/h, CAPE: ${h.cape}">
          <span class="time-bar-val">${Math.round(h.gust_km_h)}</span>
          <div class="time-bar ${barClass}" style="height:${pct}px"></div>
          <span class="time-bar-label">${hTime.slice(0,5)}</span>
        </div>`;
      }).join('');
    }
  }

  if (weatherBtn && weatherModal) {
    weatherBtn.addEventListener('click', async () => {
      weatherModal.showModal();
      await loadWeatherCities();
      const coords = citySelect?.value ? citySelect.value.split(',').map(Number) : [24.7136, 46.6753];
      fetchAndRenderWeather(coords[0], coords[1]);
    });
  }
  if (closeWeatherBtn && weatherModal) {
    closeWeatherBtn.addEventListener('click', () => weatherModal.close());
    weatherModal.addEventListener('click', e => {
      if (e.target === weatherModal) weatherModal.close();
    });
  }

  citySelect?.addEventListener('change', () => {
    const [lat, lon] = citySelect.value.split(',').map(Number);
    fetchAndRenderWeather(lat, lon);
  });

  $('#weather-refresh-btn')?.addEventListener('click', () => {
    if (citySelect?.value) {
      const [lat, lon] = citySelect.value.split(',').map(Number);
      fetchAndRenderWeather(lat, lon);
    }
  });

  $('#weather-gps-btn')?.addEventListener('click', () => {
    if (navigator.geolocation) {
      toast(getLanguage() === 'ar' ? 'جاري تحديد موقعك عبر GPS...' : 'Locating via GPS...');
      navigator.geolocation.getCurrentPosition(
        pos => {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          fetchAndRenderWeather(lat, lon);
        },
        () => fetchAndRenderWeather(state.center.lat, state.center.lon)
      );
    } else {
      fetchAndRenderWeather(state.center.lat, state.center.lon);
    }
  });

  $('#simulate-weather-live-btn')?.addEventListener('click', () => {
    if (!state.weatherData || !state.weatherData.simulation_bridge) {
      toast(getLanguage() === 'ar' ? 'يرجى تحميل بيانات الطقس أولاً.' : 'Load weather data first.');
      return;
    }
    const bridge = state.weatherData.simulation_bridge;
    weatherModal.close();
    state.hazard = bridge.hazard;
    configure(bridge.hazard);
    state.center = bridge.center;
    $('#latitude').value = bridge.center.lat;
    $('#longitude').value = bridge.center.lon;

    const form = $('#parameters');
    if (form) {
      for (const [k, v] of Object.entries(bridge.parameters)) {
        if (form.elements[k]) form.elements[k].value = v;
      }
    }
    toast(getLanguage() === 'ar' ? '🚀 تم استيراد معطيات الطقس الحية بنجاح! جاري تشغيل المحاكاة 3D...' : '🚀 Live weather imported! Running 3D simulation...');
    run();
  });

  // ==========================================
  // Historical Benchmarks Catalog Modal
  // ==========================================
  const bmModal = $('#benchmarks-modal');
  const bmBtn = $('#benchmarks-library-btn');
  const closeBmBtn = $('#close-benchmarks-modal');
  const bmGrid = $('#benchmarks-grid');

  async function loadAndRenderBenchmarks(filterHazard = 'all') {
    if (!bmGrid) return;
    bmGrid.innerHTML = '<div style="padding:20px;color:#789ca7;">⏳ Loading benchmark events catalog...</div>';
    try {
      if (!state.catalogCache) {
        const res = await fetch('/api/catalog');
        state.catalogCache = await res.json();
      }
      const events = state.catalogCache.events || [];
      const lang = getLanguage();
      const filtered = filterHazard === 'all' ? events : events.filter(e => e.hazard === filterHazard);

      bmGrid.innerHTML = filtered.map(ev => {
        const paramsSummary = Object.entries(ev.parameters).map(([k, v]) => `<code>${k}: ${v}</code>`).slice(0, 4).join(' · ');
        return `<div class="bm-card">
          <div>
            <div class="bm-card-head">
              <h3 class="bm-card-title">${ev.name}</h3>
              <span class="bm-id-badge">${ev.agency_event_id}</span>
            </div>
            <div class="bm-meta">
              <strong>${ev.hazard.toUpperCase()}</strong> · 📅 ${ev.date_utc.slice(0, 10)} · 📍 ${ev.simulation_center.lat}°, ${ev.simulation_center.lon}°
            </div>
            <p class="bm-summary-text">${ev.scientific_summary}</p>
            <div style="font-size:10px;color:#85a6b8;margin-bottom:8px;">
              <strong>${lang==='ar'?'البارامترات المعتمدة':'Parameters'}:</strong> ${paramsSummary}
            </div>
            <div style="font-size:10px;color:#64748b;margin-bottom:12px;font-style:italic;">
              DOI: ${ev.doi_citation}
            </div>
          </div>
          <button class="bm-load-btn" data-event-id="${ev.id}">
            ${lang === 'ar' ? '⚡ تحميل واختبار الحدث فوراً' : '⚡ Load & Run Benchmark'}
          </button>
        </div>`;
      }).join('');

      // Bind load buttons
      bmGrid.querySelectorAll('.bm-load-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const evId = btn.dataset.eventId;
          bmModal.close();
          const bmSelect = $('#benchmark-event');
          if (bmSelect) bmSelect.value = evId;
          await loadBenchmark(evId);
        });
      });
    } catch (e) {
      bmGrid.innerHTML = `<div style="color:#ef4444;">Error loading catalog: ${e.message}</div>`;
    }
  }

  if (bmBtn && bmModal) {
    bmBtn.addEventListener('click', () => {
      bmModal.showModal();
      loadAndRenderBenchmarks('all');
    });
  }
  if (closeBmBtn && bmModal) {
    closeBmBtn.addEventListener('click', () => bmModal.close());
    bmModal.addEventListener('click', e => {
      if (e.target === bmModal) bmModal.close();
    });
  }

  document.querySelectorAll('.bm-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.bm-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      loadAndRenderBenchmarks(btn.dataset.filter);
    });
  });

  window.addEventListener('resize',drawChart);window.addEventListener('keydown',e=>{if(e.code==='Space'&&!['INPUT','SELECT','BUTTON','TEXTAREA'].includes(document.activeElement.tagName)&&!$('#science-modal').open){e.preventDefault();$('#play-btn').click();}});
}
function animate(now){requestAnimationFrame(animate);if(now-lastPaint<1000/30)return;const dt=Math.min(.1,(now-lastPaint)/1000);lastPaint=now;if(state.playing&&!state.busy){setFrame(state.frame+dt*Number($('#speed').value));if(state.frame>=60){state.playing=false;updatePlay();}}scene.render();}
async function init(){try{setLanguage(localStorage.getItem('atlas-language') || 'en');if($('#lang-select'))$('#lang-select').value=getLanguage();scene=new AtlasScene($('#viewport'),picked);const response=await fetch('/api/defaults');if(!response.ok)throw new Error('Cannot reach the Python server.');const data=await response.json();defaults=data.parameters;configure('tsunami');bind();requestAnimationFrame(animate);await run();window.__atlas={state,scene,setFrame,run};}catch(e){$('#loading').hidden=true;$('#error').hidden=false;$('#error').textContent=`Could not start the viewer: ${e.message}. Open the app in a current Chrome or Edge browser with hardware acceleration enabled, and keep main.py running.`;console.error(e);}}
init();
