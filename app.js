const rows = [
  [{l:'Esc',k:'Escape',m:1},...'1234567890'.split('').map((l,i)=>({l,k:String((i+1)%10)})),{l:'-',k:'-'},{l:'=',k:'='},{l:'⌫',k:'Backspace',u:2,m:1}],
  [{l:'Tab',k:'Tab',u:1.5,m:1},...'QWERTYUIOP'.split('').map(l=>({l,k:l.toLowerCase()})),{l:'[',k:'['},{l:']',k:']'},{l:'\\',k:'\\',u:1.5,m:1}],
  [{l:'Caps',k:'CapsLock',u:1.75,m:1},...'ASDFGHJKL'.split('').map(l=>({l,k:l.toLowerCase()})),{l:';',k:';'},{l:"'",k:"'"},{l:'Enter',k:'Enter',u:2.25,m:1}],
  [{l:'Shift',k:'Shift',u:2.25,m:1},...'ZXCVBNM'.split('').map(l=>({l,k:l.toLowerCase()})),{l:',',k:','},{l:'.',k:'.'},{l:'/',k:'/'},{l:'Shift',k:'Shift',u:2.75,m:1}],
  [{l:'Ctrl',k:'Control',u:1.25,m:1},{l:'⌘',k:'Meta',u:1.25,m:1},{l:'Alt',k:'Alt',u:1.25,m:1},{l:'',k:' ',u:6.25,space:1},{l:'Alt',k:'Alt',u:1.25,m:1},{l:'Fn',k:'Fn',u:1.25,m:1},{l:'☰',k:'ContextMenu',u:1.25,m:1},{l:'Ctrl',k:'Control',u:1.25,m:1}]
];
const keyboard = document.querySelector('#keyboard');
const keyByCode = new Map();
rows.forEach((row, ri) => {
  const el = document.createElement('div'); el.className='key-row';
  row.forEach((item, ki) => {
    const key=document.createElement('button'); key.type='button'; key.className=`key${item.m?' modifier':''}${item.space?' space':''}`;
    key.textContent=item.l; key.style.setProperty('--u',item.u||1); key.dataset.key=item.k; key.setAttribute('aria-label',item.l||'Space');
    key.addEventListener('pointerdown', e=>{e.preventDefault(); press(item.k)});
    el.append(key); if(!keyByCode.has(item.k.toLowerCase())) keyByCode.set(item.k.toLowerCase(),key);
  }); keyboard.append(el);
});
const sounds={thocky:{freq:115,tail:70,wave:'triangle',click:0.11},clacky:{freq:245,tail:115,wave:'square',click:.27},clicky:{freq:340,tail:155,wave:'square',click:.42},creamy:{freq:175,tail:190,wave:'sine',click:.07}};
let selectedSound='thocky', volume=.58, total=0, history=[];
let audioCtx;
function playSound(){if(!volume)return; audioCtx ||= new (window.AudioContext||window.webkitAudioContext)(); if(audioCtx.state==='suspended')audioCtx.resume(); const s=sounds[selectedSound], now=audioCtx.currentTime, variation=.88+Math.random()*.26;
 const osc=audioCtx.createOscillator(), gain=audioCtx.createGain(), filter=audioCtx.createBiquadFilter(); osc.type=s.wave; osc.frequency.setValueAtTime(s.freq*variation,now); osc.frequency.exponentialRampToValueAtTime(Math.max(40,s.freq*.58),now+s.tail/1000); filter.type='lowpass'; filter.frequency.value=selectedSound==='thocky'?850:2600; gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume*.19),now+.004); gain.gain.exponentialRampToValueAtTime(.0001,now+s.tail/1000); osc.connect(filter).connect(gain).connect(audioCtx.destination); osc.start(now); osc.stop(now+s.tail/1000+.01);
 if(s.click){const n=Math.floor(audioCtx.sampleRate*.018),buf=audioCtx.createBuffer(1,n,audioCtx.sampleRate),data=buf.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);const src=audioCtx.createBufferSource(),ng=audioCtx.createGain(),nf=audioCtx.createBiquadFilter();src.buffer=buf;nf.type='highpass';nf.frequency.value=selectedSound==='thocky'?1100:2100;ng.gain.value=volume*s.click*.24;src.connect(nf).connect(ng).connect(audioCtx.destination);src.start(now);}
}
function press(code){if(code==='Fn')return; playSound(); total++; const key=keyByCode.get(String(code).toLowerCase()); if(key){key.classList.add('pressed');key.style.setProperty('--glow',`hsl(${Math.random()*360},85%,65%)`);setTimeout(()=>key.classList.remove('pressed'),120)}
 history.unshift({code:code===' '?'Space':(code.length===1?code.toUpperCase():code),time:new Date()}); const max=Number(document.querySelector('#historyLimit').value);history=history.slice(0,max);renderHistory();document.querySelector('#keyTotal').textContent=`${total} ${total===1?'PRESS':'PRESSES'}`;
}
function renderHistory(){const host=document.querySelector('#history');host.replaceChildren();document.querySelector('#historyCount').textContent=history.length;if(!history.length){host.innerHTML='<div class="empty-state"><span>⌨</span><p>Your first key is waiting.</p><small>Press any key to get started</small></div>';return}history.forEach((entry,i)=>{const chip=document.createElement('span');chip.className='history-chip';chip.textContent=entry.code;const time=document.createElement('small');time.textContent=`${entry.time.getHours().toString().padStart(2,'0')}:${entry.time.getMinutes().toString().padStart(2,'0')}:${entry.time.getSeconds().toString().padStart(2,'0')}`;chip.append(time);host.append(chip)})}
document.addEventListener('keydown',e=>{if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;const key=keyByCode.get(e.key.toLowerCase());if(key){e.preventDefault();press(e.key===' '?' ':e.key)}});
document.querySelectorAll('.sound-option').forEach(btn=>btn.addEventListener('click',()=>{document.querySelector('.sound-option.selected')?.classList.remove('selected');btn.classList.add('selected');selectedSound=btn.dataset.sound;playSound()}));
document.querySelector('#volume').addEventListener('input',e=>{volume=e.target.value/100;document.querySelector('#volumeValue').textContent=`${e.target.value}%`});
document.querySelector('#historyLimit').addEventListener('change',()=>{history=history.slice(0,Number(document.querySelector('#historyLimit').value));renderHistory()});
document.querySelector('#rgbToggle').addEventListener('change',e=>document.body.classList.toggle('rgb-off',!e.target.checked));
document.querySelector('#resetBtn').addEventListener('click',()=>{total=0;history=[];renderHistory();document.querySelector('#keyTotal').textContent='0 PRESSES'});
const started=Date.now(); setInterval(()=>{const s=Math.floor((Date.now()-started)/1000);document.querySelector('#sessionTime').textContent=`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`},1000);
