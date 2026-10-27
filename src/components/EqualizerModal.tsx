import React from 'react';
import { EqualizerSettings } from '../types/music';
import { EQ_FREQUENCIES } from './AudioEngine';
import { EQ_PRESETS } from '../services/mockData';
import { Sliders, RotateCcw, Volume2, Sparkles, X } from 'lucide-react';

interface EqualizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: EqualizerSettings;
  onChange: (newSettings: EqualizerSettings) => void;
}

export const EqualizerModal: React.FC<EqualizerModalProps> = ({
  isOpen,
  onClose,
  settings,
  onChange,
}) => {
  if (!isOpen) return null;

  const handleBandChange = (index: number, val: number) => {
    const updatedBands = [...settings.bands];
    updatedBands[index] = val;
    onChange({
      ...settings,
      preset: 'Custom',
      bands: updatedBands,
    });
  };

  const handlePresetSelect = (presetName: string) => {
    const preset = EQ_PRESETS[presetName];
    if (preset) {
      onChange({
        ...settings,
        preset: presetName,
        preamp: preset.preamp,
        bassBoost: preset.bassBoost,
        bands: [...preset.bands],
      });
    }
  };

  const handleReset = () => {
    handlePresetSelect('Flat / Pure Reference');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-zinc-900/90 border border-white/10 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-2xl text-white p-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Sliders size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2">
                Hi-Fi 10-Band Graphic Equalizer
                <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono">
                  DSP Engine
                </span>
              </h2>
              <p className="text-xs text-zinc-400">High precision audio filter matrix & dynamic acoustic shaper</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Master Toggle */}
            <label className="flex items-center gap-2 cursor-pointer bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 text-xs">
              <input
                type="checkbox"
                checked={settings.isEnabled}
                onChange={(e) => onChange({ ...settings, isEnabled: e.target.checked })}
                className="rounded accent-cyan-400 cursor-pointer"
              />
              <span className={settings.isEnabled ? 'text-cyan-400 font-semibold' : 'text-zinc-400'}>
                {settings.isEnabled ? 'EQ Active' : 'Bypass'}
              </span>
            </label>

            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Presets and Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-6">
          <div className="md:col-span-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2 block">
              Acoustic Profile Presets
            </label>
            <div className="flex flex-wrap gap-1.5">
              {Object.keys(EQ_PRESETS).map((p) => (
                <button
                  key={p}
                  onClick={() => handlePresetSelect(p)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
                    settings.preset === p
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-sm shadow-cyan-500/20 font-medium'
                      : 'bg-white/5 text-zinc-400 border-white/5 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Bass Boost & Pre-amp */}
          <div className="space-y-3 bg-black/40 p-3 rounded-xl border border-white/5">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-zinc-300 flex items-center gap-1">
                  <Sparkles size={12} className="text-purple-400" /> Bass Boost
                </span>
                <span className="font-mono text-purple-400 font-semibold">{settings.bassBoost}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.bassBoost}
                disabled={!settings.isEnabled}
                onChange={(e) =>
                  onChange({ ...settings, preset: 'Custom', bassBoost: parseInt(e.target.value, 10) })
                }
                className="w-full accent-purple-500 h-1.5 bg-zinc-700 rounded-lg cursor-pointer disabled:opacity-40"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-zinc-300 flex items-center gap-1">
                  <Volume2 size={12} className="text-cyan-400" /> Pre-Amp Gain
                </span>
                <span className="font-mono text-cyan-400 font-semibold">{settings.preamp > 0 ? `+${settings.preamp}` : settings.preamp} dB</span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.5"
                value={settings.preamp}
                disabled={!settings.isEnabled}
                onChange={(e) =>
                  onChange({ ...settings, preset: 'Custom', preamp: parseFloat(e.target.value) })
                }
                className="w-full accent-cyan-400 h-1.5 bg-zinc-700 rounded-lg cursor-pointer disabled:opacity-40"
              />
            </div>
          </div>
        </div>

        {/* 10-Band Sliders Matrix */}
        <div className="bg-black/50 p-4 rounded-xl border border-white/5">
          <div className="flex justify-between items-center text-[10px] text-zinc-500 font-mono mb-2">
            <span>+12 dB</span>
            <span>0 dB (Flat)</span>
            <span>-12 dB</span>
          </div>

          <div className="grid grid-cols-10 gap-2 h-44 items-center px-2">
            {EQ_FREQUENCIES.map((freq, idx) => {
              const val = settings.bands[idx] || 0;
              const formattedFreq = freq >= 1000 ? `${freq / 1000}k` : `${freq}`;

              return (
                <div key={freq} className="flex flex-col items-center h-full justify-between">
                  {/* Current gain value */}
                  <span className="text-[10px] font-mono text-cyan-400 font-medium">
                    {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}
                  </span>

                  {/* Vertical Range Slider */}
                  <div className="h-28 flex items-center justify-center relative">
                    <input
                      type="range"
                      min="-12"
                      max="12"
                      step="0.5"
                      value={val}
                      disabled={!settings.isEnabled}
                      onChange={(e) => handleBandChange(idx, parseFloat(e.target.value))}
                      className="slider-vertical accent-cyan-400 h-28 w-2 bg-zinc-800 rounded-lg cursor-pointer disabled:opacity-30"
                    />
                  </div>

                  {/* Frequency label */}
                  <span className="text-[11px] font-mono text-zinc-400 mt-1">{formattedFreq}Hz</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/10">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/5 border border-white/5"
          >
            <RotateCcw size={13} /> Reset Flat
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-semibold hover:shadow-lg hover:shadow-cyan-500/25 transition-all"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
