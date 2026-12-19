import {commands,lighting,heartWave} from './assets/eggs.js';
import {corneDisplays} from './assets/corne.js';
import * as THREE from './vendor/three/three.module.js';
import { RoomEnvironment } from './vendor/three/addons/environments/RoomEnvironment.js';

import { GLTFLoader } from './vendor/three/addons/loaders/GLTFLoader.js';

import {createPlayer} from './assets/switches.js';
import {createHands} from './assets/hands.js';
import {initMobile} from './assets/mobile.js';
import {initTravel} from './assets/travel.js';
import {preferences,remember} from './assets/preferences.js';

const settings=document.querySelector('#settingsPanel');
for(const id of ['volume','glowMode','glowColor','handsToggle','travelToggle','rgbToggle','trailPosition']){
  const control=document.getElementById(id);
  if(control.type==='checkbox')control.checked=preferences[id];
  else control.value=preferences[id];
}
document.querySelector('#volumeValue').value=preferences.volume+'%';
for(const option of settings.querySelectorAll('.sound-option')){
  option.classList.toggle('selected',option.dataset.sound===preferences.sound);
}
settings.addEventListener('input',({target})=>{
  if(target.type==='checkbox')remember(target.id,target.checked);
  else if(target.id==='volume')remember('volume',target.valueAsNumber);
  else if(target.id==='glowColor'||target.id==='glowMode')remember(target.id,target.value);
});
const travel=initTravel();
let hands, handsLoading, player;
const voices=new Map();
let activeProfile=preferences.sound, volume=preferences.volume/100, rgb=preferences.rgbToggle;
const held=new Set(), meshesByCode=new Map(), hitTargets=[];
let audioContext;
const sceneRoot=document.querySelector('#scene');
const room=sceneRoot.closest('.room');
const scene=new THREE.Scene(); scene.background=new THREE.Color('#c7a277');
const camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.up.set(0,0,1);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.domElement.setAttribute('aria-hidden','true');sceneRoot.append(renderer.domElement);
const sky=new THREE.HemisphereLight('#fff4df','#45372b',.74);
scene.add(sky);
const pmremGenerator=new THREE.PMREMGenerator(renderer);
const roomEnvironment=new RoomEnvironment();
const environmentTarget=pmremGenerator.fromScene(roomEnvironment,.04);
scene.environment=environmentTarget.texture;
scene.environmentIntensity=.23;
roomEnvironment.dispose();pmremGenerator.dispose();
const keyLight=new THREE.DirectionalLight('#ffe3bd',1.65);keyLight.position.set(-7,2,6);keyLight.castShadow=true;keyLight.shadow.mapSize.set(2048,2048);keyLight.shadow.camera.left=-8;keyLight.shadow.camera.right=8;keyLight.shadow.camera.top=8;keyLight.shadow.camera.bottom=-8;keyLight.shadow.camera.far=21;keyLight.shadow.normalBias=.003;keyLight.shadow.radius=4;keyLight.shadow.bias=-.00012;scene.add(keyLight);
const fill=new THREE.DirectionalLight('#c8d6e8',0.78);fill.position.set(5,2,6);scene.add(fill);

const lamp = new THREE.PointLight('#ffbd7b', 61, 14, 2);
lamp.position.set(-6.4, 2.5, 3.4);
scene.add(lamp);
const notice=document.createElement('div');
notice.className='egg-notice';
notice.setAttribute('role','status');
notice.hidden=true;
room.append(notice);
let hearts, noticeTimer;
const eggs=commands(action=>{
  displays?.effect(action);
  if(action==='on'||action==='off'){
    notice.textContent=action==='on'?'✦ Easter eggs on':'Easter eggs off';
    notice.hidden=false;
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>notice.hidden=true,1600);
  }
  switch(action){
    case 'off':
      lights.set(null);
      hearts?.stop();
      hands?.cancelSlam();
      break;
    case 'love':
      hearts??=heartWave(scene);
      hearts.launch(meshesByCode);
      break;
    case 'rage':
      if(hands)hands.slam();
      else updateHands().then(()=>{if(eggs.enabled)hands?.slam();});
      break;
    case 'night': lights.set(true);break;
    case 'day': lights.set(false);break;
  }
});

