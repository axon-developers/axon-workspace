import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../lib/ToastContext';
import { 
  Sun, Moon, Monitor, Palette, Folder, Download, ShieldCheck, Check, Sparkles, 
  User, Camera, Upload, Trash2, Briefcase, Smile, Server
} from 'lucide-react';

export interface Settings {
  theme: 'dark' | 'light' | 'system';
  accentColor: 'purple' | 'blue' | 'teal' | 'rose' | 'amber';
  fontSize: 'small' | 'medium' | 'large';
  userName?: string;
  userTitle?: string;
  profilePic?: string; // Base64 data URL or avatar preset identifier
  disableSslVerification?: boolean; // Postman/Insomnia SSL verification bypass
  serverPort?: number; // Configurable HTTP listening port
}

interface SettingsModuleProps {
  onSettingsChange?: (newSettings: Settings) => void;
}

const AVATAR_PRESETS = [
  { id: 'gradient-purple', label: 'Violet Neon', bg: 'bg-gradient-to-tr from-purple-600 to-indigo-600 text-white' },
  { id: 'gradient-emerald', label: 'Emerald Mint', bg: 'bg-gradient-to-tr from-emerald-600 to-teal-600 text-white' },
  { id: 'gradient-rose', label: 'Rose Gold', bg: 'bg-gradient-to-tr from-rose-600 to-pink-600 text-white' },
  { id: 'gradient-amber', label: 'Amber Sun', bg: 'bg-gradient-to-tr from-amber-500 to-orange-600 text-white' },
  { id: 'gradient-sky', label: 'Ocean Sky', bg: 'bg-gradient-to-tr from-sky-500 to-blue-700 text-white' },
  { id: 'gradient-cyber', label: 'Cyber Neon', bg: 'bg-gradient-to-tr from-fuchsia-600 to-cyan-500 text-white' },
];

