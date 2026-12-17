export type OstStyle = '8bit' | '16bit' | 'synth' | 'orchestral' | 'rock' | 'ambient'

export interface OstTrack {
  title: string
  composer: string
  bpm: number
  style: OstStyle
  notes: number[]
  bass: number[]
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

class OstSynthEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private timerId: number | null = null
  private step = 0
  private currentTrack: OstTrack | null = null
  private volume = 0.45
  private isPlaying = false
  private listeners = new Set<() => void>()

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.volume

      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 64
      this.masterGain.connect(this.analyser)
      this.analyser.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private emit() {
    this.listeners.forEach((fn) => fn())
  }

  play(track: OstTrack) {
    this.ensureContext()
    this.stopTimer()
    this.currentTrack = track
    this.step = 0
    this.isPlaying = true

    const stepMs = (60 / track.bpm / 2) * 1000 // 8th-note steps
    this.triggerStep()
    this.timerId = window.setInterval(() => {
      this.triggerStep()
    }, stepMs)

    this.emit()
  }

  pause() {
    this.stopTimer()
    this.isPlaying = false
    this.emit()
  }

  toggle(track: OstTrack) {
    if (this.isPlaying && this.currentTrack?.title === track.title) {
      this.pause()
    } else {
      this.play(track)
    }
  }

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val))
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03)
    }
    this.emit()
  }

  getState() {
    return {
      isPlaying: this.isPlaying,
      currentTrack: this.currentTrack,
      volume: this.volume,
    }
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPlaying) {
      target.fill(0)
      return false
    }
    this.analyser.getByteFrequencyData(target)
    return true
  }

  private stopTimer() {
    if (this.timerId !== null) {
      clearInterval(this.timerId)
      this.timerId = null
    }
  }

  private triggerStep() {
    if (!this.ctx || !this.masterGain || !this.currentTrack) return

    const track = this.currentTrack
    const now = this.ctx.currentTime
    const dur = Math.min(0.45, 60 / track.bpm / 1.8)

    const melodyNote = track.notes[this.step % track.notes.length]
    const bassNote = track.bass[this.step % track.bass.length]

    if (melodyNote > 0) {
      this.playVoice(midiToFreq(melodyNote), now, dur, track.style, 'lead')
    }
    if (bassNote > 0) {
      this.playVoice(midiToFreq(bassNote), now, dur * 1.15, track.style, 'bass')
    }

    this.step++
  }

  private playVoice(
    freq: number,
    startTime: number,
    duration: number,
    style: OstTrack['style'],
    role: 'lead' | 'bass'
  ) {
    if (!this.ctx || !this.masterGain) return

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    const filter = this.ctx.createBiquadFilter()

    if (style === '8bit') {
      osc.type = role === 'lead' ? 'square' : 'triangle'
      filter.type = 'lowpass'
      filter.frequency.value = role === 'lead' ? 3200 : 1200
    } else if (style === '16bit') {
      osc.type = role === 'lead' ? 'sawtooth' : 'square'
      filter.type = 'lowpass'
      filter.frequency.value = role === 'lead' ? 2800 : 900
    } else if (style === 'rock') {
      osc.type = 'sawtooth'
      filter.type = 'lowpass'
      filter.frequency.value = role === 'lead' ? 3400 : 800
    } else if (style === 'ambient') {
      osc.type = 'sine'
      filter.type = 'lowpass'
      filter.frequency.value = 1800
    } else if (style === 'synth') {
      osc.type = role === 'lead' ? 'sawtooth' : 'triangle'
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(2600, startTime)
      filter.frequency.exponentialRampToValueAtTime(700, startTime + duration)
    } else {
      // orchestral
      osc.type = role === 'lead' ? 'triangle' : 'sawtooth'
      filter.type = 'lowpass'
      filter.frequency.value = role === 'lead' ? 2400 : 700
    }

    osc.frequency.setValueAtTime(freq, startTime)

    const peak = role === 'lead' ? 0.16 : 0.13
    const attack = style === 'ambient' || style === 'orchestral' ? 0.04 : 0.01
    gain.gain.setValueAtTime(0.0001, startTime)
    gain.gain.linearRampToValueAtTime(peak, startTime + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    osc.start(startTime)
    osc.stop(startTime + duration + 0.02)
  }
}

export const ostEngine = new OstSynthEngine()
