// Store only explicit preferences. Never serialize the scene, device or input log.
const key='keeb-test.preferences.v1';
const defaults={
  layout:'ansi',sound:'thocky',volume:65,rgbToggle:true,glowMode:'random',glowColor:'#ff7948',
  handsToggle:true,analogToggle:false,travelToggle:false,trailPosition:'above'
};

function valid(name,value){
  switch(name){
    case 'layout': return ['ansi','tkl','full','corne'].includes(value);
    case 'sound': return ['thocky','creamy','clacky','clicky'].includes(value);
    case 'volume': return Number.isInteger(value)&&value>=0&&value<=100;
    case 'glowMode': return value==='random'||value==='fixed';
    case 'glowColor': return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
    case 'trailPosition': return ['above','below','off'].includes(value);
    default: return typeof defaults[name]==='boolean'&&typeof value==='boolean';
  }
}

export const preferences={...defaults};
try{
  const saved=JSON.parse(localStorage.getItem(key));
  for(const name of Object.keys(defaults)){
    if(valid(name,saved?.[name]))preferences[name]=saved[name];
  }
}catch{
  // Blocked storage or malformed JSON leaves the defaults intact.
}

export function remember(name,value){
  if(!valid(name,value))return;
  preferences[name]=value;
  try{
    localStorage.setItem(key,JSON.stringify(preferences));
  }catch{
    // Storage can be disabled or full. Keep the current tab usable.
  }
}
