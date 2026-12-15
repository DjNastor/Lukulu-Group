import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2Icon,
  Music2Icon,
  PlayIcon,
  RotateCcwIcon,
  SlidersHorizontalIcon,
  SquareIcon,
  Volume2Icon,
} from 'lucide-react';
import {
  DAW_EXERCISES,
  evaluateDawExercise,
  getPresetDawPattern,
  toggleDawStep,
  type DawPattern,
  type DawTrackName,
} from '../utils/academyLogic';

interface DawSimulatorProps {
  completedExerciseIds: string[];
  onCompleteExercise: (exerciseId: string, exerciseTitle: string) => void;
}

const TRACK_LABELS: Array<{ id: DawTrackName; label: string; short: string }> = [
  { id: 'kick', label: 'Kick Drum', short: 'KK' },
  { id: 'snare', label: 'Snare / Clap', short: 'SN' },
  { id: 'hat', label: 'Hi-Hat', short: 'HH' },
  { id: 'logDrum', label: 'Log Drum / Bass', short: 'LG' },
];

const CHORD_OPTIONS = [
  'A Minor (A - C - E)',
  'F Major 7 (F - A - C - E)',
  'C Major (C - E - G)',
  'G Dominant 7 (G - B - D - F)',
] as const;

function playSynthesizedHit(ctx: AudioContext, track: DawTrackName) {
  const now = ctx.currentTime;
  if (track === 'kick' || track === 'logDrum') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = track === 'logDrum' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(track === 'logDrum' ? 110 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(track === 'logDrum' ? 52 : 42, now + 0.14);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
    return;
  }

  // Snare or Hi-Hat noise burst
  const bufferSize = Math.floor(ctx.sampleRate * (track === 'snare' ? 0.11 : 0.045));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = track === 'hat' ? 'highpass' : 'bandpass';
  filter.frequency.value = track === 'hat' ? 6500 : 1800;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(track === 'snare' ? 0.25 : 0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + (track === 'snare' ? 0.11 : 0.045));

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(now);
}

