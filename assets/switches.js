// Recorded families, press/release gains, rate, low shelf and high shelf (dB).
const profiles = {
  thocky: ['topre', 4.55, 1.65, .95, 2, -2],
  clacky: ['mxbrown', 1.21, 1.24, 1.02, 1, .5],
  clicky: ['mxblue', .88, 1.15, 1, 0, -1.5],
  creamy: ['cream', 3.25, 1.94, .9, 3, -4.5]
};

export function createPlayer(context, volume) {
  const master = context.createGain();
  master.gain.value = volume;
  master.connect(context.destination);
  const cache = new Map();
  const last = new Map();

  function sample(folder, up, index) {
    const path = 'assets/sounds/' + folder + (up ? '/release/GENERIC.mp3' : '/press/GENERIC_R'+index+'.mp3');
    if (!cache.has(path)) {
      cache.set(path, fetch(path).then(r => {
        if (!r.ok) throw Error(path);
        return r.arrayBuffer();
      }).then(data => context.decodeAudioData(data)).then(buffer => {
        // Retain the initial attack while skipping encoder padding.
        const samples = buffer.getChannelData(0);
        const first = samples.findIndex(v => Math.abs(v) > .002);
        return {buffer, offset:Math.max(0,first / buffer.sampleRate - .001)};
      }).catch(error => {
        cache.delete(path);
        console.warn('Switch recording unavailable', error);
      }));
    }
    return cache.get(path);
  }

  async function play(profile, up=false, code='', pan=0, delay=0) {
    const [folder, downGain, upGain, rate, bass, treble] = profiles[profile];
    let index = Math.floor(Math.random()*5);
    if (!up) {
      if (last.get(folder) === index) index = (index+1)%5;
      last.set(folder,index);
    }
    const clip = await sample(folder,up,index);
    if (!clip) return;
    const src = context.createBufferSource();
    src.buffer = clip.buffer;
    const weight = code === 'Space' ? .83 : /Shift|Enter|Backspace/.test(code) ? .93 : 1;
    src.playbackRate.value = rate * weight * (1 + .025*(Math.random()-.5));
    const low = context.createBiquadFilter(), high = context.createBiquadFilter();
    low.type='lowshelf'; low.frequency.value=520; low.gain.value=bass;
    high.type='highshelf'; high.frequency.value=3600; high.gain.value=treble;
    const gain = context.createGain(), stereo = context.createStereoPanner();
    gain.gain.value = (up ? upGain : downGain) * (.97 + Math.random()*.06);
    stereo.pan.value = pan;
    src.connect(low).connect(high).connect(gain).connect(stereo).connect(master);
    src.start(context.currentTime+delay,clip.offset);
  }

  return {
    play,
    warm(profile) {
      const folder=profiles[profile][0];
      return Promise.all([...Array.from({length:5},(_,i)=>sample(folder,false,i)),sample(folder,true,0)]);
    },
    volume(value) { master.gain.setTargetAtTime(value,context.currentTime,.012); }
  };
}