function woodTexture(){
 const c=document.createElement('canvas');c.width=2048;c.height=1024;
 const g=c.getContext('2d');g.fillStyle='#d5b88f';g.fillRect(0,0,c.width,c.height);
 const plankHeight=256;
 for(let plank=0;plank<4;plank++){
  const y=plank*plankHeight,h=plankHeight-3;
  const tones=[['#ddc39d','#d5b58a'],['#d8bb93','#d1b187'],['#dfc49e','#d6b88e'],['#d9bb91','#cfaf83']][plank];
  const grad=g.createLinearGradient(0,y,0,y+h);grad.addColorStop(0,tones[0]);grad.addColorStop(.5,tones[1]);grad.addColorStop(1,tones[0]);g.fillStyle=grad;g.fillRect(0,y,c.width,h);
  g.strokeStyle='#80644424';g.lineWidth=2;g.beginPath();g.moveTo(0,y+h);g.lineTo(c.width,y+h);g.stroke();
  for(let i=0;i<660;i++){
   const x=Math.random()*c.width,yy=y+Math.random()*h,len=80+Math.random()*620;
   g.strokeStyle=Math.random()>.54?'#60381c24':'#fff2d638';g.lineWidth=.45+Math.random()*1.2;
   g.beginPath();g.moveTo(x,yy);g.bezierCurveTo(x+len*.28,yy-2,x+len*.68,yy+2,x+len,yy+(Math.random()-.5)*4);g.stroke();
  }
  if(plank%2===0){
   const kx=260+Math.random()*1500,ky=y+70+Math.random()*115;
   for(let ring=0;ring<5;ring++){g.strokeStyle=`rgba(105,76,45,${.075-ring*.009})`;g.lineWidth=1;g.beginPath();g.ellipse(kx,ky,7+ring*5,2+ring*1.8,-.02,0,Math.PI*2);g.stroke();}
  }
 }
 const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(10,9);tex.offset.set(.5,.5);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=renderer.capabilities.getMaxAnisotropy();return tex;
}
const desk=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({map:woodTexture(),color:'#b69b80',roughness:.64}));desk.position.z=-.26;desk.receiveShadow=true;scene.add(desk);
const lights=lighting(scene,sky,keyLight,fill,lamp,desk);
// glTF is Y-up in metres. The desk is Z-up with a .68 unit key pitch.
const layouts={
  corne:{units:16,count:42,label:"Corne split",displays:corneDisplays},
  ansi:{units:15,count:61,size:60},
  tkl:{units:18.25,count:87,size:80},
  full:{units:22.5,count:104,size:100}
};
const picker=document.querySelector('#layout');
const status=document.querySelector('#layoutStatus');
let board, current, displays;
async function loadBoard(name){
  picker.disabled=true;
  status.textContent='Loading keyboard…';
  try{
    const config=layouts[name];
    const url=new URL('./assets/'+name+'.glb',import.meta.url);
    const {scene:next}=await new GLTFLoader().loadAsync(url.href);
    next.scale.setScalar(.68/.01905);
    next.rotation.x=Math.PI/2;
    next.position.z=desk.position.z;
    const keys=new Map();
    next.traverse(obj=>{
      if(!obj.isMesh)return;
      const {code}=obj.userData;
      obj.castShadow=!obj.name.startsWith('Print_');
      obj.receiveShadow=true;
      if(!code)return;
      if(keys.has(code))throw Error('Duplicate key '+code);
      obj.material=obj.material.clone();
      obj.userData.rest=obj.position.y;
      keys.set(code,obj);
    });
    if(keys.size!==config.count)throw Error('Incomplete keyboard');
    const screens=config.displays?.(next);
    if(board){
      [...held].forEach(release);
      pointerCode=null;
      scene.remove(board);
      board.traverse(obj=>{
        if(obj.isMesh){obj.material.map?.dispose();obj.geometry.dispose();obj.material.dispose();}
      });
      for(const bar of meters.values())bar.remove();
      meters.clear();
    }
    displays=screens;
    eggs.reset();
    if(eggs.enabled)displays?.effect('on');
    board=next;
    scene.add(board);
    board.updateMatrixWorld(true);
    meshesByCode.clear();
    for(const [code,key] of keys)meshesByCode.set(code,key);
    hitTargets.splice(0,hitTargets.length,...keys.values());
    current=name;
    picker.value=name;
    status.textContent=(config.label||config.size+'% ANSI')+' · '+config.count+' keys';
    contact.visible=name!=='corne';
    contact.scale.set(config.units/15,name==='ansi'?1:1.28,1);
    hands?.align();
    resize();
  }finally{
    picker.disabled=false;
  }
}
// Soft occlusion under the chassis supplements the direct light shadow.
const mask = document.createElement('canvas');
mask.width = 1024;
mask.height = 460;
const ctx = mask.getContext('2d');
ctx.filter = 'blur(16px)';
ctx.fillRect(64, 72, 896, 316);
const contact = new THREE.Mesh(new THREE.PlaneGeometry(11.9, 5.35),
  new THREE.MeshBasicMaterial({ map:new THREE.CanvasTexture(mask), color:0x201005,
    transparent:true, opacity:.76, depthWrite:false }));
