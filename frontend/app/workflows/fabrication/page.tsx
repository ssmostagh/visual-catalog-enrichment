"use client";

import { useEffect, useState, useCallback } from "react";
import { Sparkles, RefreshCw, Download, Layers, Upload, Trash2, CheckCircle, Info, ChevronRight, Palette } from "lucide-react";
import FileDropzone from "@/components/FileDropzone";

interface UploadedImage {
  id: string;
  file: File;
  preview: string;
  base64: string;
}

interface Leather {
  id: string;
  name: string;
  fiber_content: string;
  percentage: string;
  color_hex: string;
  associated_file?: string;
  desc: string;
}

export default function FabricationPage() {
  const [baseImage, setBaseImage] = useState<UploadedImage | null>(null);
  const [leathers, setLeathers] = useState<Leather[]>([]);
  const [selectedLeather, setSelectedLeather] = useState<Leather | null>(null);
  const [feedback, setFeedback] = useState("");
  
  // Status State
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [finalImage, setFinalImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [isSuccessNotificationVisible, setIsSuccessNotificationVisible] = useState(false);

  // Fetch Leathers Index on Mount
  useEffect(() => {
    const fetchLeathers = async () => {
      try {
        const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
        const res = await fetch(`${backendUrl}/api/fabrication/leathers`);
        if (!res.ok) throw new Error("Failed to load leathers catalog");
        
        const data = await res.json();
        setLeathers(data.leathers || []);
        if (data.leathers && data.leathers.length > 0) {
          setSelectedLeather(data.leathers[0]);
        }
      } catch (e) {
        console.error("Leathers fetch failed:", e);
        setError("Unable to retrieve premium leathers index.");
      }
    };
    fetchLeathers();
  }, []);

  const handleProductUpload = (images: any[]) => {
    if (images.length > 0) {
      setBaseImage(images[0]);
      setFinalImage(null);
      setError(null);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!baseImage || !selectedLeather) {
      setError("Please upload a base product image and select a leather fabrication.");
      return;
    }

    setIsLoading(true);
    setLoadingMessage(`Re-fabricating in ${selectedLeather.name}...`);
    setError(null);
    setFinalImage(null);
    setIsSuccessNotificationVisible(false);

    try {
      const formData = new FormData();
      formData.append("file", baseImage.file);
      formData.append("leather_id", selectedLeather.id);
      if (feedback.trim()) {
        formData.append("feedback", feedback.trim());
      }

      const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const response = await fetch(`${backendUrl}/api/fabrication/generate`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || "Fabric generation failed");
      }

      const data = await response.json();
      setFinalImage(data.image);
      setIsSuccessNotificationVisible(true);
      setTimeout(() => setIsSuccessNotificationVisible(false), 5000);

    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  }, [baseImage, selectedLeather, feedback]);

  const handleReset = () => {
    setBaseImage(null);
    setFinalImage(null);
    setError(null);
    setFeedback("");
    setIsSuccessNotificationVisible(false);
    if (leathers.length > 0) {
      setSelectedLeather(leathers[0]);
    }
  };

  const canGenerate = baseImage && selectedLeather && !isLoading;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-gray-100 p-4 sm:p-6 lg:p-8 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <header className="text-center mb-8 relative animate-fadeIn">
          <span className="text-xs uppercase tracking-widest text-blue-500 font-bold mb-2 block">Premium Customization</span>
          <h1 className="text-4xl sm:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 tracking-tight">
            Color & Fabrication Versioning
          </h1>
          <p className="mt-3 text-base text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Instantly visualize luxury products re-textured and re-stained into premium alternative colorways and fabrications.
          </p>
        </header>

        {/* Dynamic Success Notification */}
        {isSuccessNotificationVisible && (
          <div className="mb-6 max-w-md mx-auto bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400 rounded-xl p-4 flex items-center gap-3 shadow-lg shadow-emerald-500/5 animate-in fade-in slide-in-from-top-4 duration-300">
            <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="text-xs font-semibold">
              Re-fabrication successful! Material grain and hardware textures mapped.
            </div>
          </div>
        )}

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Controls Panel (Left Sidebar) */}
          <div className="lg:col-span-5 space-y-6 flex flex-col justify-between">
            <div className="space-y-6">
              
              {/* Product Uploader */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800">
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Upload className="w-5 h-5 text-blue-500"/> 1. Upload Product Photo
                </h2>
                <FileDropzone
                  onFileUpload={handleProductUpload}
                  preview={baseImage?.preview}
                  title="product photo"
                />
              </div>

              {/* Texture Swatches */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800">
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Palette className="w-5 h-5 text-indigo-500"/> 2. Select Alternative Leather
                </h2>
                
                {leathers.length > 0 ? (
                  <div className="space-y-6">
                    {/* Swatches Grid */}
                    <div className="flex flex-wrap gap-3.5">
                      {leathers.map((l) => (
                        <button
                          key={l.id}
                          onClick={() => {
                            setSelectedLeather(l);
                            setFinalImage(null);
                          }}
                          style={{ backgroundColor: l.color_hex }}
                          className={`w-11 h-11 rounded-full border-2 shadow-sm relative transition-all transform hover:scale-110 focus:outline-none ${
                            selectedLeather?.id === l.id 
                              ? "ring-4 ring-indigo-500/30 border-white scale-110" 
                              : "border-gray-300 dark:border-slate-600 hover:border-indigo-400"
                          }`}
                          title={l.name}
                        >
                          {selectedLeather?.id === l.id && (
                            <span className="absolute inset-0 flex items-center justify-center">
                              <span className="w-2.5 h-2.5 rounded-full bg-white shadow"></span>
                            </span>
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Selected Description Card */}
                    {selectedLeather && (
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-gray-200 dark:border-slate-800 animate-in fade-in slide-in-from-top-3 duration-300">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                            {selectedLeather.name}
                            <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/10">
                              {selectedLeather.percentage}
                            </span>
                          </h3>
                        </div>
                        <p className="text-[11px] font-mono text-gray-400 mb-3">Composition: {selectedLeather.fiber_content}</p>
                        
                        <div className="text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed max-h-[160px] overflow-y-auto pr-1">
                          {selectedLeather.desc.split("\n").map((line, i) => (
                            <p key={i} className={line.includes(":") ? "font-semibold text-gray-700 dark:text-gray-300 mt-1.5" : "mt-0.5 ml-2"}>
                              {line}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-6 text-xs text-gray-400">Loading premium leather swatches...</div>
                )}
              </div>
            </div>

            {/* Regeneration Adjustments Feedback */}
            {baseImage && selectedLeather && (
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800 mt-6 animate-in fade-in duration-300">
                <h2 className="text-sm font-bold uppercase text-gray-400 tracking-wider mb-2 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-indigo-400" /> Regenerate with Feedback (Optional)
                </h2>
                <textarea
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl p-3.5 text-xs focus:ring-2 focus:ring-blue-500 outline-none h-18 resize-none transition-shadow"
                  placeholder="e.g. 'Make the pebbled grain larger' or 'adjust deep sienna color to be a bit warmer'"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                />
              </div>
            )}

          </div>

          {/* Large Result Panel (Right Main Canvas) */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800 flex flex-col justify-between relative overflow-hidden min-h-[500px]">
            
            {/* Grid Backdrop */}
            <div className="absolute inset-0 opacity-[0.02] dark:opacity-[0.04] pointer-events-none" 
                 style={{ backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
            </div>

            <div className="flex justify-between items-center mb-4 relative z-10">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-500" /> Re-fabricated Product Showcase
              </h2>
              {finalImage && (
                <div className="flex gap-2">
                  <button 
                    onClick={() => setFinalImage(null)}
                    className="text-xs text-blue-500 hover:underline flex items-center gap-1"
                  >
                    Original View <ChevronRight className="w-3 h-3"/>
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 flex items-center justify-center relative z-10 p-4">
              {isLoading ? (
                <div className="text-center">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-500 rounded-full animate-spin mx-auto"></div>
                    <Layers className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-500 w-6 h-6 animate-pulse" />
                  </div>
                  <p className="mt-6 text-lg font-bold text-gray-800 dark:text-gray-200">{loadingMessage}</p>
                  <p className="text-xs text-gray-400 mt-1">AI is erasing seams & drawing premium leather fibers...</p>
                </div>
              ) : error ? (
                <div className="text-center text-rose-500 max-w-md p-6 bg-rose-50 dark:bg-rose-950/10 rounded-xl border border-rose-200 dark:border-rose-950/20">
                  <h3 className="font-bold text-base mb-1.5">Fabrication Incomplete</h3>
                  <p className="text-xs leading-relaxed">{error}</p>
                </div>
              ) : finalImage ? (
                <div className="relative w-full h-full flex items-center justify-center max-h-[500px]">
                  <img src={finalImage} alt="Re-fabricated Product" className="max-w-full max-h-[460px] object-contain rounded-xl shadow-2xl animate-scaleUp border border-slate-200 dark:border-slate-800" />
                  <a
                    href={finalImage}
                    download={`refabrication-${selectedLeather?.id}-${Date.now()}.png`}
                    className="absolute top-4 right-4 bg-white/95 dark:bg-slate-800/95 hover:bg-white dark:hover:bg-slate-700 p-3 rounded-full text-slate-700 dark:text-slate-200 shadow-xl transition-all transform hover:scale-110 active:scale-95 border border-slate-200 dark:border-slate-700"
                    title="Download Fabric Reshot File"
                  >
                    <Download className="w-5 h-5" />
                  </a>
                </div>
              ) : baseImage ? (
                <div className="relative w-full h-full flex items-center justify-center max-h-[500px]">
                  <img src={baseImage.preview} alt="Base Handbag Product" className="max-w-full max-h-[460px] object-contain rounded-xl shadow-md border border-slate-200 dark:border-slate-800 opacity-95" />
                  <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg text-white text-[10px] font-bold tracking-widest uppercase">
                    Base Image Reference
                  </div>
                </div>
              ) : (
                <div className="text-center text-gray-400">
                  <Palette className="h-20 w-20 mx-auto mb-4 opacity-10 animate-pulse" />
                  <p className="text-lg font-bold">Your custom leather fabrication will render here</p>
                  <p className="text-xs opacity-60 mt-1">Upload a base photo and select your swatches to begin</p>
                </div>
              )}
            </div>

            {/* Footer Buttons Grid */}
            <div className="border-t border-gray-100 dark:border-slate-800 pt-6 mt-6 flex flex-col sm:flex-row items-center justify-end gap-4 relative z-10">
              <button
                onClick={handleReset}
                className="w-full sm:w-auto px-6 py-3.5 text-sm font-bold text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-750 transition-all shadow-sm active:scale-95 flex items-center justify-center gap-2"
              >
                <RefreshCw className="h-4 w-4" /> Start Over
              </button>
              <button
                onClick={handleGenerate}
                disabled={!canGenerate}
                className="w-full sm:w-auto px-8 py-3.5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-xl shadow-lg hover:shadow-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all transform active:scale-95 flex items-center justify-center gap-2.5 shadow-blue-500/20"
              >
                <Sparkles className="h-4 w-4" />
                Reshot Alternative Fabrication
              </button>
            </div>

          </div>

        </main>
      </div>
    </div>
  );
}
