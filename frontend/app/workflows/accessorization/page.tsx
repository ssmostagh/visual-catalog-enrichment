"use client";

import { useState, useCallback } from "react";
import { Sparkles, RefreshCw, Download, Layers, Upload, CheckCircle, Info, ChevronRight, Paperclip, Ruler, Trash2 } from "lucide-react";
import FileDropzone from "@/components/FileDropzone";

interface UploadedImage {
  id: string;
  file: File;
  preview: string;
  base64: string;
}

export default function AccessorizationPage() {
  const [baseImage, setBaseImage] = useState<UploadedImage | null>(null);
  const [accessoryImages, setAccessoryImages] = useState<UploadedImage[]>([]);
  const [feedback, setFeedback] = useState("");
  const [bagMeasurements, setBagMeasurements] = useState("");
  
  // Status State
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [finalImage, setFinalImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [isSuccessNotificationVisible, setIsSuccessNotificationVisible] = useState(false);

  const handleProductUpload = (images: any[]) => {
    if (images.length > 0) {
      setBaseImage(images[0]);
      setFinalImage(null);
      setError(null);
    }
  };

  const handleAccessoryUpload = (images: any[]) => {
    setAccessoryImages((prev) => [...prev, ...images]);
    setFinalImage(null);
    setError(null);
  };

  const handleRemoveAccessory = (id: string) => {
    setAccessoryImages((prev) => prev.filter((img) => img.id !== id));
    setFinalImage(null);
  };

  const handleGenerate = useCallback(async () => {
    if (!baseImage || accessoryImages.length === 0) {
      setError("Please upload both a base product image and at least one accessory image.");
      return;
    }

    setIsLoading(true);
    setLoadingMessage("Attaching accessories to product...");
    setError(null);
    setFinalImage(null);
    setIsSuccessNotificationVisible(false);

    try {
      const formData = new FormData();
      formData.append("base_file", baseImage.file);
      
      accessoryImages.forEach((acc) => {
        formData.append("accessory_files", acc.file);
      });

      if (feedback.trim()) {
        formData.append("feedback", feedback.trim());
      }
      if (bagMeasurements.trim()) {
        formData.append("bag_measurements", bagMeasurements.trim());
      }

      const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const response = await fetch(`${backendUrl}/api/accessorization/generate`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || "Accessorization failed");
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
  }, [baseImage, accessoryImages, feedback, bagMeasurements]);

  const handleReset = () => {
    setBaseImage(null);
    setAccessoryImages([]);
    setFinalImage(null);
    setError(null);
    setFeedback("");
    setBagMeasurements("");
    setIsSuccessNotificationVisible(false);
  };

  const canGenerate = baseImage && accessoryImages.length > 0 && !isLoading;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-gray-100 p-4 sm:p-6 lg:p-8 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <header className="text-center mb-8 relative animate-fadeIn">
          <span className="text-xs uppercase tracking-widest text-blue-500 font-bold mb-2 block">Generative Styling</span>
          <h1 className="text-4xl sm:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 tracking-tight">
            Accessorization Studio
          </h1>
          <p className="mt-3 text-base text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Upload any handbag, product, or base item and attach charms, scarves, or accessories dynamically with photorealistic detail.
          </p>
        </header>

        {/* Dynamic Success Notification */}
        {isSuccessNotificationVisible && (
          <div className="mb-6 max-w-md mx-auto bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400 rounded-xl p-4 flex items-center gap-3 shadow-lg shadow-emerald-500/5 animate-in fade-in slide-in-from-top-4 duration-300">
            <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="text-xs font-semibold">
              Accessorization successful! The charm has been attached dynamically to your product.
            </div>
          </div>
        )}

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Controls Panel (Left Sidebar) */}
          <div className="lg:col-span-5 space-y-6 flex flex-col justify-between">
            <div className="space-y-6">
              
              {/* Base Product Uploader */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800">
                <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                  <Upload className="w-5 h-5 text-blue-500"/> 1. Upload Base Product Photo
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                  Upload a clean product shot of a handbag, backpack, jacket, or other item.
                </p>
                <FileDropzone
                  onFileUpload={handleProductUpload}
                  preview={baseImage?.preview}
                  title="base product image"
                />

                {/* Optional Base Measurements Input */}
                {baseImage && (
                  <div className="mt-4 animate-in fade-in slide-in-from-top-3 duration-350">
                    <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Ruler className="w-3.5 h-3.5 text-blue-500"/> Product Measurements (Optional)
                    </h3>
                    <input
                      type="text"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl p-3 text-xs focus:ring-2 focus:ring-blue-500 outline-none transition-shadow"
                      placeholder='e.g., 12" W x 8" H x 3" D'
                      value={bagMeasurements}
                      onChange={(e) => setBagMeasurements(e.target.value)}
                    />
                  </div>
                )}
              </div>

              {/* Accessory Uploader */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800">
                <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                  <Paperclip className="w-5 h-5 text-purple-500"/> 2. Upload Accessories/Charms
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                  Upload photos of silk scarves, keychain charms, pillows, throws, or details.
                </p>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
                  {accessoryImages.map((img) => (
                    <div key={img.id} className="relative group aspect-square">
                      <img src={img.preview} alt="Accessory" className="w-full h-full object-cover rounded-lg border border-slate-200 dark:border-slate-800" />
                      <button
                        onClick={() => handleRemoveAccessory(img.id)}
                        className="absolute top-1.5 right-1.5 bg-red-600/90 hover:bg-red-500 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                        title="Remove accessory"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <FileDropzone
                    onFileUpload={handleAccessoryUpload}
                    title="accessory"
                    isMini={true}
                    multiple={true}
                  />
                </div>
              </div>
            </div>

            {/* Regeneration Adjustments Feedback */}
            {baseImage && accessoryImages.length > 0 && (
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800 mt-6 animate-in fade-in duration-300">
                <h2 className="text-sm font-bold uppercase text-gray-400 tracking-wider mb-2 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-purple-400" /> Custom Placement & Styling (Optional)
                </h2>
                <textarea
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl p-3.5 text-xs focus:ring-2 focus:ring-purple-500 outline-none h-18 resize-none transition-shadow"
                  placeholder="e.g. 'Tie the silk scarf elegantly in a bow around the left handle strap' or 'Attach the charm clip to the gold zipper pull'"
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
                 style={{ backgroundImage: 'radial-gradient(#8b5cf6 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
            </div>

            <div className="flex justify-between items-center mb-4 relative z-10">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-500" /> Accessorized Product Showcase
              </h2>
              {finalImage && (
                <div className="flex gap-2">
                  <button 
                    onClick={() => setFinalImage(null)}
                    className="text-xs text-purple-500 hover:underline flex items-center gap-1"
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
                    <div className="w-16 h-16 border-4 border-purple-100 border-t-purple-500 rounded-full animate-spin mx-auto"></div>
                    <Layers className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-purple-500 w-6 h-6 animate-pulse" />
                  </div>
                  <p className="mt-6 text-lg font-bold text-gray-800 dark:text-gray-200">{loadingMessage}</p>
                  <p className="text-xs text-gray-400 mt-1">AI is analyzing structural handles & draping your accessory...</p>
                </div>
              ) : error ? (
                <div className="text-center text-rose-500 max-w-md p-6 bg-rose-50 dark:bg-rose-950/10 rounded-xl border border-rose-200 dark:border-rose-950/20">
                  <h3 className="font-bold text-base mb-1.5">Styling Incomplete</h3>
                  <p className="text-xs leading-relaxed">{error}</p>
                </div>
              ) : finalImage ? (
                <div className="relative w-full h-full flex items-center justify-center max-h-[500px]">
                  <img src={finalImage} alt="Accessorized Product" className="max-w-full max-h-[460px] object-contain rounded-xl shadow-2xl animate-scaleUp border border-slate-200 dark:border-slate-800" />
                  <a
                    href={finalImage}
                    download={`accessorized-product-${Date.now()}.png`}
                    className="absolute top-4 right-4 bg-white/95 dark:bg-slate-800/95 hover:bg-white dark:hover:bg-slate-700 p-3 rounded-full text-slate-700 dark:text-slate-200 shadow-xl transition-all transform hover:scale-110 active:scale-95 border border-slate-200 dark:border-slate-700"
                    title="Download High-Res Image"
                  >
                    <Download className="w-5 h-5" />
                  </a>
                </div>
              ) : baseImage ? (
                <div className="relative w-full h-full flex items-center justify-center max-h-[500px]">
                  <img src={baseImage.preview} alt="Base Product Image" className="max-w-full max-h-[460px] object-contain rounded-xl shadow-md border border-slate-200 dark:border-slate-800 opacity-95" />
                  <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg text-white text-[10px] font-bold tracking-widest uppercase">
                    Base Product Reference
                  </div>
                </div>
              ) : (
                <div className="text-center text-gray-400">
                  <Paperclip className="h-20 w-20 mx-auto mb-4 opacity-10 animate-pulse text-purple-500" />
                  <p className="text-lg font-bold">Your accessorized visual will render here</p>
                  <p className="text-xs opacity-60 mt-1">Upload a base product photo and at least one accessory to begin</p>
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
                className="w-full sm:w-auto px-8 py-3.5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 rounded-xl shadow-lg hover:shadow-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all transform active:scale-95 flex items-center justify-center gap-2.5 shadow-purple-500/20"
              >
                <Sparkles className="h-4 w-4" />
                Attach Accessory with GenAI
              </button>
            </div>

          </div>

        </main>
      </div>
    </div>
  );
}
