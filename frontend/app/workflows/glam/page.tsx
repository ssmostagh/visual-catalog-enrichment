"use client";

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ImageUploader } from '../../../components/glam/ImageUploader';
import { MakeupPalette } from '../../../components/glam/MakeupPalette';
import { LoadingIcon, SparklesIcon, ArrowUturnLeftIcon } from '../../../components/glam/icons';
import type { MakeupOptions, MakeupSelection } from './types';

export default function GlamPage() {
  const [makeupOptions, setMakeupOptions] = useState<MakeupOptions>({
    lipstick: null,
    eyeshadow: null,
    blush: null,
  });
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isInitialMount = useRef(true);

  const getLuminance = (hex: string) => {
    const r = parseInt(hex.substring(1, 3), 16) / 255;
    const g = parseInt(hex.substring(3, 5), 16) / 255;
    const b = parseInt(hex.substring(5, 7), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  const getFinishDescription = (finish?: string, category?: string) => {
    if (!finish) return '';

    switch (finish) {
      case 'matte':
        return 'with a completely flat, velvet matte finish. No shine/gloss.';
      case 'gloss':
        return 'with a high-shine, ultra-glossy finish. Wet, glassy.';
      case 'satin':
        return 'with a rich satin finish. Soft creamy sheen.';
      case 'shimmer':
        return 'with a soft shimmer finish. Fine, light-reflecting particles.';
      case 'metallic':
        if (category === 'eyeshadow') return 'a subtle metallic sparkle wash.';
        return 'bold metallic finish, molten metal.';
      case 'sheer':
        if (category === 'blush') return 'watercolor glaze finish. Barely-there translucent stain.';
        return 'sheer, translucent finish.';
      case 'holographic':
        return 'faint, scattered holographic sparkle topper.';
      default:
        return '';
    }
  };

  const generatePrompt = useCallback((): string => {
    const parts: string[] = [];

    if (makeupOptions.lipstick) {
      const finishDesc = getFinishDescription(makeupOptions.lipstick.finish, 'lipstick');
      parts.push(`apply ${makeupOptions.lipstick.name} lipstick (hex: ${makeupOptions.lipstick.hex}) ${finishDesc}. Blend naturally.`);
    }

    if (makeupOptions.eyeshadow) {
      const luminance = getLuminance(makeupOptions.eyeshadow.hex);
      const isDarkOrBold = luminance < 0.6;
      const finishDesc = getFinishDescription(makeupOptions.eyeshadow.finish, 'eyeshadow');

      if (makeupOptions.eyeshadow.finish === 'holographic') {
        parts.push(`apply delicate ${makeupOptions.eyeshadow.name} holographic sparkle (hex: ${makeupOptions.eyeshadow.hex}) ${finishDesc}. Transparent and subtle.`);
      } else if (isDarkOrBold) {
        parts.push(`apply VERY sheer, transparent wash of ${makeupOptions.eyeshadow.name} eyeshadow (hex: ${makeupOptions.eyeshadow.hex}) on mobile eyelid. ${finishDesc}. Soft diffuse haze.`);
      } else {
        parts.push(`apply soft, blended ${makeupOptions.eyeshadow.name} eyeshadow (hex: ${makeupOptions.eyeshadow.hex}) on mobile eyelid. ${finishDesc}. Visible but natural.`);
      }
    }

    if (makeupOptions.blush) {
      const finishDesc = getFinishDescription(makeupOptions.blush.finish, 'blush');
      parts.push(`apply an EXTREMELY sheer, subtle, whisper-light wash of ${makeupOptions.blush.name} blush (hex: ${makeupOptions.blush.hex}) ${finishDesc} expertly swept and blended upwards along the cheekbones toward the temples. It must be a highly translucent, barely-there soft cheek stain that seamlessly gradients and feathers out to zero at the edges, showing natural skin texture underneath. Symmetrical, soft diffuse edge, absolutely NO round circular patches, NO high-opacity color blocks, and NO clown-like spot applications`);
    }

    if (parts.length === 0) {
      // Just enhancement prompt if nothing selected? or just return empty to skip
      return "Subtly enhance facial features, smooth skin, maintain exact skin tone.";
    }

    return `Photorealistic portrait. ${parts.join(' and ')}. The makeup must look like a translucent glaze that blends harmoniously with the subject's natural skin tone. CRITICAL: Maintain the exact skin tone and complexion. The makeup must NEVER look chalky, ashy, pasty, or like a flat opaque paint layer. On darker skin tones, ensure pastel or light shades blend seamlessly and warm up naturally to match the skin's undertones. Do NOT alter facial features or geometry.`;
  }, [makeupOptions]);

  const handleImageUpload = (base64Image: string) => {
    setOriginalImage(base64Image);
    setProcessedImage(null);
    setError(null);
    setMakeupOptions({ lipstick: null, eyeshadow: null, blush: null });
  };

  const handleApplyMakeup = useCallback(async () => {
    if (!originalImage) return;

    const isAnyMakeupSelected = Object.values(makeupOptions).some(o => o !== null);
    if (!isAnyMakeupSelected) {
      setProcessedImage(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const prompt = generatePrompt();
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/glam/apply`, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ image: originalImage, prompt })
      });

      if (!res.ok) throw new Error("Backend API failed");
      const data = await res.json();
      setProcessedImage(data.result);

    } catch (e) {
      console.error(e);
      setError('AI Processing failed. Please try again.');
      setProcessedImage(null);
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, makeupOptions, generatePrompt]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const handler = setTimeout(() => {
      if (originalImage) {
        handleApplyMakeup();
      }
    }, 500);
    return () => clearTimeout(handler);
  }, [makeupOptions, originalImage, handleApplyMakeup]);

  const handleMakeupChange = (selection: MakeupSelection) => {
    setMakeupOptions(prev => ({ ...prev, [selection.category]: selection.shade }));
  };

  const handleClearCategory = (category: keyof MakeupOptions) => {
    setMakeupOptions(prev => ({ ...prev, [category]: null }));
  };

  const handleReset = () => {
    setOriginalImage(null);
    setProcessedImage(null);
    setError(null);
    setMakeupOptions({ lipstick: null, eyeshadow: null, blush: null });
    isInitialMount.current = true;
  };

  const displayImage = processedImage || originalImage;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 flex flex-col lg:flex-row transition-colors duration-300">
      <main className="flex-1 flex flex-col items-center justify-center p-4 lg:p-8 relative">

        <div className="w-full max-w-3xl mx-auto aspect-[3/4] relative rounded-2xl shadow-2xl bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center border border-slate-200 dark:border-slate-800">
          {!originalImage ? (
            <ImageUploader onImageUpload={handleImageUpload} />
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayImage!}
                alt="Virtual Makeup"
                className="absolute inset-0 w-full h-full object-cover animate-fadeIn"
              />
              {isLoading && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20 animate-shimmer">
                  <div className="text-center text-white">
                    <LoadingIcon className="w-12 h-12 mx-auto" />
                    <p className="mt-2 font-semibold">Applying makeup...</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        {error && <div className="absolute bottom-4 bg-red-500 text-white py-2 px-4 rounded-lg shadow-lg animate-fadeIn">{error}</div>}
        {originalImage && (
          <button
            onClick={handleReset}
            className="absolute top-6 left-6 bg-white/80 dark:bg-black/60 backdrop-blur-sm text-slate-900 dark:text-white px-4 py-2 rounded-full shadow-lg hover:bg-white dark:hover:bg-black transition-all text-sm font-medium z-10 flex items-center gap-2"
          >
            <ArrowUturnLeftIcon className="w-4 h-4" />
            Try Another Image
          </button>
        )}
      </main>

      <aside className="w-full lg:w-96 bg-white dark:bg-slate-900 p-6 lg:p-8 shadow-lg lg:shadow-none lg:min-h-screen overflow-y-auto flex flex-col border-l border-slate-200 dark:border-slate-800 z-20">
        <header className="text-center mb-8">
          <h1 className="font-serif text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-purple-600">Gemini Glam</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 flex items-center justify-center gap-2">
            <SparklesIcon className="w-4 h-4 text-pink-500" />
            AI-Powered Virtual Try-On
          </p>
        </header>

        <div className="flex-grow">
          <MakeupPalette
            onMakeupChange={handleMakeupChange}
            onClearCategory={handleClearCategory}
            selectedOptions={makeupOptions}
          />
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
          <p className="text-center text-sm text-slate-500 px-4">
            {originalImage ? 'Select a shade to see the magic happen!' : 'Upload an image to get started.'}
          </p>
        </div>
      </aside>
    </div>
  );
}