contact.position.set(.045,-.055,desk.position.z+.001);
scene.add(contact);
try{await loadBoard(preferences.layout);}
catch(error){
  if(preferences.layout==='ansi')throw error;
  await loadBoard('ansi');
  status.textContent='Saved layout unavailable · using 60%';
}
document.querySelector('#sceneFallback')?.remove();
picker.addEventListener('change',async()=>{
  try{
    await loadBoard(picker.value);
    remember('layout',current);
  }catch(error){
    picker.value=current;
    status.textContent='Could not load layout. Please retry.';
    console.error(error);
  }
});

const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
function resize(){
  const w=sceneRoot.clientWidth, canvasHeight=sceneRoot.clientHeight;
  const h=room.clientHeight;
  if(!w||!h||!canvasHeight)return;
  const aspect=w/h;
  const size=renderer.getSize(new THREE.Vector2());
  if(size.width!==w||size.height!==canvasHeight)renderer.setSize(w,canvasHeight,false);
  // Keep the desk edge-to-edge while aiming at the visible area above the IME.
  const compact=room.classList.contains('mobile-compact');
  const top=room.getBoundingClientRect().top-sceneRoot.getBoundingClientRect().top;
  camera.setViewOffset(w,h,0,(compact?h*.105:0)-top,w,canvasHeight);
  camera.fov=aspect<.75 ? 30 : 14;
  const width=Math.max(12.95*layouts[current].units/15, (layouts[current].units<=16?6.2:7.8)*aspect*(compact?1.27:1));
  const distance=width/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*aspect);
  camera.position.set(0,-distance*.68,distance*.7332);
  camera.lookAt(0,0,0);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(sceneRoot);