export function SettingsModule({ onSettingsChange }: SettingsModuleProps) {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<Settings>({
    theme: 'dark',
    accentColor: 'purple',
    fontSize: 'medium',
    userName: 'Axon User',
    userTitle: 'Workspace Lead',
    profilePic: ''
  });

  const [userNameInput, setUserNameInput] = useState('Axon User');
  const [userTitleInput, setUserTitleInput] = useState('Workspace Lead');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const data = await apiFetch<Settings>('/settings');
      setSettings(data);
      setUserNameInput(data.userName || 'Axon User');
      setUserTitleInput(data.userTitle || 'Workspace Lead');
      if (data.theme) localStorage.setItem('axon_theme', data.theme);
      if (data.accentColor) {
        localStorage.setItem('axon_accent', data.accentColor);
        document.documentElement.setAttribute('data-accent', data.accentColor);
      }
      localStorage.setItem('axon_settings', JSON.stringify(data));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (updatedSettings: Settings) => {
    setSettings(updatedSettings);
    
    // Immediately cache and apply theme and data-accent attribute
    if (updatedSettings.theme) localStorage.setItem('axon_theme', updatedSettings.theme);
    if (updatedSettings.accentColor) {
      localStorage.setItem('axon_accent', updatedSettings.accentColor);
      document.documentElement.setAttribute('data-accent', updatedSettings.accentColor);
    }
    localStorage.setItem('axon_settings', JSON.stringify(updatedSettings));

    if (onSettingsChange) {
      onSettingsChange(updatedSettings);
    }

    setSaving(true);
    try {
      await apiFetch<Settings>('/settings', {
        method: 'POST',
        body: JSON.stringify(updatedSettings)
      });
      showToast('Settings saved successfully');
    } catch (e) {
      console.error(e);
      showToast('Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSave({
      ...settings,
      userName: userNameInput.trim() || 'Axon User',
      userTitle: userTitleInput.trim() || 'Workspace Lead'
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast('Profile picture must be under 2MB', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      handleSave({
        ...settings,
        profilePic: base64String
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (presetBg: string) => {
    handleSave({
      ...settings,
      profilePic: presetBg
    });
  };

  const handleClearPic = () => {
    handleSave({
      ...settings,
      profilePic: ''
    });
  };

  const accentColors = [
    { id: 'purple', name: 'Violet', bg: 'bg-violet-600', activeBorder: 'border-violet-500' },
    { id: 'blue', name: 'Blue', bg: 'bg-blue-600', activeBorder: 'border-blue-500' },
    { id: 'teal', name: 'Teal', bg: 'bg-teal-600', activeBorder: 'border-teal-500' },
    { id: 'rose', name: 'Rose', bg: 'bg-rose-600', activeBorder: 'border-rose-500' },
    { id: 'amber', name: 'Amber', bg: 'bg-amber-600', activeBorder: 'border-amber-500' },
  ] as const;

  // Helper for rendering current avatar
  const renderAvatar = () => {
    const pic = settings.profilePic || '';
    if (pic.startsWith('data:image')) {
      return <img src={pic} alt="Profile" className="w-full h-full object-cover" />;
    }
    if (pic.startsWith('bg-')) {
      return (
        <div className={`w-full h-full ${pic} flex items-center justify-center font-bold text-xl uppercase`}>
          {(settings.userName || 'A').substring(0, 2)}
        </div>
      );
    }
    return (
      <div className="w-full h-full bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-xl uppercase">
        {(settings.userName || 'A').substring(0, 2)}
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl w-full pb-12">
      <div className="border-b border-zinc-200 dark:border-zinc-800/60 pb-4">
        <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white">Application Settings</h2>
        <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm mt-0.5">Customize user profile, theme mode, dynamic accent colors, and file storage settings.</p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-48 text-zinc-400">
          <div className="animate-spin rounded-full h-7 w-7 border-t-2 border-b-2 border-violet-500 mb-2"></div>
          <p className="text-xs font-medium">Loading settings...</p>
        </div>
      ) : (
        <div className="space-y-6">

          {/* USER PROFILE CUSTOMIZATION CARD */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-6 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
                <User size={20} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-zinc-900 dark:text-white">User Profile</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Personalize your display name, role title, and avatar picture.</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pt-2">
              {/* Avatar Preview & Actions */}
              <div className="flex flex-col items-center space-y-3 shrink-0">
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-violet-500/40 shadow-lg">
                  {renderAvatar()}
                  <label 
                    className="absolute bottom-1 right-1 p-1.5 rounded-lg bg-black/70 hover:bg-black text-white cursor-pointer transition-colors shadow-md"
                    title="Upload Custom Photo"
                  >
                    <Camera size={14} />
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageUpload} 
                      className="hidden" 
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs">
                    <Upload size={12} />
                    Upload
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageUpload} 
                      className="hidden" 
                    />
                  </label>
                  {settings.profilePic && (
                    <button
                      onClick={handleClearPic}
                      className="p-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-red-500/10 hover:text-red-500 text-zinc-500 transition-colors"
                      title="Remove custom picture"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Profile Details Form */}
              <form onSubmit={handleProfileSubmit} className="flex-1 w-full space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                      Display Name *
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 text-zinc-400" size={16} />
                      <input
                        type="text"
                        value={userNameInput}
                        onChange={(e) => setUserNameInput(e.target.value)}
                        required
                        placeholder="e.g. Siva Prasath"
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-sm text-zinc-900 dark:text-white focus:outline-hidden focus:border-violet-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                      Role / Title
                    </label>
                    <div className="relative">
                      <Briefcase className="absolute left-3 top-3 text-zinc-400" size={16} />
                      <input
                        type="text"
                        value={userTitleInput}
                        onChange={(e) => setUserTitleInput(e.target.value)}
                        placeholder="e.g. Lead Software Engineer"
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-sm text-zinc-900 dark:text-white focus:outline-hidden focus:border-violet-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Avatar Presets Grid */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                    Or Choose Avatar Theme Preset
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {AVATAR_PRESETS.map(preset => {
                      const isActive = settings.profilePic === preset.bg;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset.bg)}
                          className={`w-9 h-9 rounded-xl ${preset.bg} flex items-center justify-center text-xs font-bold transition-all ${
                            isActive ? 'ring-2 ring-violet-500 scale-110 shadow-md' : 'hover:scale-105 opacity-80 hover:opacity-100'
                          }`}
                          title={preset.label}
                        >
                          {isActive ? <Check size={14} /> : (userNameInput || 'A').substring(0, 1)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shadow-md transition-all"
                  >
                    {saving ? 'Saving Profile...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Theme Mode Card */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <Sun className="text-violet-600 dark:text-violet-400" size={20} />
              <div>
                <h3 className="font-bold text-sm text-zinc-900 dark:text-white">Theme Mode</h3>
                <p className="text-xs text-zinc-500">Choose between light, dark, or system default color scheme.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {[
                { id: 'dark', label: 'Dark Mode', icon: Moon, desc: 'Linear/Vercel zinc dark' },
                { id: 'light', label: 'Light Mode', icon: Sun, desc: 'Airy warm off-white' },
                { id: 'system', label: 'System Sync', icon: Monitor, desc: 'Follow OS preference' },
              ].map(mode => {
                const Icon = mode.icon;
                const active = settings.theme === mode.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => handleSave({ ...settings, theme: mode.id as Settings['theme'] })}
                    className={`flex items-start gap-3 p-4 rounded-xl border transition-all text-left ${
                      active
                        ? 'bg-violet-50 dark:bg-violet-500/10 border-violet-300 dark:border-violet-500/40 text-zinc-900 dark:text-white font-bold shadow-2xs'
                        : 'bg-zinc-50 dark:bg-zinc-950/40 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${active ? 'bg-violet-600 text-white' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'}`}>
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                        {mode.label}
                        {active && <Check size={14} className="text-violet-600 dark:text-violet-400" />}
                      </div>
                      <span className="text-[10px] text-zinc-500">{mode.desc}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Selection Card */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <Palette className="text-violet-600 dark:text-violet-400" size={20} />
              <div>
                <h3 className="font-bold text-sm text-zinc-900 dark:text-white">Theme Accent Color</h3>
                <p className="text-xs text-zinc-500">Select primary accent theme color for navigation, buttons, and highlights.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
              {accentColors.map(color => {
                const isActive = settings.accentColor === color.id;

                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => handleSave({ ...settings, accentColor: color.id })}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-bold transition-all ${
                      isActive
                        ? `bg-zinc-100 dark:bg-zinc-800 ${color.activeBorder} ring-2 ring-violet-500/20 text-zinc-900 dark:text-white shadow-sm`
                        : 'bg-zinc-50 dark:bg-zinc-950/40 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className={`h-4 w-4 rounded-full ${color.bg} flex items-center justify-center shrink-0 shadow-xs`}>
                      {isActive && <Check size={10} className="text-white font-bold" />}
                    </span>
                    <span>{color.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* HTTPS SSL Certificate Verification (Postman / Insomnia Mode) Card */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="text-violet-600 dark:text-violet-400" size={20} />
                <div>
                  <h3 className="font-bold text-sm text-zinc-900 dark:text-white">SSL Certificate Verification</h3>
                  <p className="text-xs text-zinc-500">Postman / Insomnia mode: Bypass SSL certificate validation when calling self-signed HTTPS microservices.</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSave({ ...settings, disableSslVerification: !settings.disableSslVerification })}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  settings.disableSslVerification ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    settings.disableSslVerification ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="p-3 bg-zinc-50 dark:bg-zinc-950/60 rounded-xl border border-zinc-200 dark:border-zinc-800/80 text-xs text-zinc-600 dark:text-zinc-400 space-y-1">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200 block">
                {settings.disableSslVerification ? '⚠️ SSL Verification Disabled (Insecure / Dev Mode)' : '🔒 SSL Verification Enabled (Strict)'}
              </span>
              <p className="text-[11px] leading-relaxed text-zinc-500">
                {settings.disableSslVerification
                  ? 'Axon will trust all HTTPS certificates (including self-signed, expired, and untrusted CAs) across MReq, DevUtils, and Jenkins connections.'
                  : 'Outbound HTTPS requests require valid, trusted CA certificates. Turn on if connecting to local development microservices with self-signed SSL certs.'}
              </p>
            </div>
          </div>

          {/* Axon Application Server Port Configuration Card */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="text-violet-600 dark:text-violet-400" size={20} />
                <div>
                  <h3 className="font-bold text-sm text-zinc-900 dark:text-white">Axon Server Listening Port</h3>
                  <p className="text-xs text-zinc-500">Configure the HTTP port for Axon's Spring Boot application server (default: 8080).</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 pt-1">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Port Number:</label>
                <input
                  type="number"
                  min={1024}
                  max={65535}
                  value={settings.serverPort || 8080}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setSettings({ ...settings, serverPort: isNaN(val) ? 8080 : val });
                  }}
                  className="w-32 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-violet-500"
                />
              </div>

              <button
                type="button"
                onClick={() => handleSave({ ...settings, serverPort: settings.serverPort || 8080 })}
                className="px-4 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shadow-xs transition-all"
              >
                Save Port Preference
              </button>
            </div>

            <div className="p-3 bg-zinc-50 dark:bg-zinc-950/60 rounded-xl border border-zinc-200 dark:border-zinc-800/80 text-xs text-zinc-600 dark:text-zinc-400 space-y-1 font-mono">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200 block">
                ⚡ Port Resolution Order:
              </span>
              <p className="text-[11px] leading-relaxed text-zinc-500 font-sans">
                CLI Flag (<code className="font-mono text-violet-500">--server.port=9090</code>) &gt; Environment variables (<code className="font-mono text-violet-500">PORT</code> / <code className="font-mono text-violet-500">SERVER_PORT</code>) &gt; Saved Preference (<code className="font-mono text-violet-500">{settings.serverPort || 8080}</code>) &gt; Default (<code className="font-mono text-violet-500">8080</code>).
              </p>
            </div>
          </div>

          {/* Local Storage Card & Backup Export/Import (Feature 10) */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <Folder className="text-violet-600 dark:text-violet-400" size={20} />
              <div>
                <h3 className="font-bold text-sm text-zinc-900 dark:text-white">Data Backup, Export & Local Storage</h3>
                <p className="text-xs text-zinc-500">Export a complete ZIP archive of your Axon workspace JSON files, or restore from a backup.</p>
              </div>
            </div>

            <div className="bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
              <div className="space-y-1">
                <span className="font-semibold text-zinc-800 dark:text-zinc-200 block">Active Data Directory:</span>
                <code className="text-violet-700 dark:text-violet-400 bg-white dark:bg-zinc-900 px-2.5 py-1 rounded font-mono text-[11px] block border border-zinc-200 dark:border-zinc-800">
                  %USERPROFILE%\.axon
                </code>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="/api/backup/export"
                  download
                  className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs transition-all"
                >
                  <Download size={14} /> Export Backup (.ZIP)
                </a>

                <label className="flex items-center gap-1.5 bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all">
                  <Upload size={14} /> Import Backup
                  <input
                    type="file"
                    accept=".zip"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const formData = new FormData();
                      formData.append('file', file);
                      try {
                        const res = await fetch('/api/backup/import', { method: 'POST', body: formData });
                        const data = await res.json();
                        if (data.success) {
                          showToast(data.message || 'Backup restored successfully!', 'success');
                          setTimeout(() => window.location.reload(), 1000);
                        } else {
                          showToast(data.message || 'Failed to restore backup', 'error');
                        }
                      } catch (err) {
                        showToast('Error uploading backup file', 'error');
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
