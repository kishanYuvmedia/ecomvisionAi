import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Image as ImageIcon, 
  Download, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  Trash2,
  Zap,
  User,
  UserPlus,
  UserCheck,
  Key,
  Settings,
  Eye,
  EyeOff
} from 'lucide-react';
import { cn } from './lib/utils';
import { generateEcomImage, ECOM_SCENARIOS, ECOM_SCENARIOS_WITH_MODEL } from './services/gemini';
import confetti from 'canvas-confetti';

interface UploadedFile {
  data: string;
  mimeType: string;
  preview: string;
}

export default function App() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [isConfigured, setIsConfigured] = useState(!!apiKey);
  const [showKey, setShowKey] = useState(false);
  const [tempKey, setTempKey] = useState(apiKey);

  const handleSaveKey = () => {
    if (!tempKey.trim()) return;
    setApiKey(tempKey);
    localStorage.setItem('gemini_api_key', tempKey);
    setIsConfigured(true);
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  if (!isConfigured) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full glass rounded-[40px] p-10 shadow-2xl shadow-blue-100 border border-white"
        >
          <div className="flex flex-col items-center text-center mb-10">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-200 mb-6">
              <Zap className="text-white w-10 h-10 fill-current" />
            </div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 mb-2">EcomVision AI</h1>
            <p className="text-slate-500 text-sm leading-relaxed">
              Professional e-commerce product studio. <br />
              Enter your Gemini API key to get started.
            </p>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Gemini API Key</label>
              <div className="relative">
                <input 
                  type={showKey ? "text" : "password"}
                  value={tempKey}
                  onChange={(e) => setTempKey(e.target.value)}
                  placeholder="Enter your API key..."
                  className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-base focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-mono"
                />
                <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <button 
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button 
              onClick={handleSaveKey}
              disabled={!tempKey.trim()}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold text-lg hover:bg-blue-700 hover:-translate-y-1 active:translate-y-0 transition-all shadow-xl shadow-blue-200 disabled:opacity-50 disabled:shadow-none disabled:translate-y-0"
            >
              Initialize Studio
            </button>

            <div className="pt-4 text-center">
              <p className="text-xs text-slate-400">
                Don't have a key? Get one for free at <br />
                <a href="https://aistudio.google.com/app/apikey" target="_blank" className="text-blue-600 font-semibold hover:underline">Google AI Studio</a>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return <StudioScreen apiKey={apiKey} onReset={() => setIsConfigured(false)} />;
}