resize();
function activateAudio(){
  if(!player){
    audioContext=new AudioContext({latencyHint:'interactive'});
    player=createPlayer(audioContext,volume);
    player.warm(activeProfile);
  }
  if(audioContext.state==='suspended')audioContext.resume();
}
const glowMode=document.querySelector('#glowMode');
const glowColor=document.querySelector('#glowColor');
function illuminate(key){
  if(glowMode.value==='fixed') key.material.emissive.set(glowColor.value);
  else key.material.emissive.setHSL(Math.random(),.84,.48);
  key.material.emissiveIntensity=rgb ? .85 : 0;
}
function refreshGlow(){
  document.querySelector('#glowOptions').hidden=!rgb;
  glowColor.hidden=glowMode.value!=='fixed';
  for(const key of hitTargets){
    if(held.has(key.userData.code))illuminate(key);
    else key.material.emissiveIntensity=0;
  }
}
glowMode.addEventListener('change',refreshGlow);
glowColor.addEventListener('input',refreshGlow);
document.querySelector('#rgbToggle').addEventListener('change',e=>{
  rgb=e.target.checked;
  refreshGlow();
});
refreshGlow();
const handsToggle=document.querySelector('#handsToggle');
async function updateHands(){
  try{
    handsLoading??=createHands(scene,meshesByCode);
    hands=await handsLoading;
  }catch(error){
    handsLoading=null;
    handsToggle.checked=false;
    console.error('Could not load hands',error);
    return;
  }
  hands.visible=handsToggle.checked;
  if(handsToggle.checked)for(const code of held)hands.press(code);
}
handsToggle.addEventListener('change',updateHands);
if(handsToggle.checked)updateHands();
const trail=document.querySelector('#keyTrail');
const trailPosition=document.querySelector('#trailPosition');
function setTrailPosition(position){
  trail.dataset.position=position;
  trail.hidden=position==='off';
}
setTrailPosition(preferences.trailPosition);
trailPosition.addEventListener('change',()=>{
  setTrailPosition(trailPosition.value);
  remember('trailPosition',trailPosition.value);
});
const trailSymbols={
  ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→',Tab:'⇥',CapsLock:'⇪',
  ControlLeft:'⌃',ControlRight:'⌃',MetaRight:'⌘',NumpadEnter:'↵',
  PageUp:'⇞',PageDown:'⇟',Home:'↖',End:'↘',PrintScreen:'Prt',ScrollLock:'Scr',Pause:'Pau'
};
function showKey({code,label}){
  const cell=document.createElement('span');
  cell.className='trail-key';
  if(code==='Space'){
    cell.setAttribute('role','img');
    cell.setAttribute('aria-label','Space');
    cell.classList.add('trail-space');
  }else{
    cell.textContent=trailSymbols[code]??(label.length===1?label.toUpperCase():label);
  }
  if(trail.childElementCount===9)trail.firstElementChild.remove();
  trail.append(cell);
  trail.classList.add('has-keys');
  let age=0;
  for(let key=cell;key;key=key.previousElementSibling){
    key.style.opacity=String(Math.pow(.8,age++));
  }
}
function press(code,typedCode=code){
  const key=meshesByCode.get(code);
  if(!key||held.has(code))return;
  held.add(code);
  displays?.press(code);
  eggs.press(typedCode);
  // Give the matching HID packet one frame to arrive before digital fallback.
  key.userData.downAt=performance.now();
  if(!travel.connected||pointerCode===code)key.position.y=key.userData.rest-.0028;
  illuminate(key);
  hands?.press(code);
  showKey(key.userData);
  if(volume>0){
    activateAudio();
    const pan=key.position.x*1.55;
    voices.set(code,{profile:activeProfile,pan});
    player.play(activeProfile,false,code,pan);
  }
}
function release(code){
  if(!held.delete(code))return;
  hands?.release(code);
  const voice=voices.get(code);
  if(voice&&volume>0)player.play(voice.profile,true,code,voice.pan);
  voices.delete(code);
}
const mobileInput=initMobile({press,release,held,meshesByCode,activateAudio,resize,interrupt:eggs.reset});
document.addEventListener('keydown',e=>{
  // Virtual keyboards may send both key events and editable text. Use the
  // committed edit for text, including IME input, and keep shortcuts native.
  if(e.target===mobileInput && (e.isComposing||e.keyCode===229||e.key.length===1||
      ['Enter','Backspace','Delete','Escape','Tab'].includes(e.key)))return;
  if(e.repeat)return;
  if((panel.contains(e.target)&&panel.classList.contains('open'))||
      ((e.metaKey||e.ctrlKey||e.altKey)&&!(/^(Meta|Control|Alt)/.test(e.code)))){
    eggs.reset();
    return;
  }
  if(!meshesByCode.has(e.code)){
    eggs.reset();
    return;
  }
  e.preventDefault();
  const typed=e.key?.length===1 ? 'Key'+e.key.toUpperCase() : e.code;
  press(e.code,typed);
});
document.addEventListener('keyup',e=>release(e.code));window.addEventListener('blur',()=>{eggs.reset();[...held].forEach(release);});
let pointerCode=null;
renderer.domElement.addEventListener('lostpointercapture',()=>{
  if(pointerCode)release(pointerCode);
  pointerCode=null;
});
renderer.domElement.addEventListener('pointerdown',e=>{const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const found=raycaster.intersectObjects(hitTargets,false)[0];if(found){pointerCode=found.object.userData.code;press(pointerCode);renderer.domElement.setPointerCapture(e.pointerId)}});
renderer.domElement.addEventListener('pointerup',e=>{if(renderer.domElement.hasPointerCapture(e.pointerId))renderer.domElement.releasePointerCapture(e.pointerId);if(pointerCode){release(pointerCode);pointerCode=null}});
renderer.domElement.addEventListener('pointermove',e=>{const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(hitTargets,false)[0];renderer.domElement.style.cursor=hit?'pointer':'default'});
const settingsButton=document.querySelector('#settingsButton'),panel=document.querySelector('#settingsPanel');function setPanel(open){panel.classList.toggle('open',open);panel.setAttribute('aria-hidden',String(!open));panel.toggleAttribute('inert',!open);settingsButton.setAttribute('aria-expanded',String(open));settingsButton.setAttribute('aria-label',open?'Close settings':'Open settings')};settingsButton.addEventListener('click',()=>setPanel(!panel.classList.contains('open')));document.querySelector('#closeSettings').addEventListener('click',()=>setPanel(false));document.addEventListener('pointerdown',e=>{if(panel.classList.contains('open')&&!panel.contains(e.target)&&!settingsButton.contains(e.target))setPanel(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape')setPanel(false)});
document.querySelectorAll('.sound-option').forEach(button=>button.addEventListener('click',()=>{document.querySelector('.sound-option.selected')?.classList.remove('selected');button.classList.add('selected');activeProfile=button.dataset.sound;
  remember('sound',activeProfile);
  activateAudio();
  const profile=activeProfile;
  player.warm(profile).then(()=>{
    if(profile!==activeProfile)return;
    player.play(profile);
    player.play(profile,true,'',0,.095);
  })}));
document.querySelector('#volume').addEventListener('input',e=>{volume=Number(e.target.value)/100;player?.volume(volume);document.querySelector('#volumeValue').value=`${e.target.value}%`});document.querySelector('#clearFeed').addEventListener('click',()=>{eggs.reset();displays?.reset();trail.replaceChildren();trail.classList.remove('has-keys')});
// Project onto the right edge of each moving cap, leaving the legend clear.
const meterLayer=document.querySelector('#travelMeters');
const meters=new Map();
const anchor=new THREE.Vector3();
function drawDepths(){
  const readings=travel.indicators;
  for(const [code,bar] of meters){
    if(!readings?.has(code)){
      bar.remove();
      meters.delete(code);
    }
  }
  if(!readings?.size)return;
  for(const [code,depth] of readings){
    const key=meshesByCode.get(code);
    if(!key)continue;
    let bar=meters.get(code);
    if(!bar){
      bar=document.createElement('div');
      bar.className='key-depth';
      bar.setAttribute('role','meter');
      bar.setAttribute('aria-label',code+' travel');
      bar.setAttribute('aria-valuemin','0');
      bar.setAttribute('aria-valuemax','100');
      bar.append(document.createElement('i'));
      meterLayer.append(bar);
      meters.set(code,bar);
    }
    if(!key.geometry.boundingBox)key.geometry.computeBoundingBox();
    const max=key.geometry.boundingBox.max;
    anchor.set(max.x-.0045,max.y,0).applyMatrix4(key.matrixWorld).project(camera);
    bar.style.left=(anchor.x+1)*50+'%';
    bar.style.top=(1-anchor.y)*50+'%';
    bar.firstChild.style.transform='scaleY('+depth+')';
    bar.setAttribute('aria-valuenow',Math.round(depth*100));
  }
}
const timer=new THREE.Timer();
function frame(){
  requestAnimationFrame(frame);
  timer.update();
  const dt=Math.min(timer.getDelta(),.05);
  const now=performance.now();
  lights.update(now,dt);
  hearts?.update(now);
  displays?.update(now,lights.period);
  const impact=hands?.update(dt) || 0;

  for(const key of hitTargets){
    const down=held.has(key.userData.code);
    if(!down)key.material.emissiveIntensity*=Math.exp(-13*dt);
    // Analog snapshots drive motion even before the OS actuation event.
    const measured=pointerCode===key.userData.code ? undefined : travel.depth(key.userData.code);
    const waiting=down && travel.connected && performance.now()-key.userData.downAt<18 && !pointerCode;
    const digital=down && !waiting ? .0028 : 0;
    const slam=impact && /^(Key[ASDFGHJKLZXCVBNM]|Semicolon|Comma|Period)$/.test(key.userData.code);
    const target=key.userData.rest-Math.max(slam ? impact*.0033 : 0,measured===undefined ? digital : measured*.0033);
    key.position.y=THREE.MathUtils.damp(key.position.y,target,measured===undefined?19:95,dt);
  }
  renderer.render(scene,camera);
  drawDepths();
}
frame();
