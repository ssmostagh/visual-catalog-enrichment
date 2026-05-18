"use client";

import { useState, useCallback } from 'react';
import { Sparkles, Trash2, User, Shirt, RefreshCw, Download, Ruler } from 'lucide-react';
import FileDropzone from '@/components/FileDropzone';
import { UploadedImage, Garment, BodyAnalysis, SizeRecommendation } from './types';

export default function VtoPage() {
  const [modelImage, setModelImage] = useState<UploadedImage | null>(null);
  const [garments, setGarments] = useState<Garment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [finalImage, setFinalImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Size & Fit State
  const [isSizeFitMode, setIsSizeFitMode] = useState(false);
  const [sizeGuide, setSizeGuide] = useState<UploadedImage | null>(null);
  const [productInfo, setProductInfo] = useState('');
  const availableSizesString = 'XS, S, M, L, XL';
  const [bodyAnalysis, setBodyAnalysis] = useState<BodyAnalysis | null>(null);
  const [sizeRecommendation, setSizeRecommendation] = useState<SizeRecommendation | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [itemMeasurements, setItemMeasurements] = useState<string>('');
  const outfitType = 'Dress'; 

  const handleModelUpload = (images: UploadedImage[]) => {
    if (images.length > 0) {
      setModelImage(images[0]);
      setFinalImage(null);
      setError(null);
    }
  };

  const handleGarmentUpload = (images: UploadedImage[]) => {
    setGarments((prev) => [...prev, ...images]);
    setFinalImage(null);
    setError(null);
  };

  const handleSizeGuideUpload = (images: UploadedImage[]) => {
    if (images.length > 0) {
      setSizeGuide(images[0]);
    }
  };

  const handleRemoveGarment = (id: string) => {
    setGarments((prev) => prev.filter((g) => g.id !== id));
  };

  const handleAnalyzeBody = async () => {
    if (!modelImage) return;
    setIsLoading(true);
    setLoadingMessage("Analyzing body measurements...");
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('person_image', modelImage.file);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/vto/analyze-body`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }

      const result = await response.json();
      setBodyAnalysis(result);
    } catch (e) {
      console.error(e);
      setError("Body analysis failed. Ensure backend is running.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalysisChange = (field: keyof BodyAnalysis, value: string | number) => {
    if (!bodyAnalysis) return;
    setBodyAnalysis({
      ...bodyAnalysis,
      [field]: value
    });
  };

  const handleRecommendSize = async () => {
    if (!bodyAnalysis || !productInfo) return;
    setIsLoading(true);
    setLoadingMessage("Recommending size...");
    setError(null);
    
    try {
      const sizes = availableSizesString.split(',').map(s => s.trim());
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/vto/recommend-size`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            body_measurements: bodyAnalysis,
            product_info: productInfo,
            available_sizes: sizes
        }),
      });

      if (!response.ok) {
        throw new Error(`Recommendation failed: ${response.statusText}`);
      }

      const result = await response.json();
      setSizeRecommendation(result);
      if (result.base_size) setSelectedSize(result.base_size);
    } catch (e) {
      console.error(e);
      setError("Size recommendation failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!modelImage || garments.length === 0) {
        setError("Please upload a model image and at least one garment.");
        return;
    }

    // Basic support for Size Fit Mode generation only for now as per VTO backend implementation
    if (isSizeFitMode && (!sizeGuide || !bodyAnalysis || !selectedSize)) {
        setError("Please complete the Size Check steps first.");
        return;
    }

    setIsLoading(true);
    setLoadingMessage("Generating virtual try-on...");
    setError(null);
    setFinalImage(null);

    try {
        const formData = new FormData();
        formData.append('person_image', modelImage.file);
        garments.forEach((g) => {
            formData.append('garment_images', g.file);
        });
        // The ROUTER defines: person_image, garment_image, size_guide_image etc.
        // It seems the backend logic we ported focuses on the Size Fit flow extensively.
        // Let's support the Size Fit flow primarily as it matches the backend router signature.
        
        if (isSizeFitMode) {
             if (sizeGuide) formData.append('size_guide_image', sizeGuide.file);
             formData.append('body_measurements', JSON.stringify(bodyAnalysis));
             formData.append('target_size', selectedSize);
             formData.append('outfit_type', outfitType);
             formData.append('product_info', productInfo);
        }

        if (itemMeasurements) {
             formData.append('item_measurements', itemMeasurements);
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/vto/try-on`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.detail || "Generation failed");
        }

        const data = await response.json();
        setFinalImage(data.image);

    } catch (e) {
        console.error(e);
        setError(e instanceof Error ? e.message : "An unknown error occurred.");
    } finally {
        setIsLoading(false);
    }
  }, [modelImage, garments, sizeGuide, bodyAnalysis, selectedSize, productInfo, outfitType, isSizeFitMode, itemMeasurements]);

  const handleReset = () => {
    setModelImage(null);
    setGarments([]);
    setSizeGuide(null);
    setProductInfo('');
    setBodyAnalysis(null);
    setSizeRecommendation(null);
    setItemMeasurements('');
    setFinalImage(null);
    setError(null);
    setIsLoading(false);
    setIsSizeFitMode(false);
  };

  const canGenerate = modelImage && garments.length > 0 && !isLoading;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-gray-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600 tracking-tight">
            Virtual Fitting Room
          </h1>
          <p className="mt-3 text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Upload a photo, add your garments, and let AI create your new look.
          </p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <div className="space-y-8">
            {/* Model Uploader */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-500"/> 1. Upload Your Photo
              </h2>
              <FileDropzone
                onFileUpload={handleModelUpload}
                preview={modelImage?.preview}
                title="your photo"
              />

              {/* Size & Fit Toggle */}
              {modelImage && (
                <div className="mt-6 pt-6 border-t border-gray-100 dark:border-slate-700">
                  <div className="flex items-center space-x-2 mb-4">
                    <input
                      type="checkbox"
                      id="sizeFitMode"
                      checked={isSizeFitMode}
                      onChange={(e) => {
                        const newMode = e.target.checked;
                        setIsSizeFitMode(newMode);
                        if (newMode && garments.length > 1) {
                          setGarments(garments.slice(0, 1));
                        }
                      }}
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="sizeFitMode" className="text-sm font-medium cursor-pointer select-none">
                      Enable Size & Fit Analysis
                    </label>
                  </div>

                  {isSizeFitMode && !bodyAnalysis && (
                    <button
                      onClick={handleAnalyzeBody}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-white font-medium flex items-center justify-center gap-2 transition-colors shadow-sm"
                      disabled={isLoading}
                    >
                      <Sparkles className="h-4 w-4" />
                      Analyze Body Measurements
                    </button>
                  )}
                </div>
              )}

              {/* Editable Body Analysis */}
              {isSizeFitMode && bodyAnalysis && (
                <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700 text-sm space-y-3">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold text-slate-700 dark:text-slate-200">Body Analysis (Editable)</h3>
                    <button onClick={handleAnalyzeBody} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">Re-analyze</button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-500 dark:text-slate-400 text-xs mb-1">Height (in)</label>
                      <input
                        type="number"
                        value={bodyAnalysis.estimated_height_in}
                        onChange={(e) => handleAnalysisChange('estimated_height_in', parseFloat(e.target.value))}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-slate-400 text-xs mb-1">Build</label>
                      <input
                        type="text"
                        value={bodyAnalysis.build}
                        onChange={(e) => handleAnalysisChange('build', e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-slate-400 text-xs mb-1">Bust/Chest (in)</label>
                      <input
                        type="number"
                        value={bodyAnalysis.bust_or_chest_in}
                        onChange={(e) => handleAnalysisChange('bust_or_chest_in', parseFloat(e.target.value))}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-slate-400 text-xs mb-1">Waist (in)</label>
                      <input
                        type="number"
                        value={bodyAnalysis.waist_in}
                        onChange={(e) => handleAnalysisChange('waist_in', parseFloat(e.target.value))}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-slate-400 text-xs mb-1">Hips (in)</label>
                      <input
                        type="number"
                        value={bodyAnalysis.hip_in}
                        onChange={(e) => handleAnalysisChange('hip_in', parseFloat(e.target.value))}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Garment Uploader */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Shirt className="w-5 h-5 text-purple-500"/> {isSizeFitMode ? "2. Add Garment" : "2. Add Garments"}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
                {garments.map((garment) => (
                  <div key={garment.id} className="relative group">
                    <img src={garment.preview} alt="Garment" className="w-full h-32 object-cover rounded-lg border border-slate-200 dark:border-slate-600" />
                    <button
                      onClick={() => handleRemoveGarment(garment.id)}
                      className="absolute top-1 right-1 bg-red-600/90 hover:bg-red-500 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                      aria-label="Remove garment"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                <FileDropzone
                  onFileUpload={handleGarmentUpload}
                  title={isSizeFitMode ? "garment" : "garments"}
                  isMini={true}
                  multiple={!isSizeFitMode}
                />
              </div>

              {/* Optional Measurements Input */}
              <div className="mt-4 mb-2 pt-4 border-t border-gray-100 dark:border-slate-700">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Ruler className="w-3.5 h-3.5 text-purple-500"/> Item/Accessory Measurements (Optional)
                </h3>
                <input
                  type="text"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-shadow"
                  placeholder='e.g., 12" W x 8" H x 3" D or Strap Drop 20"'
                  value={itemMeasurements}
                  onChange={(e) => setItemMeasurements(e.target.value)}
                />
              </div>

              {/* Size & Fit Inputs */}
              {isSizeFitMode && (
                <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-slate-700 animate-in fade-in slide-in-from-top-4 duration-300">
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                        <Ruler className="w-3 h-3"/> Size Guide
                    </h3>
                    <FileDropzone
                      onFileUpload={handleSizeGuideUpload}
                      preview={sizeGuide?.preview}
                      title="size chart"
                      isMini={true}
                    />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Product Info</h3>
                    <textarea
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg p-3 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-shadow"
                      rows={3}
                      placeholder="Describe fabric, fit (e.g. slim, loose), and stretch..."
                      value={productInfo}
                      onChange={(e) => setProductInfo(e.target.value)}
                    />
                  </div>
                  {sizeGuide && productInfo && bodyAnalysis && (
                    <button
                      onClick={handleRecommendSize}
                      className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors shadow-sm"
                      disabled={isLoading}
                    >
                      Step 2: Get Size Recommendation
                    </button>
                  )}
                  {sizeRecommendation && (
                    <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800 text-sm">
                      <h4 className="font-bold text-purple-700 dark:text-purple-300 mb-1">Recommendation</h4>
                      <p className="mb-2">{sizeRecommendation.base_size ? `Best Fit: ${sizeRecommendation.base_size}` : "Could not determine best fit."}</p>
                      <p className="text-slate-600 dark:text-slate-400 italic mb-2">"{sizeRecommendation.reason}"</p>
                      <label className="block text-slate-500 dark:text-slate-400 text-xs mb-1 font-bold">Try-on Size:</label>
                      <select
                        value={selectedSize}
                        onChange={(e) => setSelectedSize(e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2"
                      >
                        <option value="">Select Size</option>
                        {sizeRecommendation.try_on_sizes.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Output Section */}
          <div className="flex-grow bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 flex flex-col min-h-[500px] lg:min-h-full relative overflow-hidden">
            {/* Grid Pattern Background */}
            <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none" 
                style={{ backgroundImage: 'radial-gradient(#6366f1 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
            </div>

            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 relative z-10">
                <Sparkles className="w-5 h-5 text-yellow-500"/> 3. See The Result
            </h2>

            <div className="flex-grow flex items-center justify-center relative z-10">
              {isLoading ? (
                <div className="text-center z-10">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
                    <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-600 w-6 h-6 animate-pulse" />
                  </div>
                  <p className="mt-6 text-lg font-medium text-slate-700 dark:text-slate-200">{loadingMessage}</p>
                  <p className="text-sm text-slate-500">AI is analyzing patterns & fabric...</p>
                </div>
              ) : error ? (
                <div className="text-center text-red-500 z-10 max-w-md p-6 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-200 dark:border-red-800">
                  <h3 className="font-bold text-lg mb-2">Generation Failed</h3>
                  <p>{error}</p>
                </div>
              ) : finalImage ? (
                <div className="relative w-full h-full flex items-center justify-center z-10">
                  <img src={finalImage} alt="Generated try-on" className="max-w-full max-h-[800px] object-contain rounded-lg shadow-2xl" />
                  <a
                    href={finalImage}
                    download={`vto-look-${Date.now()}.png`}
                    className="absolute top-4 right-4 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-700 p-3 rounded-full text-slate-700 dark:text-slate-200 shadow-lg transition-all transform hover:scale-110"
                    title="Download Image"
                  >
                    <Download className="w-6 h-6" />
                  </a>
                </div>
              ) : (
                <div className="text-center text-slate-400 z-10">
                  <Shirt className="h-20 w-20 mx-auto mb-4 opacity-20" />
                  <p className="text-lg font-medium">Your generated image will appear here</p>
                  <p className="text-sm opacity-60">Complete the steps on the left to start</p>
                </div>
              )}
            </div>
          </div>
        </main>

        <footer className="mt-12 pb-20 flex flex-col sm:flex-row items-center justify-center gap-6">
          <button
            onClick={handleGenerate}
            disabled={!canGenerate}
            className="w-full sm:w-auto px-8 py-4 text-lg font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:-translate-y-1 active:translate-y-0 flex items-center gap-3"
          >
            <Sparkles className="h-6 w-6" />
            Generate Look
          </button>
          <button
            onClick={handleReset}
            className="w-full sm:w-auto px-8 py-4 text-lg font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors flex items-center gap-3 shadow-sm"
          >
            <RefreshCw className="h-5 w-5" />
            Start Over
          </button>
        </footer>
      </div>
    </div>
  );
}
