
(function(){
 const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduced&&'IntersectionObserver'in window){
  const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target)}}),{threshold:.12});
  document.querySelectorAll('.pro-reveal').forEach(el=>io.observe(el));
 }else document.querySelectorAll('.pro-reveal').forEach(el=>el.classList.add('visible'));
 let audio=null,enabled=false;
 function tone(freq=620,duration=.055,type='sine',volume=.025){
  if(!enabled)return;
  try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch(_){}
 }
 document.addEventListener('click',e=>{if(e.target.closest('.pro-btn,.pro-suggestion,button'))tone(540,.045)});
 window.STEffects={enableSound(){enabled=true;tone(760,.07)},disableSound(){enabled=false},toast(message){const el=document.createElement('div');el.className='pro-toast';el.textContent=message;document.body.appendChild(el);setTimeout(()=>el.remove(),2800)}};
})();