export function DawSimulator({ completedExerciseIds, onCompleteExercise }: DawSimulatorProps) {
  const [selectedExerciseId, setSelectedExerciseId] = useState(DAW_EXERCISES[0].id);
  const exercise = DAW_EXERCISES.find((item) => item.id === selectedExerciseId) ?? DAW_EXERCISES[0];

  const [pattern, setPattern] = useState<DawPattern>(() => getPresetDawPattern(DAW_EXERCISES[0].id));
  const [bpm, setBpm] = useState<number>(DAW_EXERCISES[0].targetBpm);
  const [selectedChord, setSelectedChord] = useState<string>(DAW_EXERCISES[0].expectedChord);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState<number>(-1);
  const [mutedAudio, setMutedAudio] = useState(false);
  const [arrangementSlot, setArrangementSlot] = useState<'Intro' | 'Verse' | 'Drop' | 'Outro'>('Drop');
  const [channelGains, setChannelGains] = useState<Record<DawTrackName, number>>({
    kick: 85,
    snare: 75,
    hat: 65,
    logDrum: 80,
  });
  const [checkResult, setCheckResult] = useState<{
    passed: boolean;
    feedback: string[];
  } | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const patternRef = useRef(pattern);
  const mutedRef = useRef(mutedAudio);

  patternRef.current = pattern;
  mutedRef.current = mutedAudio;

  useEffect(() => {
    if (!isPlaying) {
      setCurrentStep(-1);
      return;
    }

    const stepMs = (60 / bpm / 4) * 1000;
    let step = 0;

    const timer = window.setInterval(() => {
      setCurrentStep(step);
      if (!mutedRef.current && audioCtxRef.current) {
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => undefined);
        }
        (Object.keys(patternRef.current) as DawTrackName[]).forEach((track) => {
          if (patternRef.current[track][step]) {
            try {
              playSynthesizedHit(ctx, track);
            } catch {
              // Ignore audio errors in muted/headless browsers
            }
          }
        });
      }
      step = (step + 1) % 16;
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, bpm]);

  const handleSelectExercise = (id: string) => {
    const next = DAW_EXERCISES.find((e) => e.id === id) ?? DAW_EXERCISES[0];
    setSelectedExerciseId(next.id);
    setPattern(getPresetDawPattern(next.id));
    setBpm(next.targetBpm);
    setSelectedChord(CHORD_OPTIONS[0]);
    setCheckResult(null);
    setIsPlaying(false);
  };

  const togglePlay = () => {
    if (!isPlaying && !audioCtxRef.current && typeof window !== 'undefined') {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) {
        try {
          audioCtxRef.current = new AudioCtor();
        } catch {
          audioCtxRef.current = null;
        }
      }
    }
    setIsPlaying((prev) => !prev);
  };

  const handleStepToggle = (track: DawTrackName, stepIndex: number) => {
    setPattern((prev) => toggleDawStep(prev, track, stepIndex));
    setCheckResult(null);
  };

  const handleEvaluate = () => {
    const result = evaluateDawExercise(exercise, pattern, selectedChord);
    setCheckResult({ passed: result.passed, feedback: result.feedback });
    if (result.passed) {
      onCompleteExercise(exercise.id, exercise.title);
    }
  };

  const isCompleted = completedExerciseIds.includes(exercise.id);

  return (
    <div className="academy-panel daw-simulator">
      <div className="academy-panel__head">
        <div>
          <p className="console-label">LUKULU DAW SIMULATOR · EDUCATIONAL LAB</p>
          <h2>Interactive step sequencer, mixer &amp; arrangement trainer</h2>
          <p>
            Educational tool for practicing drum patterns, playlist arrangement sections, mixer
            balance, and chord theory. This browser simulator is an Academy learning lab—it is not
            FL Studio or a full commercial DAW audio engine.
          </p>
        </div>
        <div className="daw-status-readout tabular-nums">
          <span>
            Completed: <strong>{completedExerciseIds.length} / {DAW_EXERCISES.length}</strong>
          </span>
        </div>
      </div>

      <div className="daw-exercise-tabs" role="tablist" aria-label="Choose DAW exercise">
        {DAW_EXERCISES.map((item) => {
          const done = completedExerciseIds.includes(item.id);
          const active = item.id === exercise.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`daw-exercise-tab ${active ? 'is-active' : ''}`}
              onClick={() => handleSelectExercise(item.id)}
            >
              <span>{item.genre}</span>
              <strong>{item.title}</strong>
              <small>{done ? 'Completed' : `Target ${item.targetBpm} BPM`}</small>
            </button>
          );
        })}
      </div>

      <div className="daw-brief">
        <div>
          <Music2Icon aria-hidden="true" />
          <div>
            <strong>Exercise brief · Playlist section: {arrangementSlot}</strong>
            <p>{exercise.objective}</p>
          </div>
        </div>
        <div className="daw-transport">
          <button type="button" className="button button-primary" onClick={togglePlay}>
            {isPlaying ? <SquareIcon aria-hidden="true" /> : <PlayIcon aria-hidden="true" />}
            <span>{isPlaying ? 'Stop' : 'Play loop'}</span>
          </button>
          <label className="daw-bpm-control tabular-nums">
            <span>
              <SlidersHorizontalIcon aria-hidden="true" /> Tempo: {bpm} BPM
            </span>
            <input
              type="range"
              min={80}
              max={145}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              aria-label="Tempo in beats per minute"
            />
          </label>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => setMutedAudio((m) => !m)}
            aria-pressed={mutedAudio}
          >
            <Volume2Icon aria-hidden="true" />
            <span>{mutedAudio ? 'Unmute' : 'Mute audio'}</span>
          </button>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => {
              setPattern(getPresetDawPattern(exercise.id));
              setCheckResult(null);
            }}
          >
            <RotateCcwIcon aria-hidden="true" />
            <span>Reset pattern</span>
          </button>
        </div>
      </div>

      <div className="daw-concept-strip" aria-label="Playlist arrangement and mixer concept controls">
        <div className="daw-arrangement-bar" role="group" aria-label="Playlist arrangement marker">
          <span className="console-label">PLAYLIST ARRANGEMENT</span>
          <div className="drive-vault__filters">
            {(['Intro', 'Verse', 'Drop', 'Outro'] as const).map((slot) => (
              <button
                key={slot}
                type="button"
                className={`drive-vault__filter ${arrangementSlot === slot ? 'is-active' : ''}`}
                onClick={() => setArrangementSlot(slot)}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>

        <div className="daw-mixer-strip">
          <span className="console-label">MIXER CHANNEL LEVELS (CONCEPT)</span>
          <div className="daw-mixer-sliders tabular-nums">
            {TRACK_LABELS.map((track) => (
              <label key={track.id}>
                <span>
                  {track.short} {channelGains[track.id]}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={channelGains[track.id]}
                  onChange={(e) =>
                    setChannelGains((prev) => ({
                      ...prev,
                      [track.id]: Number(e.target.value),
                    }))
                  }
                  aria-label={`${track.label} mixer level`}
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="daw-grid-wrap" role="region" aria-label="16-step beat sequencer">
        <div className="daw-step-header">
          <span className="daw-track-col">Channel</span>
          <div className="daw-steps-row tabular-nums">
            {Array.from({ length: 16 }, (_, i) => (
              <span
                key={i}
                className={`daw-step-num ${currentStep === i ? 'is-playing' : ''}`}
              >
                {String(i + 1).padStart(2, '0')}
              </span>
            ))}
          </div>
        </div>

        {TRACK_LABELS.map((track) => (
          <div key={track.id} className="daw-track-row">
            <div className="daw-track-col">
              <span>{track.short}</span>
              <strong>{track.label}</strong>
            </div>
            <div className="daw-steps-row">
              {pattern[track.id].map((active, stepIdx) => (
                <button
                  key={stepIdx}
                  type="button"
                  aria-label={`${track.label} step ${stepIdx + 1} ${active ? 'active' : 'inactive'}`}
                  aria-pressed={active}
                  className={`daw-step-cell ${active ? 'is-on' : ''} ${
                    stepIdx % 4 === 0 ? 'is-beat-start' : ''
                  } ${currentStep === stepIdx ? 'is-playhead' : ''}`}
                  onClick={() => handleStepToggle(track.id, stepIdx)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="daw-theory-check">
        <label>
          <span>Piano roll &amp; theory check: {exercise.theoryPrompt}</span>
          <select
            value={selectedChord}
            onChange={(e) => {
              setSelectedChord(e.target.value);
              setCheckResult(null);
            }}
          >
            {CHORD_OPTIONS.map((chord) => (
              <option key={chord} value={chord}>
                {chord}
              </option>
            ))}
          </select>
        </label>

        <button type="button" className="button button-primary" onClick={handleEvaluate}>
          <CheckCircle2Icon aria-hidden="true" />
          <span>{isCompleted ? 'Re-check exercise' : 'Complete exercise check'}</span>
        </button>
      </div>

      {checkResult && (
        <div
          className={`status-panel ${
            checkResult.passed ? 'status-panel--success' : 'status-panel--warning'
          }`}
          role="status"
        >
          <CheckCircle2Icon aria-hidden="true" />
          <div>
            <strong>
              {checkResult.passed
                ? 'Exercise completed and logged to your progress record'
                : 'Exercise adjustments needed'}
            </strong>
            {checkResult.passed ? (
              <p>
                {exercise.title} passed pattern and theory checks at{' '}
                <span className="tabular-nums">{bpm} BPM</span> ({arrangementSlot}).
              </p>
            ) : (
              <ul className="daw-feedback-list">
                {checkResult.feedback.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