function StudioScreen({ apiKey, onReset }: { apiKey: string, onReset: () => void }) {
  const [uploads, setUploads] = useState<UploadedFile[]>([]);
  const [modelType, setModelType] = useState<'none' | 'male' | 'female'>('none');
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File) => {
      if (uploads.length >= 2) return;
      
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setUploads(prev => {
          if (prev.length >= 2) return prev;
          return [...prev, {
            data: base64String,
            mimeType: file.type,
            preview: reader.result as string
          }];
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const removeUpload = (index: number) => {
    setUploads(prev => prev.filter((_, i) => i !== index));
  };

  const generateImages = async () => {
    if (uploads.length < 2) {
      setError("Please upload 2 images of your product from different angles.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setGeneratedImages([]);
    setProgress(0);

    const results: string[] = [];
    const scenarios = modelType === 'none' ? ECOM_SCENARIOS : ECOM_SCENARIOS_WITH_MODEL;
    
    try {
      for (let i = 0; i < scenarios.length; i++) {
        const img = await generateEcomImage(
          uploads.map(u => ({ data: u.data, mimeType: u.mimeType })),
          scenarios[i],
          modelType,
          apiKey
        );
        results.push(img);
        setGeneratedImages([...results]);
        setProgress(((i + 1) / scenarios.length) * 100);
      }
      
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#10b981', '#f59e0b']
      });
    } catch (err) {
      console.error(err);
      setError("Failed to generate images. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadImage = (url: string, index: number) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `product-shot-${index + 1}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadAll = () => {
    generatedImages.forEach((url, i) => {
      setTimeout(() => downloadImage(url, i), i * 200);
    });
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-slate-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
              <Zap className="text-white w-6 h-6 fill-current" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">EcomVision AI</h1>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-widest">Product Studio</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={onReset}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
              title="API Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            {generatedImages.length > 0 && (
              <button 
                onClick={downloadAll}
                className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download All
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-12">
        <div className="grid lg:grid-cols-[400px_1fr] gap-12">
          
          {/* Sidebar: Uploads & Controls */}
          <div className="space-y-8">
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">1. Upload Angles</h2>
                <span className="text-xs font-mono text-blue-600 bg-blue-50 px-2 py-1 rounded">
                  {uploads.length}/2 Images
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                {[0, 1].map((idx) => (
                  <div 
                    key={idx}
                    className={cn(
                      "aspect-square rounded-2xl border-2 border-dashed transition-all relative overflow-hidden group",
                      uploads[idx] 
                        ? "border-blue-200 bg-blue-50/30" 
                        : "border-slate-200 hover:border-blue-400 hover:bg-slate-50 cursor-pointer"
                    )}
                    onClick={() => !uploads[idx] && fileInputRef.current?.click()}
                  >
                    {uploads[idx] ? (
                      <>
                        <img 
                          src={uploads[idx].preview} 
                          alt={`Upload ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button 
                          onClick={(e) => { e.stopPropagation(); removeUpload(idx); }}
                          className="absolute top-2 right-2 p-1.5 bg-white/90 backdrop-blur rounded-lg shadow-sm opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400">
                        <Upload className="w-6 h-6" />
                        <span className="text-[10px] font-medium uppercase tracking-tighter">Angle {idx + 1}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
                accept="image/*"
                multiple
              />
            </section>

            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">2. Select Model</h2>
                <span className="text-[10px] font-mono text-slate-400">Optional</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'none', label: 'None', icon: UserPlus },
                  { id: 'male', label: 'Male', icon: User },
                  { id: 'female', label: 'Female', icon: UserCheck },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setModelType(m.id as any)}
                    className={cn(
                      "flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all",
                      modelType === m.id 
                        ? "border-blue-600 bg-blue-50 text-blue-600" 
                        : "border-slate-100 hover:border-slate-200 text-slate-500"
                    )}
                  >
                    <m.icon className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase">{m.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">3. Generate</h2>
              <button 
                onClick={generateImages}
                disabled={uploads.length < 2 || isGenerating}
                className={cn(
                  "w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-all shadow-xl",
                  uploads.length < 2 || isGenerating
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed shadow-none"
                    : "bg-blue-600 text-white hover:bg-blue-700 hover:-translate-y-1 active:translate-y-0 shadow-blue-200"
                )}
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Create 6 Marketing Shots
                  </>
                )}
              </button>
              
              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-600 text-sm"
                >
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <p>{error}</p>
                </motion.div>
              )}
            </section>

            <section className="p-6 bg-slate-900 rounded-3xl text-white relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="font-bold text-lg mb-2">Pro Tip</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  For best results, use high-resolution images with clean backgrounds. Our AI works best when it can clearly see the product's texture and shape.
                </p>
              </div>
              <Sparkles className="absolute -bottom-4 -right-4 w-24 h-24 text-white/5 rotate-12" />
            </section>
          </div>

          {/* Main Content: Gallery */}
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Generated Results</h2>
              {isGenerating && (
                <div className="flex items-center gap-3">
                  <div className="w-32 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-blue-600"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono text-slate-500">{Math.round(progress)}%</span>
                </div>
              )}
            </div>

            {generatedImages.length === 0 && !isGenerating ? (
              <div className="aspect-[16/9] rounded-[40px] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-4 bg-slate-50/50">
                <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center">
                  <ImageIcon className="w-8 h-8 opacity-20" />
                </div>
                <div className="text-center">
                  <p className="font-medium">Your marketing shots will appear here</p>
                  <p className="text-xs">Upload 2 product angles to get started</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                <AnimatePresence mode="popLayout">
                  {generatedImages.map((url, idx) => (
                    <motion.div
                      key={idx}
                      layout
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: idx * 0.1 }}
                      className="group relative aspect-square rounded-3xl overflow-hidden bg-slate-100 shadow-sm hover:shadow-xl transition-all"
                    >
                      <img 
                        src={url} 
                        alt={`Generated shot ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-6">
                        <div className="w-full flex items-center justify-between">
                          <span className="text-white text-xs font-medium px-2 py-1 bg-white/20 backdrop-blur rounded-lg">
                            Shot {idx + 1}
                          </span>
                          <button 
                            onClick={() => downloadImage(url, idx)}
                            className="p-2 bg-white rounded-xl text-slate-900 hover:bg-blue-600 hover:text-white transition-colors shadow-lg"
                          >
                            <Download className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  
                  {isGenerating && generatedImages.length < 6 && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="aspect-square rounded-3xl border-2 border-dashed border-blue-200 bg-blue-50/20 flex flex-col items-center justify-center gap-4"
                    >
                      <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
                      <p className="text-xs font-medium text-blue-600 uppercase tracking-widest animate-pulse">
                        Crafting Shot {generatedImages.length + 1}...
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {generatedImages.length > 0 && !isGenerating && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center justify-center gap-2 text-slate-400 text-sm"
              >
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <span>All 6 marketing shots generated successfully</span>
              </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
