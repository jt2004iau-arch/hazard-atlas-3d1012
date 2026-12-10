import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

// All field meshes read the Python output arrays. Only the cyclone clouds are
// illustrative; their shape is deliberately not exported as a physical field.
const SEA = new THREE.Color('#187f9d');
const COLD = new THREE.Color('#3868d6');
const WARM = new THREE.Color('#ffbf71');
const SAND = new THREE.Color('#d8a86f');
const mix = (a,b,t) => a+(b-a)*t;
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));

function rng(seed=91) { return () => { seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function normals(count) { const r=rng(), out=new Float32Array(count*3); for(let i=0;i<out.length;i+=2){const a=Math.sqrt(-2*Math.log(Math.max(1e-8,r()))),b=2*Math.PI*r();out[i]=a*Math.cos(b);if(i+1<out.length)out[i+1]=a*Math.sin(b);}return out; }
function dispose(group) { group.traverse(o=>{o.geometry?.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map && m.userData.ownedMap)m.map.dispose();m.dispose();});}});group.clear(); }

export class AtlasScene {
  constructor(container,onPick) {
    this.container=container;this.onPick=onPick;this.mode='local';this.basemapMode='satellite';this.frame=0;this.gain=10000;this.terrainGain=8;this.activeProbe=1;
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#0b1620');this.scene.fog=new THREE.FogExp2('#0b1620',.0019);
    this.camera=new THREE.PerspectiveCamera(40,1,.1,1500);
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.1;
    this.renderer.domElement.setAttribute('aria-label','Interactive three-dimensional hazard scene');container.prepend(this.renderer.domElement);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.enableDamping=true;this.controls.dampingFactor=.075;this.controls.autoRotateSpeed=.45;
    this.scene.add(new THREE.HemisphereLight('#d9efff','#172936',2.3));const sun=new THREE.DirectionalLight('#fff1d6',3);sun.position.set(-50,120,70);this.scene.add(sun);
    const fill=new THREE.DirectionalLight('#62b5da',1.1);fill.position.set(70,20,-100);this.scene.add(fill);
    this.local=new THREE.Group();this.world=new THREE.Group();this.scene.add(this.local,this.world);this.world.visible=false;
    this.buildGlobe();this.home();
    this.raycaster=new THREE.Raycaster();let start;
    this.renderer.domElement.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY];});
    this.renderer.domElement.addEventListener('pointerup',e=>{if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;this.pick(e);});
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);this.resize();
  }
  resize(){const w=this.container.clientWidth,h=this.container.clientHeight;if(!w||!h)return;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h);}
  buildGlobe(){
    const tex=new THREE.TextureLoader().load('/assets/earth.png');tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=this.renderer.capabilities.getMaxAnisotropy();
    this.earth=new THREE.Mesh(new THREE.SphereGeometry(40,128,80),new THREE.MeshStandardMaterial({map:tex,roughness:.95,metalness:.04}));this.world.add(this.earth);
    const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(40.8,96,64),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,uniforms:{},vertexShader:'varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.8);gl_FragColor=vec4(.18,.6,.82,f*.48);}'}));this.world.add(atmosphere);
    const coords=[];for(let lat=-60;lat<=60;lat+=30){for(let lon=-180;lon<180;lon+=2){coords.push(...this.geo(lat,lon,40.08).toArray(),...this.geo(lat,lon+2,40.08).toArray());}}for(let lon=-180;lon<180;lon+=30){for(let lat=-90;lat<90;lat+=2)coords.push(...this.geo(lat,lon,40.08).toArray(),...this.geo(lat+2,lon,40.08).toArray());}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));this.world.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#80c5df',transparent:true,opacity:.12})));
    // Contextual globe coastline. The regional ocean mask uses 1:10m polygons.
    fetch('/assets/land.geojson').then(r=>r.json()).then(data=>{const p=[];for(const f of data.features){const polygons=f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates];for(const polygon of polygons)for(const ring of polygon)for(let i=1;i<ring.length;i++){p.push(...this.geo(ring[i-1][1],ring[i-1][0],40.11).toArray(),...this.geo(ring[i][1],ring[i][0],40.11).toArray());}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));this.world.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#b8dacb',transparent:true,opacity:.28})));}).catch(()=>{});
    this.globeOverlay=new THREE.Group();this.world.add(this.globeOverlay);
    const random=rng(5),stars=[];for(let i=0;i<800;i++){const a=random()*Math.PI*2,z=random()*2-1,r=270;stars.push(r*Math.sqrt(1-z*z)*Math.cos(a),r*z,r*Math.sqrt(1-z*z)*Math.sin(a));}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));this.world.add(new THREE.Points(sg,new THREE.PointsMaterial({size:.45,color:'#9eb9ca',transparent:true,opacity:.45})));
  }
  geo(lat,lon,r){const p=lat*Math.PI/180,l=lon*Math.PI/180;return new THREE.Vector3(r*Math.cos(p)*Math.cos(l),r*Math.sin(p),-r*Math.cos(p)*Math.sin(l));}
  gridGeometry(wetOnly=false){
    const g=this.result.grid,n=g.nx,positions=[],uv=[],indices=[],bounds=g.geography.texture_bounds;
    for(let j=0;j<g.ny;j++)for(let i=0;i<n;i++){
      positions.push(g.x_m[i]*this.scale,0,-g.y_m[j]*this.scale);
      let lon=g.longitude_deg[i];if(bounds[0]===-180&&bounds[2]===180)lon=((lon+180)%360+360)%360-180;
      uv.push((lon-bounds[0])/(bounds[2]-bounds[0]),(g.latitude_deg[j]-bounds[1])/(bounds[3]-bounds[1]));
    }
    for(let j=0;j<g.ny-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;if(!wetOnly||[a,b,c].every(k=>g.depth_m[k]>0))indices.push(a,b,c);if(!wetOnly||[b,c,d].every(k=>g.depth_m[k]>0))indices.push(b,d,c);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(positions.length),3));geo.setIndex(indices);return geo;
  }
  groundY(x,y){
    if(!this.result)return 0;const g=this.result.grid,n=g.nx,fx=clamp((x/g.length_m+.5)*(n-1),0,n-1),fy=clamp((y/g.length_m+.5)*(n-1),0,n-1),i=Math.floor(fx),j=Math.floor(fy),i1=Math.min(n-1,i+1),j1=Math.min(n-1,j+1),h=g.height_m;
    if(g.ocean_mask[Math.round(fy)*n+Math.round(fx)])return 0;
    return mix(mix(h[j*n+i],h[j*n+i1],fx-i),mix(h[j1*n+i],h[j1*n+i1],fx-i),fy-j)*this.scale*this.terrainGain;
  }
  setResult(result){
    this.result=result;this.scale=120/result.grid.length_m;dispose(this.local);dispose(this.globeOverlay);this.arrows=[];this.stationMeshes=[];this.water=null;this.surface=null;this.dust=null;this.cloud=null;this.tornadoFunnel=null;this.tornadoDebris=null;this.waterEdges=null;this.probe=null;
    const isLandHazard=result.hazard==='dust'||result.hazard==='tornado'||result.hazard==='earthquake',preview=!!result.preview,g=result.grid,n=g.nx;
    const terrainG=this.gridGeometry(),p=terrainG.attributes.position;
    for(let k=0;k<p.count;k++)p.setY(k,g.height_m[k]*this.scale*this.terrainGain);
    terrainG.computeVertexNormals();
    this.mapReady=false;
    const initialUrl=(this.basemapMode==='satellite'&&g.geography.satellite_texture_url)?g.geography.satellite_texture_url:g.geography.texture_url;
    const texture=new THREE.TextureLoader().load(initialUrl,()=>{if(this.result===result)this.mapReady=true;},undefined,()=>{if(this.result===result)this.container.dispatchEvent(new CustomEvent('imagery-error'));});
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=this.renderer.capabilities.getMaxAnisotropy();
    const material=new THREE.MeshStandardMaterial({map:texture,roughness:1,metalness:0,side:THREE.DoubleSide});material.userData.ownedMap=true;
    this.terrain=new THREE.Mesh(terrainG,material);this.local.add(this.terrain);
    // A solid cutaway follows the real sampled heights. The cap is not a fake coast.
    const bottom=Math.min(...g.height_m)*this.scale*this.terrainGain-2;
    const perimeter=[];for(let i=0;i<n;i++)perimeter.push(i);for(let j=1;j<n;j++)perimeter.push(j*n+n-1);for(let i=n-2;i>=0;i--)perimeter.push((n-1)*n+i);for(let j=n-2;j>0;j--)perimeter.push(j*n);
    const wp=[];for(let q=0;q<perimeter.length;q++){const a=perimeter[q],b=perimeter[(q+1)%perimeter.length];for(const [k,low] of [[a,false],[a,true],[b,false],[b,false],[a,true],[b,true]])wp.push(p.getX(k),low?bottom:p.getY(k),p.getZ(k));}
    const wallG=new THREE.BufferGeometry();wallG.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));wallG.computeVertexNormals();this.local.add(new THREE.Mesh(wallG,new THREE.MeshStandardMaterial({color:'#3a4b49',roughness:1,side:THREE.DoubleSide})));
    const base=new THREE.Mesh(new THREE.BoxGeometry(120,1,120),new THREE.MeshStandardMaterial({color:'#203943',roughness:1}));base.position.y=bottom-.5;this.local.add(base);
    const guide=new THREE.GridHelper(156,12,'#2b4858','#203946');guide.position.y=bottom-1;guide.material.transparent=true;guide.material.opacity=.3;this.local.add(guide);
    for(const [label,x,z] of [['N',0,-76],['S',0,76],['E',76,0],['W',-76,0]]){
      const sprite=this.label(label,'#a0bdc7',{fontSize:44,paddingX:16,paddingY:12,bg:'rgba(14,28,38,0.78)',border:'#2f5263',borderWidth:2});
      sprite.position.set(x,bottom,z);
      const h=4.0;
      sprite.scale.set(h*sprite.userData.aspect,h,1);
      this.local.add(sprite);
    }
    const elevText=`Elevation: ${Math.round(g.geography.min_elevation_m)}m to ${Math.round(g.geography.max_elevation_m)}m`;
    const elevLabel=this.label(elevText,'#7ee8ca',{fontSize:30,paddingX:22,paddingY:10,bg:'rgba(15,30,40,0.85)',border:'#36606a',borderWidth:2});
    elevLabel.position.set(0,bottom-2.5,76);
    const elevHeight=3.0;
    elevLabel.scale.set(elevHeight*elevLabel.userData.aspect,elevHeight,1);
    this.local.add(elevLabel);
    if(!isLandHazard&&!preview){
      this.water=new THREE.Mesh(this.gridGeometry(true),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:.12,transparent:true,opacity:.93,side:THREE.DoubleSide}));this.local.add(this.water);
    }
    if(isLandHazard){
      const overlayG=this.gridGeometry();overlayG.setAttribute('opacity',new THREE.Float32BufferAttribute(new Float32Array(n*n),1));
      this.surface=new THREE.Mesh(overlayG,new THREE.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'attribute float opacity; varying float a; varying vec3 c; void main(){a=opacity;c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;varying vec3 c;void main(){gl_FragColor=vec4(c,a);}'}));this.local.add(this.surface);
    }
    if(result.hazard==='dust'){
      this.samples=normals(11000);this.dust=this.particles(11000,'#d8ad78',.11,16);this.local.add(this.dust);
      const pts=result.frames.map(f=>new THREE.Vector3(f.moments.cx_m*this.scale,this.groundY(f.moments.cx_m,f.moments.cy_m)+.4,-f.moments.cy_m*this.scale));const path=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineDashedMaterial({color:'#f3ddae',dashSize:1.1,gapSize:1,transparent:true,opacity:.65}));path.computeLineDistances();this.local.add(path);
    }
    if(result.hazard==='tornado'){
      this.tornadoFunnel=new THREE.Mesh(
        new THREE.CylinderGeometry(15,1.2,42,32,16,true),
        new THREE.MeshStandardMaterial({color:'#4f616d',roughness:0.85,metalness:0.05,transparent:true,opacity:0.82,side:THREE.DoubleSide})
      );
      this.local.add(this.tornadoFunnel);
      this.tornadoDebris=this.particles(4500,'#a18361',0.55,14);
      this.local.add(this.tornadoDebris);
      const pts=result.frames.map(f=>new THREE.Vector3(f.center_x_m*this.scale,this.groundY(f.center_x_m,f.center_y_m)+.6,-f.center_y_m*this.scale));
      const path=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineDashedMaterial({color:'#ef4444',dashSize:1.4,gapSize:0.9,transparent:true,opacity:0.85}));
      path.computeLineDistances();this.local.add(path);
    }
    if(result.hazard==='earthquake'){
      const eqGrp=new THREE.Group();

      // 1. Surface Epicenter target reticle
      const epiTargetOuter=new THREE.Mesh(
        new THREE.RingGeometry(2.4,3.0,48),
        new THREE.MeshBasicMaterial({color:'#ff3b30',side:THREE.DoubleSide,transparent:true,opacity:0.9})
      );
      epiTargetOuter.rotation.x=-Math.PI/2;
      epiTargetOuter.position.set(0,this.groundY(0,0)+0.15,0);
      eqGrp.add(epiTargetOuter);

      const epiTargetInner=new THREE.Mesh(
        new THREE.RingGeometry(0.5,1.0,32),
        new THREE.MeshBasicMaterial({color:'#facc15',side:THREE.DoubleSide,transparent:true,opacity:0.95})
      );
      epiTargetInner.rotation.x=-Math.PI/2;
      epiTargetInner.position.set(0,this.groundY(0,0)+0.16,0);
      eqGrp.add(epiTargetInner);

      // 2. Vertical stem from ground to surface epicenter badge
      const epiStem=new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0,this.groundY(0,0),0),
          new THREE.Vector3(0,this.groundY(0,0)+5.0,0)
        ]),
        new THREE.LineBasicMaterial({color:'#ff3b30',transparent:true,opacity:0.85})
      );
      eqGrp.add(epiStem);

      // 3. Clear, unclipped Epicenter Badge
      const epiLabel=this.label('⚡ EPICENTER (LAND)','#ffffff',{
        fontSize:34,
        paddingX:24,
        paddingY:14,
        bg:'rgba(220,38,38,0.92)',
        border:'#fca5a5',
        borderWidth:2.5
      });
      epiLabel.position.set(0,this.groundY(0,0)+6.2,0);
      const epiHeight=3.5;
      epiLabel.scale.set(epiHeight*epiLabel.userData.aspect,epiHeight,1);
      eqGrp.add(epiLabel);

      // 4. Subsurface Hypocenter (Focal Depth) in the cutaway
      const focalDepthKm=result.parameters.focal_depth_km||10.0;
      const focalDepthSceneY=this.groundY(0,0)-(focalDepthKm*1000.0*this.scale*0.4);
      const clampedHypoY=Math.max(bottom+1.5,focalDepthSceneY);

      // Hypocenter focal point sphere
      const hypoPoint=new THREE.Mesh(
        new THREE.SphereGeometry(0.85,16,12),
        new THREE.MeshBasicMaterial({color:'#ffcc00'})
      );
      hypoPoint.position.set(0,clampedHypoY,0);
      eqGrp.add(hypoPoint);

      // Dashed vertical projection line from hypocenter up to epicenter
      const hypoLine=new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0,clampedHypoY,0),
          new THREE.Vector3(0,this.groundY(0,0),0)
        ]),
        new THREE.LineDashedMaterial({color:'#facc15',dashSize:1.2,gapSize:0.8,transparent:true,opacity:0.8})
      );
      hypoLine.computeLineDistances();
      eqGrp.add(hypoLine);

      // Hypocenter label in cutaway
      const hypoLabel=this.label(`HYPOCENTER (h = ${focalDepthKm} km)`,'#facc15',{
        fontSize:28,
        paddingX:18,
        paddingY:10,
        bg:'rgba(20,16,8,0.88)',
        border:'#eab308',
        borderWidth:1.5
      });
      hypoLabel.position.set(0,clampedHypoY-2.5,0);
      const hypoHeight=2.4;
      hypoLabel.scale.set(hypoHeight*hypoLabel.userData.aspect,hypoHeight,1);
      eqGrp.add(hypoLabel);

      this.local.add(eqGrp);

      // 5. Fault rupture trace along strike angle
      const strikeDeg = result.parameters.fault_strike_deg || 45.0;
      const rad = strikeDeg * Math.PI / 180;
      const faultHalfLen = (result.diagnostics?.rupture_length_km || 15) * 1000 * 0.5 * this.scale;
      const fx1 = -Math.sin(rad) * faultHalfLen, fz1 = -Math.cos(rad) * faultHalfLen;
      const fx2 = Math.sin(rad) * faultHalfLen, fz2 = Math.cos(rad) * faultHalfLen;
      const faultPts = [
        new THREE.Vector3(fx1, this.groundY(fx1/this.scale, -fz1/this.scale) + 0.35, fz1),
        new THREE.Vector3(fx2, this.groundY(fx2/this.scale, -fz2/this.scale) + 0.35, fz2)
      ];
      const faultLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(faultPts), new THREE.LineBasicMaterial({color:'#ff2222', linewidth:3}));
      this.local.add(faultLine);
    }
    if(result.hazard==='cyclone'&&!preview){
      this.cloud=this.particles(6500,'#e2eaec',.38,8);this.local.add(this.cloud);const random=rng(65);this.cloudData=[];for(let i=0;i<6500;i++){const q=random(),arm=i%4,r=12000+Math.pow(q,.62)*115000;this.cloudData.push([r,arm*Math.PI/2+q*4.8+(random()-.5)*.4,random()]);}
      const pts=result.frames.map(f=>new THREE.Vector3(f.center_x_m*this.scale,this.groundY(f.center_x_m,f.center_y_m)+.7,-f.center_y_m*this.scale));const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineDashedMaterial({color:'#ecbca0',dashSize:1.3,gapSize:1,transparent:true,opacity:.6}));line.computeLineDistances();this.local.add(line);
      for(let j=8;j<n;j+=12)for(let i=5;i<n;i+=12){const a=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(g.x_m[i]*this.scale,this.groundY(g.x_m[i],g.y_m[j])+1,-g.y_m[j]*this.scale),2,'#b8dcd8',.7,.35);a.userData.k=j*n+i;a.line.material.transparent=true;a.line.material.opacity=.6;a.cone.material.transparent=true;a.cone.material.opacity=.6;this.arrows.push(a);this.local.add(a);}
    }
    for(const probe of result.probes){
      const grp=new THREE.Group();
      const pin=new THREE.Mesh(new THREE.SphereGeometry(.55,12,8),new THREE.MeshBasicMaterial({color:'#80eed1'}));
      pin.position.y=1;grp.add(pin);
      const stem=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0),new THREE.Vector3(0,3,0)]),new THREE.LineBasicMaterial({color:'#8bd8c6',transparent:true,opacity:.6}));
      grp.add(stem);
      const stationName=probe.name.replace('Station ','');
      const text=this.label(stationName,'#80eed1',{fontSize:44,paddingX:16,paddingY:12,bg:'rgba(11,28,34,0.88)',border:'#80eed1',borderWidth:2});
      text.position.y=4.8;
      const h=3.2;
      text.scale.set(h*text.userData.aspect,h,1);
      grp.add(text);
      grp.position.set(probe.x_m*this.scale,0,-probe.y_m*this.scale);
      this.local.add(grp);
      this.stationMeshes.push(grp);
    }
    if(result.diagnostics?.source){
      const source=result.diagnostics.source;
      const srcGrp=new THREE.Group();
      const marker=this.label('TSUNAMI RUPTURE SOURCE','#ffd19a',{fontSize:30,paddingX:22,paddingY:12,bg:'rgba(28,22,14,0.90)',border:'#f59e0b',borderWidth:2});
      marker.position.set(0,5.2,0);
      const h=3.2;
      marker.scale.set(h*marker.userData.aspect,h,1);
      srcGrp.add(marker);
      const ring=new THREE.Mesh(new THREE.RingGeometry(1.6,2.2,36),new THREE.MeshBasicMaterial({color:'#f59e0b',side:THREE.DoubleSide,transparent:true,opacity:0.85}));
      ring.rotation.x=-Math.PI/2;
      ring.position.y=0.5;
      srcGrp.add(ring);
      srcGrp.position.set(source.x_m*this.scale,0,-source.y_m*this.scale);
      this.local.add(srcGrp);
    }
    this.probeRing=new THREE.Mesh(new THREE.RingGeometry(1.2,1.55,40),new THREE.MeshBasicMaterial({color:'#7cf2d1',side:THREE.DoubleSide,transparent:true,opacity:.9}));this.probeRing.rotation.x=-Math.PI/2;this.local.add(this.probeRing);
    this.buildGlobeField();this.setFrame(0);this.setProbe(result.probes[1]||result.probes[0]);this.home();
  }
  label(text,color='#d8fff5',options={}){
    const fontSize=options.fontSize||48;
    const paddingX=options.paddingX||28;
    const paddingY=options.paddingY||16;
    const badge=options.badge!==false;
    const bg=options.bg||'rgba(11,22,32,0.88)';
    const border=options.border||color;
    const borderWidth=options.borderWidth!==undefined?options.borderWidth:3;

    const measureCanvas=document.createElement('canvas');
    const measureCtx=measureCanvas.getContext('2d');
    measureCtx.font=`600 ${fontSize}px sans-serif`;
    const textMetrics=measureCtx.measureText(text);
    const textWidth=Math.ceil(textMetrics.width);

    const rawWidth=Math.max(80,textWidth+paddingX*2);
    const rawHeight=Math.max(64,fontSize+paddingY*2);

    const scaleFactor=2;
    const canvas=document.createElement('canvas');
    canvas.width=rawWidth*scaleFactor;
    canvas.height=rawHeight*scaleFactor;
    const c=canvas.getContext('2d');
    c.scale(scaleFactor,scaleFactor);

    if(badge){
      c.fillStyle=bg;
      c.strokeStyle=border;
      c.lineWidth=borderWidth;
      const radius=Math.min(14,rawHeight/2);
      c.beginPath();
      if(c.roundRect){
        c.roundRect(borderWidth,borderWidth,rawWidth-borderWidth*2,rawHeight-borderWidth*2,radius);
      }else{
        c.rect(borderWidth,borderWidth,rawWidth-borderWidth*2,rawHeight-borderWidth*2);
      }
      c.fill();
      if(borderWidth>0)c.stroke();
    }

    c.fillStyle=color;
    c.font=`600 ${fontSize}px sans-serif`;
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillText(text,rawWidth/2,rawHeight/2);

    const tex=new THREE.CanvasTexture(canvas);
    tex.colorSpace=THREE.SRGBColorSpace;
    const mat=new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false});
    mat.userData.ownedMap=true;
    const sprite=new THREE.Sprite(mat);
    sprite.userData.aspect=rawWidth/rawHeight;
    sprite.userData.width=rawWidth;
    sprite.userData.height=rawHeight;
    return sprite;
  }
  particles(count,color,alpha,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));const random=rng(15),s=new Float32Array(count);for(let i=0;i<count;i++)s[i]=.5+random();g.setAttribute('pointScale',new THREE.BufferAttribute(s,1));return new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tint:{value:new THREE.Color(color)},alpha:{value:alpha},pointSize:{value:size}},vertexShader:'attribute float pointScale; uniform float pointSize; varying float shade; void main(){shade=.7+clamp(position.y*.05,0.,.5)+pointScale*.08;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(pointSize*pointScale*210./(-p.z),1.,60.);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 tint;uniform float alpha;varying float shade;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d*d,2.5)*alpha;gl_FragColor=vec4(tint*shade,a);}'}));}
  fieldColor(value){
    const r=this.result;
    if(r.hazard==='dust'){
      const f=clamp(value/Math.max(r.summary.max,1e-9),0,1);
      return new THREE.Color('#bc9a65').lerp(SAND,Math.sqrt(f));
    }
    if(r.hazard==='tornado'){
      const f=clamp(value/Math.max(r.summary.max,1e-9),0,1);
      if(f<0.3) return new THREE.Color('#38bdf8').lerp(new THREE.Color('#facc15'), f/0.3);
      if(f<0.7) return new THREE.Color('#facc15').lerp(new THREE.Color('#ef4444'), (f-0.3)/0.4);
      return new THREE.Color('#ef4444').lerp(new THREE.Color('#7c3aed'), (f-0.7)/0.3);
    }
    if(r.hazard==='earthquake'){
      const bound=Math.max(r.summary.peak_abs,1e-4);
      const q=clamp(value/bound,-1,1);
      return q<0
        ? new THREE.Color('#38bdf8').lerp(new THREE.Color('#1e40af'),Math.abs(q))
        : new THREE.Color('#fef08a').lerp(new THREE.Color('#dc2626'),Math.abs(q));
    }
    const bound=Math.max(r.summary.peak_abs,.05),q=clamp(value/bound,-1,1);
    return SEA.clone().lerp(q<0?COLD:WARM,Math.pow(Math.abs(q),.72));
  }
  buildGlobeField(){
    const r=this.result,isLand=r.hazard==='dust'||r.hazard==='tornado'||r.hazard==='earthquake',g=this.gridGeometry(!isLand),p=g.attributes.position;
    this.globeBase=[];const lat=r.center.lat,lon=r.center.lon;
    for(let j=0;j<r.grid.ny;j++)for(let i=0;i<r.grid.nx;i++){
      const v=this.geo(r.grid.latitude_deg[j],r.grid.longitude_deg[i],1);
      this.globeBase.push(v);
      p.setXYZ(j*r.grid.nx+i,...v.clone().multiplyScalar(40.2).toArray());
    }
    g.computeVertexNormals();
    this.globeField=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    this.globeOverlay.add(this.globeField);
    this.globeField.visible=!r.preview;
    const anchor=this.geo(lat,lon,40.5),ring=new THREE.Mesh(new THREE.RingGeometry(1.25,1.4,80),new THREE.MeshBasicMaterial({color:'#7ce8ca',transparent:true,opacity:.9,side:THREE.DoubleSide}));ring.position.copy(anchor);ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),anchor.clone().normalize());this.globeOverlay.add(ring);
  }
  setGain(g){this.gain=g;this.setFrame(this.frame);}
  setFrame(f){if(!this.result)return;this.frame=clamp(f,0,60);const a=Math.floor(this.frame),b=Math.min(a+1,60),u=this.frame-a,r=this.result,A=r.frames[a],B=r.frames[b];this.values=A.values.map((v,i)=>mix(v,B.values[i],u));this.time=mix(r.time_s[a],r.time_s[b],u);
    const isLand=r.hazard==='dust'||r.hazard==='tornado'||r.hazard==='earthquake';
    const mesh=isLand?this.surface:this.water;
    if(mesh){
      const p=mesh.geometry.attributes.position,col=mesh.geometry.attributes.color;
      for(let k=0;k<p.count;k++){
        const v=this.values[k];
        p.setY(k,isLand?this.groundY(r.grid.x_m[k%r.grid.nx],r.grid.y_m[Math.floor(k/r.grid.nx)])+(r.hazard==='earthquake'?v*this.scale*this.gain+.15:.12):.15+v*this.scale*this.gain);
        const c=this.fieldColor(v);col.setXYZ(k,c.r,c.g,c.b);
        if(isLand){
          mesh.geometry.attributes.opacity.setX(k,r.hazard==='tornado'?0.85*clamp(v/Math.max(r.summary.max,1e-9),0,1):(r.hazard==='earthquake'?Math.min(0.9,1.4*Math.abs(v)/Math.max(r.summary.peak_abs,1e-4)):.7*Math.sqrt(clamp(v/Math.max(r.summary.max,1e-9),0,1))));
        }
      }
      p.needsUpdate=true;col.needsUpdate=true;
      if(isLand)mesh.geometry.attributes.opacity.needsUpdate=true;else mesh.geometry.computeVertexNormals();
    }
    const gp=this.globeField.geometry.attributes.position,gc=this.globeField.geometry.attributes.color;
    for(let k=0;k<gp.count;k++){
      const c=this.fieldColor(this.values[k]);gc.setXYZ(k,c.r,c.g,c.b);
      const d=this.globeBase[k].clone().multiplyScalar(40.22+Math.max(0,this.values[k])*((isLand||r.preview)?0:.018));
      gp.setXYZ(k,d.x,d.y,d.z);
    }
    gp.needsUpdate=gc.needsUpdate=true;
    if(this.waterEdges){const p=this.waterEdges.geometry.attributes.position;this.waterEdges.userData.ids.forEach((k,i)=>{if(k>=0)p.setY(i,.15+this.values[k]*this.scale*this.gain);});p.needsUpdate=true;}
    if(this.dust){const m={};for(const key of Object.keys(A.moments))m[key]=mix(A.moments[key],B.moments[key],u);const p=this.dust.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=m.cx_m+this.samples[3*i]*m.sx_m,y=m.cy_m+this.samples[3*i+1]*m.sy_m,z=Math.abs(m.cz_m+this.samples[3*i+2]*m.sz_m);const visible=Math.abs(x)<r.grid.length_m/2&&Math.abs(y)<r.grid.length_m/2;p.setXYZ(i,x*this.scale,visible?this.groundY(x,y)+z*this.scale*this.gain:-1000,-y*this.scale);}p.needsUpdate=true;this.dust.material.uniforms.alpha.value=.11*m.mass_kg/r.parameters.mass_kg;}
    if(this.cloud){const cx=mix(A.center_x_m,B.center_x_m,u),cy=mix(A.center_y_m,B.center_y_m,u),p=this.cloud.geometry.attributes.position;for(let i=0;i<p.count;i++){const [rad,angle,h,z]=this.cloudData[i],R=r.parameters.radius_km*1000,q=rad/R,v=r.parameters.wind_m_s*q*Math.exp(.5*(1-q*q)),theta=(r.center.lat>=0?1:-1)*(angle+v/Math.max(rad,1)*this.time);const x=cx+rad*Math.cos(theta),y=cy+rad*Math.sin(theta);p.setXYZ(i,x*this.scale,this.groundY(x,y)+(1700+3500*h+1500*Math.exp(-q))*this.scale*3,-y*this.scale);}p.needsUpdate=true;for(const arr of this.arrows){const k=arr.userData.k,wx=mix(A.wind_u_m_s[k],B.wind_u_m_s[k],u),wy=mix(A.wind_v_m_s[k],B.wind_v_m_s[k],u),speed=Math.hypot(wx,wy);arr.visible=speed>.2;if(arr.visible){arr.setDirection(new THREE.Vector3(wx,0,-wy).normalize());arr.setLength(1+speed*.08,.7,.35);}}}
    if(this.tornadoFunnel){
      const cx=mix(A.center_x_m,B.center_x_m,u),cy=mix(A.center_y_m,B.center_y_m,u);
      const gy=this.groundY(cx,cy);
      this.tornadoFunnel.position.set(cx*this.scale,gy+21,-cy*this.scale);
      this.tornadoFunnel.rotation.y=this.time*6.5;
      if(this.tornadoDebris){
        const dp=this.tornadoDebris.geometry.attributes.position;
        for(let i=0;i<dp.count;i++){
          const angle=this.time*8.5+(i*0.12);
          const rad=1.5+Math.sin(i*17)*5.5;
          const h=(i%50)*0.35;
          dp.setXYZ(i,(cx+rad*Math.cos(angle))*this.scale,gy+h,-(cy+rad*Math.sin(angle))*this.scale);
        }
        dp.needsUpdate=true;
      }
    }
    this.result.probes.forEach((probe,i)=>{const k=probe.j*r.grid.nx+probe.i;this.stationMeshes[i].position.y=(isLand||r.preview)?this.groundY(probe.x_m,probe.y_m):.3+this.values[k]*this.scale*this.gain;});if(this.probe)this.positionProbe();
  }
  setProbe(probe){if(!probe)return;this.probe=probe;this.positionProbe();}
  positionProbe(){const k=this.probe.j*this.result.grid.nx+this.probe.i;const isLand=this.result.hazard==='dust'||this.result.hazard==='tornado'||this.result.hazard==='earthquake';this.probeRing.position.set(this.probe.x_m*this.scale,(isLand||this.result.preview)?this.groundY(this.probe.x_m,this.probe.y_m)+.2:.45+this.values[k]*this.scale*this.gain,-this.probe.y_m*this.scale);}
  setMode(mode){this.mode=mode;this.local.visible=mode==='local';this.world.visible=mode==='globe';this.scene.fog=mode==='local'?new THREE.FogExp2('#0b1620',.0019):null;this.home();}
  setBasemap(mode){
    this.basemapMode=mode;
    if(!this.terrain||!this.result)return;
    const g=this.result.grid;
    const targetUrl=(mode==='satellite'&&g.geography.satellite_texture_url)?g.geography.satellite_texture_url:g.geography.texture_url;
    new THREE.TextureLoader().load(targetUrl,(newTex)=>{
      newTex.colorSpace=THREE.SRGBColorSpace;
      newTex.anisotropy=this.renderer.capabilities.getMaxAnisotropy();
      if(this.terrain.material.map&&this.terrain.material.userData.ownedMap){
        this.terrain.material.map.dispose();
      }
      this.terrain.material.map=newTex;
      this.terrain.material.needsUpdate=true;
    });
  }
  home(){this.controls.target.set(0,this.mode==='local'&&this.result?this.groundY(0,0):0,0);const aspectScale=Math.max(1,1.15/this.camera.aspect);if(this.mode==='globe'){const c=this.result?.center||{lat:4,lon:94};this.camera.position.copy(this.geo(c.lat+12,c.lon+18,142*aspectScale));this.controls.minDistance=49;this.controls.maxDistance=300;this.controls.maxPolarAngle=Math.PI;this.controls.enablePan=false;}else{this.camera.position.set(126,105,140).multiplyScalar(aspectScale).add(this.controls.target);this.controls.minDistance=45;this.controls.maxDistance=400;this.controls.maxPolarAngle=Math.PI*.48;this.controls.enablePan=true;}this.camera.lookAt(this.controls.target);this.controls.update();}
  pick(e){if(!this.result)return;const rect=this.renderer.domElement.getBoundingClientRect(),v=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);this.raycaster.setFromCamera(v,this.camera);if(this.mode==='globe'){const hit=this.raycaster.intersectObject(this.earth)[0];if(hit){const p=hit.point.clone().normalize();this.onPick({lat:Math.asin(p.y)*180/Math.PI,lon:Math.atan2(-p.z,p.x)*180/Math.PI,globe:true});}}else{const hit=this.raycaster.intersectObject(this.water||this.surface||this.terrain)[0]||this.raycaster.intersectObject(this.terrain)[0];if(hit)this.onPick({x:hit.point.x/this.scale,y:-hit.point.z/this.scale});}}
  render(){this.controls.update();if(this.mode==='local'){const o=new THREE.Vector3(0,0,0).project(this.camera),n=new THREE.Vector3(0,0,-50).project(this.camera),arrow=this.container.querySelector('.axis-info>span');if(arrow)arrow.style.transform=`rotate(${Math.atan2(n.x-o.x,n.y-o.y)}rad)`;}this.renderer.render(this.scene,this.camera);}
  capture(){this.render();return this.renderer.domElement.toDataURL('image/png');}
}
