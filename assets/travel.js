// Wooting HID formats documented by https://analogsense.org/JavaScript-SDK/AnalogSense.js
// Only request the analog collections. No configuration reports are sent.
const filters = [
  {vendorId:0x31e3, usagePage:0xff53},
  {vendorId:0x31e3, usagePage:0xff54},
  ...[0xff01,0xff02].map(productId=>({vendorId:0x03eb,productId,usagePage:0xff54}))
];

const codes = new Map([
  [0x28,'Enter'],[0x29,'Escape'],[0x2a,'Backspace'],[0x2b,'Tab'],[0x2c,'Space'],
  [0x2d,'Minus'],[0x2e,'Equal'],[0x2f,'BracketLeft'],[0x30,'BracketRight'],
  [0x31,'Backslash'],[0x33,'Semicolon'],[0x34,'Quote'],[0x36,'Comma'],
  [0x37,'Period'],[0x38,'Slash'],[0x39,'CapsLock'],[0x65,'ContextMenu'],[0x409,'Fn']
]);
Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',(letter,i)=>codes.set(4+i,'Key'+letter));
Array.from('1234567890',(digit,i)=>codes.set(30+i,'Digit'+digit));
['ControlLeft','ShiftLeft','AltLeft','MetaLeft','ControlRight','ShiftRight','AltRight']
  .forEach((code,i)=>codes.set(224+i,code));

export function decodeTravel(data,v2){
  const depths=new Map();
  const stride=v2?4:3;
  for(let i=0;i+stride<=data.byteLength;i+=stride){
    const packed=data.getUint8(i+2);
    const usage=v2 ? (((packed>>2)&15)<<8)|data.getUint8(i+1) : data.getUint16(i);
    if(!usage)break;
    const depth=v2 ? (4*data.getUint8(i+3)+(packed>>6))/1023 : packed/255;
    if(depth&&codes.has(usage))depths.set(codes.get(usage),depth);
  }
  return depths;
}

function collection(device){
  return filters.flatMap(filter=>{
    if(device.vendorId!==filter.vendorId || (filter.productId && device.productId!==filter.productId))return [];
    return device.collections.filter(c=>c.usagePage===filter.usagePage);
  })[0];
}

export function initTravel(){
  const button=document.querySelector('#connectTravel');
  const status=document.querySelector('#travelStatus');
  const enabled=document.querySelector('#analogToggle');
  const toggle=document.querySelector('#travelToggle');
  const meter=document.querySelector('#travelMeter');
  const fill=meter.querySelector('i');
  const label=meter.querySelector('span');
  let device, channel, depths=new Map(), streaming=false, pending=false;
  let last='';
  function active(){return !!device&&enabled.checked;}
  function clear(){depths.clear();}
  function report(event){
    if(!active()||!document.hasFocus()||document.hidden)return;
    const c=channel;
    if(c.inputReports?.length&&!c.inputReports.some(r=>r.reportId===event.reportId))return;
    const v2=c.usagePage===0xff53;
    if(event.data.byteLength<(v2?4:3))return;
    depths=decodeTravel(event.data,v2);
    if(!streaming&&depths.size){
      streaming=true;
      status.textContent=device.productName+' · live travel';
    }
  }
  function disconnect(message){
    const old=device;
    enabled.checked=false;
    enabled.disabled=true;
    device=null;
    streaming=false;
    clear();
    old?.removeEventListener('inputreport',report);
    if(old?.opened)old.close().catch(()=>{});
    button.textContent='Connect keyboard';
    status.textContent=message;
  }
  async function connect(candidate){
    if(pending||device)return;
    pending=button.disabled=true;
    try{
      const selected=candidate?[candidate]:await navigator.hid.requestDevice({filters});
      const next=selected.find(collection);
      if(!next){
        status.textContent='No Wooting selected. Standard input is active.';
        return;
      }
      if(!next.opened)await next.open();
      channel=collection(next);
      device=next;
      enabled.checked=false;
      enabled.disabled=false;
      button.textContent='Disconnect';
      status.textContent=device.productName+' connected · analog travel off';
    }catch(error){
      disconnect(error.name==='NotFoundError'?'No keyboard selected.':'Could not open keyboard. Close other HID apps and retry.');
    }finally{
      pending=button.disabled=false;
    }
  }
  const hid=navigator.hid;
  if(!hid){
    button.disabled=toggle.disabled=true;
    status.textContent='WebHID unavailable. Try Chrome or Edge on HTTPS or localhost.';
  }else{
    button.onclick=()=>device?disconnect('Disconnected · standard input'):connect();
    hid.addEventListener('disconnect',e=>{
      if(e.device===device)disconnect('Keyboard unplugged · standard input');
    });
    hid.getDevices().then(list=>{
      const known=list.filter(collection);
      if(!device&&!pending&&known.length===1){
        status.textContent=known[0].productName+' detected · connect for live travel';
      }
    }).catch(()=>{});
  }
  enabled.onchange=()=>{
    clear();
    streaming=false;
    if(!device)return;
    if(active()){
      device.addEventListener('inputreport',report);
      status.textContent=device.productName+' · press a key to test travel';
    }else{
      device.removeEventListener('inputreport',report);
      status.textContent=device.productName+' connected · analog travel off';
    }
  };
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',clear);
  toggle.onchange=()=>{meter.hidden=!toggle.checked;};
  return {
    get connected(){return active();},
    depth:code=>depths.get(code),
    draw(){
      if(meter.hidden)return;
      let peak=0,key='';
      for(const [code,value] of depths){
        if(value>peak){peak=value;key=code.replace(/^(Key|Digit)/,'');}
      }
      const percent=Math.round(peak*100);
      const text=active() ? (key?key+' ':'')+percent+'%' : '—';
      if(text===last)return;
      last=text;
      fill.style.transform='scaleY('+peak+')';
      label.textContent=text;
      meter.setAttribute('aria-valuenow',percent);
      meter.setAttribute('aria-valuetext',active()?text:'Analog travel inactive');
    }
  };
}
