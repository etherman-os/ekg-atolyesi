import {repeatEvents} from './signal.js';
// Synthetic monitor cue. A single voice per ventricular event, no valve audio.
export class Monitor {
  voices=new Set();
  through=-Infinity;
  level=.32;
  timbre='soft';
  enabled=false;
  async enable() {
    const Audio=window.AudioContext??window.webkitAudioContext;
    if(!Audio)return false;
    if(!this.context||this.context.state==='closed'){
      this.context=new Audio({latencyHint:'interactive'});
      this.output=this.context.createGain();
      this.output.gain.value=this.level;
      this.output.connect(this.context.destination);
    }
    await this.context.resume();
    this.enabled=this.context.state==='running';
    return this.enabled;
  }
  volume(value) {
    this.level=Math.min(1,Math.max(0,value));
    if(this.output)this.output.gain.setTargetAtTime(this.level,this.context.currentTime,.009);
  }
  reset() {
    this.through=-Infinity;
    for(const voice of this.voices)voice.cancel();
    this.voices.clear();
  }
  disable(){this.enabled=false;this.reset()}
  schedule(rhythm,now,speed){
    if(!this.enabled || this.context?.state!=='running')return;
    const horizon=now+.145*speed;
    const from=Math.max(this.through,now);
    for(const beat of repeatEvents(rhythm,'ventricular',from,horizon)){
      if(beat.t>this.through)this.beep((beat.t-now)/speed);
    }
    this.through=Math.max(this.through,horizon);
  }
  beep(delay) {
    if(!this.enabled||this.context?.state!=='running')return;
    const ctx=this.context,at=ctx.currentTime+Math.max(0,delay);
    const env=ctx.createGain(),gain=env.gain;
    const soft=this.timbre==='soft',freq=soft?660:880;
    const end=at+(soft?.089:.068);
    gain.setValueAtTime(0,at);
    gain.linearRampToValueAtTime(.175,at+.006);
    gain.exponentialRampToValueAtTime(.116,at+.032);
    gain.exponentialRampToValueAtTime(.00015,end-.004);
    gain.linearRampToValueAtTime(0,end);
    const tone=ctx.createOscillator(),harmonic=ctx.createOscillator(),mix=ctx.createGain();
    tone.frequency.value=freq;harmonic.frequency.value=2*freq;
    mix.gain.value=soft?.054:.11;
    tone.connect(env);harmonic.connect(mix).connect(env);env.connect(this.output);
    const voice={cancel(){
      const now=ctx.currentTime;
      if(now<=at)env.disconnect();
      else if(now<end){
        if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now);
        else {gain.cancelScheduledValues(now);gain.setValueAtTime(gain.value,now)}
        gain.linearRampToValueAtTime(0,now+.005);
      }
      for(const osc of [tone,harmonic])osc.stop(Math.min(end,now+.006));
    }};
    this.voices.add(voice);
    tone.onended=()=>{this.voices.delete(voice);tone.disconnect();harmonic.disconnect();mix.disconnect();env.disconnect()};
    for(const osc of [tone,harmonic]){osc.start(at);osc.stop(end)}
  }
}
