import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged, 
  signInWithCustomToken 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  onSnapshot 
} from 'firebase/firestore';
import { 
  Upload, Loader2, Copy, CheckCircle2, AlertCircle, Zap, Target, BookOpen, 
  Star, Settings, Sparkles, TrendingUp, Key, 
  ExternalLink, History, ChevronRight, Eye, Type, BarChart3, 
  MessageSquareQuote, X, Ghost, Users, Mic2, Smartphone
} from 'lucide-react';

// Firebase Initialization
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'jepe-viral-ultra-pwa';

const App = () => {
  const [user, setUser] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [description, setDescription] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [callOut, setCallOut] = useState('');
  const [duration, setDuration] = useState('medium'); 
  const [style, setStyle] = useState('soft'); 
  const [tone, setTone] = useState('satir');
  const [loading, setLoading] = useState(false);
  const [scripts, setScripts] = useState([]);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);
  const [copyStatus, setCopyStatus] = useState({});

  // PWA & Fullscreen Config
  useEffect(() => {
    const cleanUrl = window.location.origin + window.location.pathname;
    const metaTags = [
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
      { name: 'apple-mobile-web-app-title', content: 'JepeViral' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'theme-color', content: '#4f46e5' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover' }
    ];

    metaTags.forEach(tag => {
      let element = document.querySelector(`meta[name="${tag.name}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.name = tag.name;
        document.head.appendChild(element);
      }
      element.content = tag.content;
    });

    const manifest = {
      "id": "jepe-viral-ultra-v3",
      "short_name": "JepeViral",
      "name": "Jepe Viral Ultra Script Writer",
      "icons": [
        {
          "src": "https://cdn-icons-png.flaticon.com/512/7711/7711100.png",
          "sizes": "512x512",
          "type": "image/png",
          "purpose": "any maskable"
        }
      ],
      "start_url": cleanUrl,
      "display": "standalone",
      "orientation": "portrait",
      "theme_color": "#4f46e5",
      "background_color": "#ffffff"
    };
    
    const stringManifest = JSON.stringify(manifest);
    const blob = new Blob([stringManifest], {type: 'application/json'});
    const manifestURL = URL.createObjectURL(blob);
    
    let link = document.querySelector('link[rel="manifest"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    link.href = manifestURL;

    return () => URL.revokeObjectURL(manifestURL);
  }, []);

  // Firebase Auth (Rule 3)
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) { console.error("Auth Error", err); }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // Firestore Sync (Rule 1 & 2)
  useEffect(() => {
    if (!user) return;

    const loadSettings = async () => {
      try {
        const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'config');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) setApiKey(docSnap.data().apiKey || '');
      } catch (err) { console.error("Load Settings Error", err); }
    };

    const q = collection(db, 'artifacts', appId, 'users', user.uid, 'scripts');
    const unsubscribeHistory = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setHistory(docs.sort((a, b) => b.createdAt - a.createdAt));
    }, (err) => console.error("History Error", err));

    loadSettings();
    return () => unsubscribeHistory();
  }, [user]);

  const saveApiKey = async (newKey) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'config'), {
        apiKey: newKey,
        updatedAt: Date.now()
      });
      setApiKey(newKey);
      setShowSettings(false);
      setError(null);
    } catch (err) { setError("Gagal menyimpan API Key."); }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        setImage(reader.result.split(',')[1]); 
      };
      reader.readAsDataURL(file);
    }
  };

  const generateScripts = async () => {
    if (!apiKey) { setShowSettings(true); setError("API Key belum disetting!"); return; }
    if (!description && !image) { setError("Isi deskripsi atau upload foto produk!"); return; }

    setLoading(true);
    setError(null);

    const toneLabel = toneOptions.find(t => t.id === tone)?.label;
    const styleLabel = styleOptions.find(s => s.id === style)?.label;
    const durationLabel = durationOptions.find(d => d.id === duration)?.label;

    const payload = {
      contents: [{ 
        parts: [
          { text: `PRODUK: ${description}\nTARGET: ${targetAudience}\nSAPAAN: ${callOut}\nTIPE KONTEN: ${styleLabel}\nTONE BAHASA: ${toneLabel}\nDURASI: ${durationLabel}\n\nBuat 10 variasi script video viral.` }, 
          ...(image ? [{ inlineData: { mimeType: "image/png", data: image } }] : [])
        ] 
      }],
      systemInstruction: { 
        parts: [{ 
          text: `Anda adalah Scriptwriter Video Pendek (TikTok/Reels/Shorts) nomor 1.
          WAJIB MENGIKUTI ATURAN:
          1. Tipe Konten: ${styleLabel}. Tone: ${toneLabel}.
          2. Jika FORMAL: Gunakan bahasa sopan, baku tapi tetap persuasif (cocok untuk target Bapak/Ibu).
          3. Jika SATIR: Gunakan sindiran tajam, sarkasme, dan point-of-view yang menertawakan masalah audiens.
          4. Narasi (body) WAJIB menyertakan penanda jeda seperti [Pause] atau ... untuk intonasi talent.
          5. Visual WAJIB memiliki timestamp detail (misal: 00-03s: [Aksi], 03-07s: [Aksi]).
          
          Output HARUS dalam JSON ARRAY berisi 10 objek dengan key: 'hook', 'body', 'visuals', 'caption', 'viral_score', 'viral_reason'.` 
        }] 
      },
      generationConfig: { 
        responseMimeType: "application/json",
        temperature: 0.95
      }
    };

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const result = await response.json();
      const textOutput = result.candidates?.[0]?.content?.parts?.[0]?.text;
      const content = JSON.parse(textOutput || "[]");
      setScripts(content);

      if (user && content.length > 0) {
        const historyDocRef = doc(collection(db, 'artifacts', appId, 'users', user.uid, 'scripts'));
        await setDoc(historyDocRef, {
          data: content,
          description: description ? description.substring(0, 50) : "Analisa Visual",
          createdAt: Date.now()
        });
      }
    } catch (err) {
      setError("Gagal memproses AI. Cek koneksi atau API Key.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text, key) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    setCopyStatus(prev => ({ ...prev, [key]: true }));
    setTimeout(() => setCopyStatus(prev => ({ ...prev, [key]: false })), 2000);
    document.body.removeChild(textArea);
  };

  const styleOptions = [
    { id: 'hard', label: 'Hardselling', icon: <Zap size={14} /> },
    { id: 'soft', label: 'Softselling', icon: <Target size={14} /> },
    { id: 'story', label: 'Storytelling', icon: <BookOpen size={14} /> },
    { id: 'review', label: 'Review Produk', icon: <Star size={14} /> },
    { id: 'ugc', label: 'UGC Style', icon: <Mic2 size={14} /> },
  ];

  const toneOptions = [
    { id: 'formal', label: 'Formal', icon: '👔' },
    { id: 'friendly', label: 'Friendly', icon: '🤝' },
    { id: 'genz', label: 'Gen-Z', icon: '💅' },
    { id: 'satir', label: 'Satir', icon: '💀' },
  ];

  const durationOptions = [
    { id: 'short', label: '15-30s' },
    { id: 'medium', label: '45-60s' },
    { id: 'long', label: '90s+' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20 selection:bg-indigo-100 selection:text-indigo-900">
      <header className="bg-indigo-600 sticky top-0 z-50 shadow-md pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <Sparkles size={24} fill="white" className="animate-pulse" />
            <h1 className="font-black text-lg tracking-tighter uppercase italic">JepeViral Ultra</h1>
          </div>
          <button 
            onClick={() => setShowSettings(true)}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors relative border border-white/20 text-white"
          >
            <Settings size={20} />
            {!apiKey && <span className="absolute top-0 right-0 w-3 h-3 bg-red-400 rounded-full border-2 border-indigo-600 animate-ping"></span>}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Controls Panel */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 p-6 space-y-6">
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Users size={12}/> Target</label>
                <input className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm outline-none focus:ring-2 ring-indigo-500/10" placeholder="e.g. Ibu" value={targetAudience} onChange={e => setTargetAudience(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Mic2 size={12}/> Sapaan</label>
                <input className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm outline-none focus:ring-2 ring-indigo-500/10" placeholder="e.g. Bun" value={callOut} onChange={e => setCallOut(e.target.value)} />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tone Bahasa</label>
              <div className="grid grid-cols-2 gap-2">
                {toneOptions.map(t => (
                  <button key={t.id} onClick={() => setTone(t.id)} className={`px-4 py-3 rounded-2xl text-[11px] font-black transition-all flex items-center gap-2 border-2 ${tone === t.id ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-200'}`}>
                    <span className="text-base">{t.icon}</span> {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tipe Konten</label>
              <div className="flex flex-wrap gap-2">
                {styleOptions.map(s => (
                  <button key={s.id} onClick={() => setStyle(s.id)} className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase border-2 transition-all flex items-center gap-2 ${style === s.id ? 'bg-slate-900 border-slate-900 text-white shadow-md' : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'}`}>
                    {s.icon} {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Deskripsi Produk</label>
              <textarea 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm h-32 resize-none outline-none focus:ring-2 ring-indigo-500/10" 
                placeholder="Apa yang bikin produk ini spesial?" 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
              />
            </div>

            <div className="flex gap-3">
              <label className="flex-1 h-24 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-all overflow-hidden relative">
                {imagePreview ? (
                  <img src={imagePreview} className="w-full h-full object-cover" />
                ) : (
                  <>
                    <Upload size={24} className="text-indigo-400 mb-1" />
                    <span className="text-[10px] font-black text-slate-400 uppercase">Foto Produk</span>
                  </>
                )}
                <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
              </label>
              <div className="w-24 flex flex-col gap-1.5">
                {durationOptions.map(d => (
                  <button key={d.id} onClick={() => setDuration(d.id)} className={`flex-1 rounded-xl text-[9px] font-black uppercase border-2 transition-all ${duration === d.id ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'bg-white border-slate-100 text-slate-400'}`}>{d.label}</button>
                ))}
              </div>
            </div>

            <button 
              onClick={generateScripts} 
              disabled={loading} 
              className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-3 transition-all active:scale-95"
            >
              {loading ? <Loader2 size={20} className="animate-spin" /> : <TrendingUp size={20} />}
              {loading ? "Menulis..." : "Generate Script"}
            </button>
          </div>

          {/* History Widget */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm hidden lg:block">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><History size={14}/> Riwayat Cloud</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {history.length === 0 && <p className="text-[10px] text-slate-300 italic p-4 text-center">Belum ada riwayat</p>}
              {history.map((h, i) => (
                <button key={i} onClick={() => setScripts(h.data)} className="w-full text-left p-3 rounded-xl hover:bg-indigo-50 border border-transparent hover:border-indigo-100 transition-all flex justify-between items-center group">
                  <div className="truncate pr-2">
                    <p className="text-xs font-black text-slate-700 truncate">{h.description}</p>
                    <p className="text-[9px] text-slate-400 uppercase mt-1 font-bold">{new Date(h.createdAt).toLocaleDateString()}</p>
                  </div>
                  <ChevronRight size={14} className="text-slate-300 group-hover:text-indigo-600" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Output Section */}
        <div className="lg:col-span-8 space-y-6">
          {error && (
            <div className="bg-red-50 border-2 border-red-100 p-5 rounded-2xl flex items-center gap-4 text-red-600 text-xs font-black">
              <AlertCircle size={20} /> {error}
            </div>
          )}

          {scripts.length === 0 && !loading && (
            <div className="h-[400px] bg-white rounded-[3rem] border-4 border-dashed border-slate-100 flex flex-col items-center justify-center text-slate-200">
              <Ghost size={60} className="mb-4 opacity-10" />
              <p className="text-sm font-black tracking-widest uppercase opacity-20">Script Siap Dibuat</p>
            </div>
          )}

          {loading && (
            <div className="space-y-6">
              {[1, 2].map(n => (
                <div key={n} className="bg-white h-80 rounded-[2.5rem] border border-slate-200 animate-pulse p-10 flex flex-col gap-6">
                   <div className="h-6 w-1/3 bg-slate-100 rounded-lg"></div>
                   <div className="h-12 w-full bg-slate-50 rounded-xl"></div>
                   <div className="grid grid-cols-2 gap-6 h-full">
                      <div className="bg-slate-50 rounded-3xl"></div>
                      <div className="bg-slate-50 rounded-3xl"></div>
                   </div>
                </div>
              ))}
            </div>
          )}

          {scripts.map((s, idx) => (
            <div key={idx} className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-500">
              <div className="bg-slate-900 p-6 px-8 flex justify-between items-center text-white">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center font-black text-lg shadow-lg border-2 border-white/10 -rotate-3">{idx + 1}</div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Viral Index</span>
                    <span className="text-indigo-400 font-black text-sm italic">⭐ {s.viral_score}/10</span>
                  </div>
                </div>
                <button onClick={() => copyToClipboard(s.body, `s-${idx}`)} className="bg-indigo-600 hover:bg-indigo-500 p-2.5 rounded-xl transition-all flex items-center gap-2 text-[10px] font-black uppercase px-5 active:scale-95">
                  {copyStatus[`s-${idx}`] ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                  {copyStatus[`s-${idx}`] ? 'Disalin' : 'Copy'}
                </button>
              </div>

              <div className="p-8 space-y-10">
                <div className="bg-indigo-50 p-5 rounded-3xl border border-indigo-100 flex items-start gap-4">
                  <BarChart3 size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] font-bold text-indigo-900 leading-relaxed italic">
                    "{s.viral_reason}"
                  </p>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2 ml-1">
                    <Zap size={14} fill="currentColor" /> Hook Utama
                  </label>
                  <p className="text-2xl md:text-3xl font-black text-slate-900 leading-tight border-l-4 border-indigo-500 pl-6 py-1">
                    "{s.hook}"
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Eye size={12} /> Visual (Storyline)</label>
                    <div className="text-[11px] font-bold text-slate-500 leading-relaxed bg-slate-50 p-6 rounded-3xl border border-slate-100 min-h-[150px] whitespace-pre-wrap font-mono">
                      {s.visuals}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2"><Type size={12} /> Narasi (Voiceover)</label>
                    <div className="text-[13px] font-black text-slate-800 leading-relaxed bg-white p-6 rounded-3xl border-2 border-indigo-50 shadow-sm min-h-[150px] whitespace-pre-wrap">
                      {s.body}
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-slate-50">
                  <div className="flex justify-between items-center mb-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><MessageSquareQuote size={12} /> Caption SEO</label>
                    <button onClick={() => copyToClipboard(s.caption, `c-${idx}`)} className="text-[10px] font-black uppercase text-indigo-600 hover:underline">
                      Copy Caption
                    </button>
                  </div>
                  <div className="text-[11px] font-bold text-slate-500 italic bg-slate-50/50 p-6 rounded-3xl border border-slate-100">
                    {s.caption}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-xl z-[100] flex items-end md:items-center justify-center animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-t-[3.5rem] md:rounded-[3.5rem] p-8 md:p-12 shadow-2xl relative border-t-[12px] border-indigo-600 animate-in slide-in-from-bottom-20 duration-500">
            <button onClick={() => setShowSettings(false)} className="absolute right-8 top-8 p-2 text-slate-300 hover:text-slate-600 bg-slate-50 rounded-full transition-all">
              <X size={24} />
            </button>
            <h2 className="font-black text-2xl mb-8 flex items-center gap-3 tracking-tighter uppercase italic"><Key size={24} className="text-indigo-600"/> API Konfigurasi</h2>
            
            <div className="space-y-8">
              {/* PWA Info */}
              <div className="bg-indigo-600 p-6 rounded-[2rem] text-white shadow-2xl shadow-indigo-200">
                <div className="flex items-center gap-3 mb-3">
                  <Smartphone size={20} className="animate-bounce" />
                  <span className="font-black text-[11px] uppercase tracking-widest">Wajib: Cara Jadi App</span>
                </div>
                <div className="space-y-3 text-[10px] font-bold opacity-90 leading-relaxed">
                  <p>Aplikasi ini sekarang punya ID baru. Agar <span className="underline italic">Fullscreen</span> tanpa bar browser:</p>
                  <ol className="list-decimal list-inside space-y-1 ml-1">
                    <li>Hapus icon JepeViral yang lama di HP kamu.</li>
                    <li>Buka kembali halaman ini di Safari/Chrome.</li>
                    <li>Klik <span className="bg-white/20 px-1.5 rounded">Share / Titik Tiga</span>.</li>
                    <li>Klik <span className="underline font-black">"Add to Home Screen"</span>.</li>
                    <li>Buka dari icon baru yang muncul.</li>
                  </ol>
                </div>
              </div>

              <div className="space-y-3">
                 <div className="flex justify-between items-end px-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Gemini API Key</label>
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" className="text-[10px] text-indigo-600 font-black flex items-center gap-1 hover:underline">Ambil Key <ExternalLink size={10}/></a>
                 </div>
                 <input 
                  type="password" 
                  className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-mono outline-none focus:border-indigo-500 shadow-inner transition-all" 
                  placeholder="Tempel API Key di sini..." 
                  value={apiKey} 
                  onChange={e => setApiKey(e.target.value)} 
                 />
              </div>

              <button 
                onClick={() => saveApiKey(apiKey)} 
                className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:bg-black active:scale-95 transition-all"
              >
                Aktifkan Aplikasi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;

