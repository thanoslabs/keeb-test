// Soft keyboards commonly provide edits without usable KeyboardEvent codes.
function keyFor(char,keys){
  if(/^[A-Za-z]$/.test(char))return 'Key'+char.toUpperCase();
  if(/^[0-9]$/.test(char))return 'Digit'+char;
  const shifted=')!@#$%^&*('.indexOf(char);
  if(shifted>=0)return 'Digit'+shifted;
  const punctuation={
    ' ':'Space','\n':'Enter','-':'Minus','_':'Minus','=':'Equal','+':'Equal',
    '[':'BracketLeft','{':'BracketLeft',']':'BracketRight','}':'BracketRight',
    '\\':'Backslash','|':'Backslash',';':'Semicolon',':':'Semicolon',
    "'":'Quote','"':'Quote','’':'Quote','‘':'Quote','“':'Quote','”':'Quote',
    ',':'Comma','<':'Comma','.':'Period','>':'Period','/':'Slash','?':'Slash'
  };
  if(char==='~'||char.charCodeAt(0)===96)return keys.has('Backquote')?'Backquote':'Escape';
  return punctuation[char];
}

export function initMobile({press,release,held,meshesByCode,activateAudio}){
  const input=document.querySelector('#mobileInput');
  const button=document.querySelector('#mobileType');
  const room=document.querySelector('.room');
  const scene=document.querySelector('#scene');
  const viewport=window.visualViewport;
  if(!matchMedia('(pointer: coarse), (any-pointer: coarse)').matches)return null;
  input.hidden=button.hidden=false;
  const timers=new Map();
  function tap(code){
    if(!code||!meshesByCode.has(code))return;
    if(timers.has(code)){
      clearTimeout(timers.get(code));
      release(code);
    }else if(held.has(code))return;
    press(code);
    timers.set(code,setTimeout(()=>{
      timers.delete(code);
      release(code);
    },90));
  }

  // Leave one character for keyboards that suppress deletion on empty fields.
  function reset(){
    input.value=' ';
    input.setSelectionRange(1,1);
  }
  input.addEventListener('input',event=>{
    if(event.isComposing)return;
    const type=event.inputType||'';
    if(type.startsWith('delete'))tap(type.endsWith('Forward')?'Delete':'Backspace');
    else if(type==='insertLineBreak'||type==='insertParagraph')tap('Enter');
    else if(type!=='insertFromPaste'&&type!=='insertFromDrop'){
      const text=event.data??input.value.slice(1);
      for(const char of text.slice(-32))tap(keyFor(char,meshesByCode));
    }
    reset();
  });
  input.addEventListener('paste',e=>e.preventDefault());

  const focused=()=>document.activeElement===input;
  let restingHeight=window.innerHeight;
  let keyboardVisible=false;
  function fit(){
    if(viewport&&viewport.scale!==1)return;
    const height=Math.round(viewport?.height??window.innerHeight);
    if(!focused())restingHeight=window.innerHeight;
    keyboardVisible=focused()&&Math.max(restingHeight,window.innerHeight)-height>85;
    room.style.height=height+'px';
    room.style.top=(viewport?.offsetTop??0)+'px';
    room.classList.toggle('mobile-compact',height<370);
    button.querySelector('span').textContent=keyboardVisible?'Done':'Type';
    button.setAttribute('aria-label',keyboardVisible?'Hide keyboard':'Show keyboard');
  }
  function open(){
    if(focused())input.blur();
    reset();
    input.focus({preventScroll:true});
    fit();
  }
  input.addEventListener('focus',fit);
  input.addEventListener('blur',fit);
  viewport?.addEventListener('resize',fit);
  viewport?.addEventListener('scroll',fit);
  window.addEventListener('resize',fit);
  button.addEventListener('pointerdown',e=>e.preventDefault());
  button.addEventListener('click',()=>{
    if(keyboardVisible)input.blur();
    else {open();activateAudio();}
  });
  scene.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return;
    e.preventDefault();
    if(!focused()||!keyboardVisible)open();
  },true);
  // Some touch browsers grant activation on release rather than pointerdown.
  scene.addEventListener('pointerup',e=>{
    if(e.pointerType==='touch'&&!keyboardVisible)open();
  });
  // Request the keyboard on load. Some browsers require a deliberate tap.
  open();
  return input;
}
