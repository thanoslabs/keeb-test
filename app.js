import * as THREE from './vendor/three/three.module.js';
import { RoomEnvironment } from './vendor/three/addons/environments/RoomEnvironment.js';

const rows = [
  [{label:'esc',code:'Escape',width:1.25},...'1234567890'.split('').map((x,i)=>({label:x,code:`Digit${x}`,sub:'!@#$%^&*('[i]})),{label:'−',code:'Minus',sub:'_'},{label:'=',code:'Equal',sub:'+'},{label:'⌫',code:'Backspace',width:2}],
  [{label:'tab',code:'Tab',width:1.5},...'QWERTYUIOP'.split('').map(x=>({label:x,code:`Key${x}`})),{label:'[',code:'BracketLeft',sub:'{'},{label:']',code:'BracketRight',sub:'}'},{label:'\\',code:'Backslash',sub:'|',width:1.5}],
  [{label:'caps',code:'CapsLock',width:1.75},...'ASDFGHJKL'.split('').map(x=>({label:x,code:`Key${x}`})),{label:';',code:'Semicolon',sub:':'},{label:"'",code:'Quote',sub:'"'},{label:'↵',code:'Enter',width:2.25}],
  [{label:'⇧',code:'ShiftLeft',width:2.25},...'ZXCVBNM'.split('').map(x=>({label:x,code:`Key${x}`})),{label:',',code:'Comma',sub:'<'},{label:'.',code:'Period',sub:'>'},{label:'/',code:'Slash',sub:'?'},{label:'⇧',code:'ShiftRight',width:2.75}],
  [{label:'ctrl',code:'ControlLeft',width:1.25},{label:'⌘',code:'MetaLeft',width:1.25},{label:'alt',code:'AltLeft',width:1.25},{label:'',code:'Space',width:6.25},{label:'alt',code:'AltRight',width:1.25},{label:'fn',code:'Fn',width:1.25},{label:'☰',code:'ContextMenu',width:1.25},{label:'ctrl',code:'ControlRight',width:1.25}]
];
const soundProfiles = {thocky:'topre',clacky:'mxbrown',clicky:'mxblue',creamy:'cream'};
let activeProfile='thocky', volume=.65, rgb=true;
const held=new Set(), meshesByCode=new Map(), hitTargets=[], audioBuffers=new Map();
let audioContext, masterGain;
const sceneRoot=document.querySelector('#scene');
const scene=new THREE.Scene(); scene.background=new THREE.Color('#c7a277');
const camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.up.set(0,0,1);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.domElement.setAttribute('aria-hidden','true');sceneRoot.append(renderer.domElement);document.querySelector('#sceneFallback')?.remove();
scene.add(new THREE.HemisphereLight('#fff4df','#45372b',1.35));
const pmremGenerator=new THREE.PMREMGenerator(renderer);
const roomEnvironment=new RoomEnvironment();
const environmentTarget=pmremGenerator.fromScene(roomEnvironment,.04);
scene.environment=environmentTarget.texture;
scene.environmentIntensity=.52;
roomEnvironment.dispose();pmremGenerator.dispose();
const keyLight=new THREE.DirectionalLight('#ffe3bd',4.2);keyLight.position.set(-3.8,-3.5,9);keyLight.castShadow=true;keyLight.shadow.mapSize.set(2048,2048);keyLight.shadow.camera.left=-8;keyLight.shadow.camera.right=8;keyLight.shadow.camera.top=8;keyLight.shadow.camera.bottom=-8;keyLight.shadow.bias=-.0003;scene.add(keyLight);
const fill=new THREE.DirectionalLight('#c8d6e8',1.05);fill.position.set(5,2,6);scene.add(fill);

