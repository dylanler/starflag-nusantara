// A slow pentatonic tune with inharmonic bronze partials and detuned synth chords.
export class Orchestra {
  private ctx?: AudioContext
  private mix?: GainNode
  private bus?: GainNode
  private timer=0
  private step=0
  private next=0
  private engines?:{low:OscillatorNode,high:OscillatorNode,gain:GainNode,air:BiquadFilterNode}
  active=false
  toggle(){
    if(!this.ctx) {
      const c=this.ctx=new AudioContext()
      this.mix=c.createGain()
      this.mix.gain.value=0
      const limiter=c.createDynamicsCompressor()
      limiter.threshold.value=-14
      this.mix.connect(limiter).connect(c.destination)
      const low=c.createOscillator(),high=c.createOscillator()
      const gain=c.createGain(),air=c.createBiquadFilter()
      const wind=c.createBufferSource()
      wind.buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
      const sample=wind.buffer.getChannelData(0)
      for(let i=0;i<sample.length;i++)sample[i]=Math.random()*2-1
      wind.loop=true
      high.type='triangle'
      low.frequency.value=46
      high.frequency.value=69.4
      air.type='bandpass'
      air.frequency.value=420
      gain.gain.value=0
      wind.connect(air).connect(gain)
      high.connect(gain)
      low.connect(gain)
      gain.connect(this.mix)
      low.start()
      high.start()
      wind.start()
      this.engines={low,high,gain,air}
      this.bus=c.createGain()
      this.bus.connect(this.mix)
      const echo=c.createDelay(1), feedback=c.createGain()
      echo.delayTime.value=.47
      feedback.gain.value=.32
      this.bus.connect(echo).connect(feedback).connect(echo)
      feedback.connect(this.mix)
    }
    const c=this.ctx
    this.active=!this.active
    if(this.active) {
      void c.resume()
      this.next=c.currentTime+.055
      this.tick()
      this.timer=window.setInterval(()=>this.tick(),140)
    }else clearInterval(this.timer)
    this.mix!.gain.setTargetAtTime(this.active?.47:0,c.currentTime,.084)
  }
  flight(speed:number,boost:number,lift:number,parked:boolean){
    if(!this.active||!this.ctx||!this.engines)return
    const t=this.ctx.currentTime
    const {low,high,gain,air}=this.engines
    const load=parked?0:Math.min(1,Math.hypot(speed,lift)/118)
    const pitch=41+load*18+boost*29
    low.frequency.setTargetAtTime(pitch,t,.086)
    high.frequency.setTargetAtTime(pitch*1.51+boost*16,t,.14)
    air.frequency.setTargetAtTime(230+load*490+boost*960,t,.14)
    gain.gain.setTargetAtTime(parked?.009:.026+.051*load+.065*boost,t,.096)
  }
  private tick(){
    const c=this.ctx!
    if(this.next<c.currentTime)this.next=c.currentTime
    while(this.next<c.currentTime+.4){
      const n=this.step++%32
      if(n%8===0){
        const freq=[110,82.407,98,73.416][n/8]
        for(const interval of [1,1.004,1.5,2.247,3.01]) {
          const osc=c.createOscillator(), gain=c.createGain(),filter=c.createBiquadFilter()
          filter.frequency.value=380
          osc.type='triangle'
          osc.frequency.value=freq*interval
          gain.gain.setValueAtTime(0,this.next)
          gain.gain.linearRampToValueAtTime(.069,this.next+1.64)
          gain.gain.exponentialRampToValueAtTime(.0001,this.next+7)
          osc.connect(filter).connect(gain).connect(this.bus!)
          osc.start(this.next)
          osc.stop(this.next+7.1)
        }
        this.bell(freq*.5,this.next,.13)
      }
      const note=[0,7,12,9,4,7,2,4,0,4,14,12,9,7,4,2][Math.floor(n/2)]
      if(n%2===0 || n%7===0)this.bell(220*2**(note/12+(n%2)),this.next,n%2?.04:.085)
      this.next+=.488
    }
  }
  private bell(pitch:number,at:number,level:number) {
    for(const [k,ratio] of [1,1.006,2.07,2.83,4.52,6.91].entries()) {
      const osc=this.ctx!.createOscillator(),gain=this.ctx!.createGain()
      const life=3.5/(1+k*.9)
      osc.frequency.value=pitch*ratio
      gain.gain.setValueAtTime(0,at)
      gain.gain.linearRampToValueAtTime(level/(1+k*.9),at+.008)
      gain.gain.exponentialRampToValueAtTime(.0001,at+life)
      osc.connect(gain).connect(this.bus!)
      osc.start(at)
      osc.stop(at+life+.01)
    }
  }
  celebrate(){
    if(this.active)[440,660,880,1100].forEach((v,i)=>this.bell(v,this.ctx!.currentTime+i*.15,.116))
  }
  warp(){
    if(!this.active)return
    const c=this.ctx!, start=c.currentTime
    const noise=c.createBuffer(1,Math.floor(c.sampleRate*3.2),c.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain()
    source.buffer=noise
    filter.type='bandpass'
    filter.frequency.setValueAtTime(110,start)
    filter.frequency.exponentialRampToValueAtTime(3700,start+1.3)
    filter.frequency.exponentialRampToValueAtTime(90,start+3)
    gain.gain.setValueAtTime(.001,start)
    gain.gain.linearRampToValueAtTime(.55,start+1.18)
    gain.gain.exponentialRampToValueAtTime(.001,start+3.1)
    source.connect(filter).connect(gain).connect(this.mix!)
    source.start()
    this.bell(49,start+1.25,.25)
  }
}