function woodTexture(){
 const c=document.createElement('canvas');c.width=2048;c.height=1024;
 const g=c.getContext('2d');g.fillStyle='#d5b88f';g.fillRect(0,0,c.width,c.height);
 const plankHeight=256;
 for(let plank=0;plank<4;plank++){
  const y=plank*plankHeight,h=plankHeight-3;
  const tones=[['#ddc39d','#d5b58a'],['#d8bb93','#d1b187'],['#dfc49e','#d6b88e'],['#d9bb91','#cfaf83']][plank];
  const grad=g.createLinearGradient(0,y,0,y+h);grad.addColorStop(0,tones[0]);grad.addColorStop(.5,tones[1]);grad.addColorStop(1,tones[0]);g.fillStyle=grad;g.fillRect(0,y,c.width,h);
  g.strokeStyle='#80644424';g.lineWidth=2;g.beginPath();g.moveTo(0,y+h);g.lineTo(c.width,y+h);g.stroke();
  for(let i=0;i<190;i++){
   const x=Math.random()*c.width,yy=y+Math.random()*h,len=80+Math.random()*620;
   g.strokeStyle=Math.random()>.54?'#76583916':'#fff2d62a';g.lineWidth=.45+Math.random()*1.2;
   g.beginPath();g.moveTo(x,yy);g.bezierCurveTo(x+len*.28,yy-2,x+len*.68,yy+2,x+len,yy+(Math.random()-.5)*4);g.stroke();
  }
  if(plank%2===0){
   const kx=260+Math.random()*1500,ky=y+70+Math.random()*115;
   for(let ring=0;ring<5;ring++){g.strokeStyle=`rgba(105,76,45,${.075-ring*.009})`;g.lineWidth=1;g.beginPath();g.ellipse(kx,ky,7+ring*5,2+ring*1.8,-.02,0,Math.PI*2);g.stroke();}
  }
 }
 const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(16,12);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=renderer.capabilities.getMaxAnisotropy();return tex;
}
const desk=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({map:woodTexture(),roughness:.88}));desk.position.z=-.26;desk.receiveShadow=true;scene.add(desk);
const board=new THREE.Group();board.rotation.x=-.028;board.rotation.z=.20;scene.add(board);
const caseMaterial=new THREE.MeshPhysicalMaterial({color:'#111315',metalness:.42,roughness:.4,clearcoat:.16,clearcoatRoughness:.42});
function roundedRect(width,height,radius){const x=-width/2,y=-height/2,r=Math.min(radius,width/2,height/2);const shape=new THREE.Shape();shape.moveTo(x+r,y);shape.lineTo(x+width-r,y);shape.quadraticCurveTo(x+width,y,x+width,y+r);shape.lineTo(x+width,y+height-r);shape.quadraticCurveTo(x+width,y+height,x+width-r,y+height);shape.lineTo(x+r,y+height);shape.quadraticCurveTo(x,y+height,x,y+height-r);shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);return shape;}
function roundedPrism(width,height,depth,radius,bevelSize,bevelThickness){const innerWidth=width-bevelSize*2,innerHeight=height-bevelSize*2,innerRadius=Math.max(.01,radius-bevelSize);const bodyDepth=depth-bevelThickness*2;const geometry=new THREE.ExtrudeGeometry(roundedRect(innerWidth,innerHeight,innerRadius),{depth:bodyDepth,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize,bevelThickness,curveSegments:8});geometry.translate(0,0,-bodyDepth/2);return geometry;}
function roundedRectPoints(width,height,radius,segments=6){
 const r=Math.min(radius,width/2,height/2),corners=[{x:width/2-r,y:height/2-r,start:0},{x:-width/2+r,y:height/2-r,start:90},{x:-width/2+r,y:-height/2+r,start:180},{x:width/2-r,y:-height/2+r,start:270}],points=[];
 for(const corner of corners)for(let i=0;i<=segments;i++){const angle=THREE.MathUtils.degToRad(corner.start+i*90/segments);points.push([corner.x+Math.cos(angle)*r,corner.y+Math.sin(angle)*r]);}
 return points;
}
function sculptedKeycapGeometry(width,depth,height){
 const corner=Math.min(.075,width*.18,depth*.18),outline=roundedRectPoints(width,depth,corner),vertices=[],indices=[],uvs=[];
 const addRing=(points,z)=>{const start=vertices.length/3;for(const [x,y] of points){vertices.push(x,y,z);uvs.push(x/width+.5,y/depth+.5);}return start;};
 const connect=(outer,inner,up=true)=>{for(let i=0;i<outline.length;i++){const next=(i+1)%outline.length,a=outer+i,b=outer+next,c=inner+next,d=inner+i;if(up)indices.push(a,b,d,b,c,d);else indices.push(a,d,b,b,d,c);}};
 const base=addRing(outline,-height/2);
 const lowerBevel=addRing(roundedRectPoints(width-.016,depth-.016,corner*.94),-height/2+.018);connect(base,lowerBevel,true);
 const shoulder=addRing(roundedRectPoints(width-.04,depth-.04,corner*.82),height/2-.045);connect(lowerBevel,shoulder,true);
 const rim=addRing(roundedRectPoints(width-.075,depth-.075,corner*.66),height/2);connect(shoulder,rim,true);
 const topRings=[rim];
 for(const [scale,sink] of [[.76,.003],[.5,.007],[.24,.011]])topRings.push(addRing(outline.map(([x,y])=>[x*scale,y*scale]),height/2-sink));
 for(let i=0;i<topRings.length-1;i++)connect(topRings[i],topRings[i+1],true);
 const center=vertices.length/3;vertices.push(0,0,height/2-.012);uvs.push(.5,.5);
 for(let i=0;i<outline.length;i++){const next=(i+1)%outline.length;indices.push(topRings.at(-1)+i,topRings.at(-1)+next,center);}
 const bottomCenter=vertices.length/3;vertices.push(0,0,-height/2);uvs.push(.5,.5);
 for(let i=0;i<outline.length;i++){const next=(i+1)%outline.length;indices.push(bottomCenter,base+next,base+i);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
function dishedLegendGeometry(width,depth){const geometry=new THREE.PlaneGeometry(width,depth,12,12),positions=geometry.attributes.position;for(let i=0;i<positions.count;i++){const x=positions.getX(i)/(width/2),y=positions.getY(i)/(depth/2);positions.setZ(i,-.012*Math.pow(Math.max(0,1-x*x),.7)*Math.pow(Math.max(0,1-y*y),.7));}positions.needsUpdate=true;geometry.computeVertexNormals();return geometry;}
const plate=new THREE.Mesh(roundedPrism(11.05,4.15,.42,.24,.055,.045),caseMaterial);plate.position.z=.03;plate.castShadow=true;plate.receiveShadow=true;board.add(plate);
const insert=new THREE.Mesh(new THREE.BoxGeometry(10.72,3.82,.045),new THREE.MeshStandardMaterial({color:'#1b1e20',metalness:.34,roughness:.4}));insert.position.z=.255;insert.castShadow=true;board.add(insert);
const underglow=new THREE.Mesh(new THREE.BoxGeometry(10.9,4.02,.06),new THREE.MeshBasicMaterial({color:0x75c5a8,transparent:true,opacity:.0}));underglow.position.z=-.22;board.add(underglow);
const boardW=10.25,boardH=3.55,unit=.64,gap=.055,keyHeight=.19,zTop=.39,keyDepth=unit-gap;
const keyGeometry=new THREE.BoxGeometry(unit-gap,.22,keyHeight);const wideGeometries=new Map();
function keyTexture(main,sub){const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');g.clearRect(0,0,256,256);g.textAlign='center';g.textBaseline='middle';if(sub){g.font='500 38px Manrope, sans-serif';g.fillStyle='#aaa9a4';g.fillText(sub,204,48)}g.fillStyle='#d7d5cf';g.font=main==='⇧'||main==='↵'?'500 76px Manrope, sans-serif':main.length>1?'500 58px Manrope, sans-serif':'500 96px Manrope, sans-serif';g.fillText(main,128,151);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
const keyMat=new THREE.MeshPhysicalMaterial({color:'#191b1d',metalness:.01,roughness:.52,clearcoat:.025,clearcoatRoughness:.65});let y=1.35;
const rowTilt=[.075,.035,0,-.035,-.065],rowStagger=[0,.16,.24,.48,0];
rows.forEach((row,ri)=>{let total=row.reduce((n,k)=>n+(k.width||1),0),width=total*unit+(row.length-1)*gap;let x=-width/2+rowStagger[ri];for(const item of row){const w=item.width||1;const keyWidth=w*unit-gap;const geo=sculptedKeycapGeometry(keyWidth,keyDepth,keyHeight);const mesh=new THREE.Mesh(geo,keyMat.clone());mesh.position.set(x+keyWidth/2,y,zTop);mesh.rotation.x=rowTilt[ri];mesh.userData={code:item.code,label:item.label};mesh.castShadow=true;mesh.receiveShadow=true;const top=new THREE.Mesh(dishedLegendGeometry(keyWidth-.09,keyDepth-.09),new THREE.MeshBasicMaterial({map:keyTexture(item.label,item.sub),transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));top.position.set(0,0,keyHeight/2+.001);mesh.add(top);board.add(mesh);meshesByCode.set(item.code,mesh);hitTargets.push(mesh);x+=w*unit+gap;}y-=.70;});
const screwMaterial=new THREE.MeshStandardMaterial({color:'#878981',metalness:.82,roughness:.3});
const screwGeometry=new THREE.CylinderGeometry(.038,.038,.012,24);
const slotGeometry=new THREE.BoxGeometry(.038,.006,.003);
for(const [sx,sy] of [[-5.28,-1.91],[5.28,-1.91],[-5.28,1.91],[5.28,1.91]]){const screw=new THREE.Mesh(screwGeometry,screwMaterial);screw.rotation.x=Math.PI/2;screw.position.set(sx,sy,.282);screw.castShadow=true;board.add(screw);const slot=new THREE.Mesh(slotGeometry,new THREE.MeshBasicMaterial({color:'#303331'}));slot.position.set(sx,sy,.289);board.add(slot);}
const footMaterial=new THREE.MeshStandardMaterial({color:'#161819',roughness:.78});
for(const [fx,fy] of [[-4.65,-1.5],[4.65,-1.5],[-4.65,1.5],[4.65,1.5]]){const foot=new THREE.Mesh(new THREE.CylinderGeometry(.16,.18,.1,24),footMaterial);foot.rotation.x=Math.PI/2;foot.position.set(fx,fy,-.22);foot.castShadow=true;board.add(foot);}
// Fine, restrained RGB only blooms softly beneath pressed keys.

const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
function resize(){const w=sceneRoot.clientWidth,h=sceneRoot.clientHeight,aspect=w/h;renderer.setSize(w,h,false);camera.aspect=aspect;camera.fov=aspect<.75?44:36;const visibleWidth=14,distance=visibleWidth/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*aspect);camera.position.set(0,-distance*.64,distance*.768);camera.lookAt(0,0,0);camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(sceneRoot);resize();
function activateAudio(){if(!audioContext){audioContext=new (window.AudioContext||window.webkitAudioContext)();masterGain=audioContext.createGain();masterGain.gain.value=volume;masterGain.connect(audioContext.destination)}if(audioContext.state==='suspended')audioContext.resume();}
function sampleFile(profile,kind,index){const names=kind==='press'?['GENERIC_R0.mp3','GENERIC_R1.mp3','GENERIC_R2.mp3','GENERIC_R3.mp3','GENERIC_R4.mp3']:['GENERIC.mp3'];return `assets/sounds/${profile}/${kind}/${names[index]}`;}
async function getSample(profile,kind,index){const path=sampleFile(profile,kind,index);if(audioBuffers.has(path))return audioBuffers.get(path);activateAudio();const promise=fetch(path).then(r=>{if(!r.ok)throw Error('Audio sample unavailable');return r.arrayBuffer()}).then(b=>audioContext.decodeAudioData(b));audioBuffers.set(path,promise);return promise;}
function play(kind){if(volume<=0)return;activateAudio();const profile=soundProfiles[activeProfile],pressIndex=Math.floor(Math.random()*5),releaseIndex=0;getSample(profile,kind,kind==='press'?pressIndex:releaseIndex).then(buffer=>{if(!buffer||!audioContext)return;const src=audioContext.createBufferSource(),gain=audioContext.createGain();src.buffer=buffer;src.playbackRate.value=Math.pow(2,(Math.random()*34-17)/1200);gain.gain.value=kind==='press'?.78:.56;src.connect(gain).connect(masterGain);src.start()}).catch(()=>{});}
const trail=document.querySelector('#keyTrail');let keyHistory=[];
function showKey(item){const label=item.code==='Space'?'space':item.label.length===1?item.label.toUpperCase():item.label;keyHistory.push(label);keyHistory=keyHistory.slice(-9);trail.replaceChildren(...keyHistory.map((key,i)=>{const span=document.createElement('span');span.className='trail-key';const age=keyHistory.length-1-i;if(age)span.dataset.age=Math.min(age,7);span.textContent=key;span.setAttribute('aria-hidden','true');return span}));}
function press(code,source='keyboard'){if(held.has(code))return;const key=meshesByCode.get(code);if(!key)return;held.add(code);key.position.z=zTop-.075;key.material.color.set('#414341');key.material.emissive.set(rgb?new THREE.Color().setHSL(Math.random(),.78,.42):new THREE.Color('#000000'));key.material.emissiveIntensity=rgb?0.8:0;const item=rows.flat().find(k=>k.code===code);showKey(item);play('press');}
function release(code){if(!held.delete(code))return;const key=meshesByCode.get(code);if(key){key.position.z=zTop;key.material.color.set('#191b1d');key.material.emissive.set('#000000');key.material.emissiveIntensity=0}play('release');}
document.addEventListener('keydown',e=>{if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;if(meshesByCode.has(e.code)){e.preventDefault();press(e.code)}});
document.addEventListener('keyup',e=>release(e.code));window.addEventListener('blur',()=>[...held].forEach(release));
let pointerCode=null;renderer.domElement.addEventListener('pointerdown',e=>{const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const found=raycaster.intersectObjects(hitTargets,false)[0];if(found){pointerCode=found.object.userData.code;press(pointerCode,'pointer');renderer.domElement.setPointerCapture(e.pointerId)}});
renderer.domElement.addEventListener('pointerup',e=>{if(renderer.domElement.hasPointerCapture(e.pointerId))renderer.domElement.releasePointerCapture(e.pointerId);if(pointerCode){release(pointerCode);pointerCode=null}});
renderer.domElement.addEventListener('pointermove',e=>{const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(hitTargets,false)[0];renderer.domElement.style.cursor=hit?'pointer':'default'});
const settingsButton=document.querySelector('#settingsButton'),panel=document.querySelector('#settingsPanel');function setPanel(open){panel.classList.toggle('open',open);panel.setAttribute('aria-hidden',String(!open));panel.toggleAttribute('inert',!open);settingsButton.setAttribute('aria-expanded',String(open));settingsButton.setAttribute('aria-label',open?'Close settings':'Open settings')};settingsButton.addEventListener('click',()=>setPanel(!panel.classList.contains('open')));document.querySelector('#closeSettings').addEventListener('click',()=>setPanel(false));document.addEventListener('pointerdown',e=>{if(panel.classList.contains('open')&&!panel.contains(e.target)&&!settingsButton.contains(e.target))setPanel(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape')setPanel(false)});
document.querySelectorAll('.sound-option').forEach(button=>button.addEventListener('click',()=>{document.querySelector('.sound-option.selected')?.classList.remove('selected');button.classList.add('selected');activeProfile=button.dataset.sound;play('press')}));
document.querySelector('#volume').addEventListener('input',e=>{volume=Number(e.target.value)/100;if(masterGain)masterGain.gain.setTargetAtTime(volume,audioContext.currentTime,.02);document.querySelector('#volumeValue').value=`${e.target.value}%`});document.querySelector('#rgbToggle').addEventListener('change',e=>{rgb=e.target.checked;if(!rgb)for(const code of held){const key=meshesByCode.get(code);if(key)key.material.emissiveIntensity=0}});document.querySelector('#clearFeed').addEventListener('click',()=>{keyHistory=[];trail.replaceChildren()});
const clock=new THREE.Clock();function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.05);for(const key of hitTargets){const target=held.has(key.userData.code)?zTop-.075:zTop;key.position.z=THREE.MathUtils.damp(key.position.z,target,19,dt)}renderer.render(scene,camera)}frame();
