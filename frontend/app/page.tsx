"use client";

import Link from "next/link";
import { ArrowRight, Layers, Shirt, Sparkles, Palette, Paperclip } from "lucide-react";

export default function Home() {
  return (
    <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-slate-950 transition-colors duration-200">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 h-full flex flex-col justify-between">
        {/* Hero Section */}
        <div className="text-center mt-4 mb-8">
          <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-500 mb-2 animate-fadeIn pb-1">
            Visual Catalog Enrichment Accelerator
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Transform your product catalog with AI-powered enrichment, virtual try-on, and creative asset generation.
          </p>
        </div>

        {/* Tools Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-8 flex-1 items-stretch">

          {/* Batch Enrichment */}
          <Link
            href="/workflows/batch"
            className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-gray-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10 group flex flex-col h-full"
          >
            <div className="mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-blue-500/20">
                <Layers className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                Batch Enrichment
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-4 text-xs leading-relaxed">
                Automatically tag and generate lifestyle assets for thousands of SKUs using multi-modal AI analysis.
              </p>
              <ul className="text-[11px] text-gray-500 dark:text-gray-500 space-y-2">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  Upload Product Images
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  Auto-Detect Category (Fashion/Beauty/Furniture)
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  Extract Metadata (Materials, Styles, Dimensions)
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  Generate Lifestyle Background Scenes
                </li>
              </ul>
            </div>
            <div className="mt-auto text-blue-500 font-bold group-hover:translate-x-2 transition-transform inline-flex items-center text-xs uppercase tracking-wide">
              Start Batch Job
              <ArrowRight className="w-3 h-3 ml-2" />
            </div>
          </Link>

          {/* Virtual Try-On */}
          <Link
            href="/workflows/vto"
            className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-gray-200 dark:border-slate-800 hover:border-purple-500 dark:hover:border-purple-500 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10 group flex flex-col h-full"
          >
            <div className="mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-purple-500/20">
                <Shirt className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                Virtual Try-On
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-4 text-xs leading-relaxed">
                Deploy high-fidelity Virtual Try-On experiences for PDPs and Seller listings with photorealistic results.
              </p>
              <ul className="text-[11px] text-gray-500 dark:text-gray-500 space-y-2">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                  Upload Garment & Model Images
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                  AI Body Analysis & Size Matching
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                  Photorealistic Garment Draping
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                  Generate Try-On Videos
                </li>
              </ul>
            </div>
            <div className="mt-auto text-purple-500 font-bold group-hover:translate-x-2 transition-transform inline-flex items-center text-xs uppercase tracking-wide">
              Open Fitting Room
              <ArrowRight className="w-3 h-3 ml-2" />
            </div>
          </Link>

          {/* Virtual Makeup */}
          <Link
            href="/workflows/glam"
            className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-gray-200 dark:border-slate-800 hover:border-pink-500 dark:hover:border-pink-500 transition-all duration-300 hover:shadow-xl hover:shadow-pink-500/10 group flex flex-col h-full"
          >
            <div className="mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-rose-500 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-pink-500/20">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors">
                Virtual Makeup
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-4 text-xs leading-relaxed">
                Interactive beauty try-on experience using Gemini 3.0 to simulate cosmetics on any face.
              </p>
              <ul className="text-[11px] text-gray-500 dark:text-gray-500 space-y-2">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span>
                  Precision Face & Feature Detection
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span>
                  Lipstick, Blush & Eyeshadow Application
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span>
                  Realistic Texture & Skin Blending
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span>
                  Multi-Shade & Finish Palettes
                </li>
              </ul>
            </div>
            <div className="mt-auto text-pink-500 font-bold group-hover:translate-x-2 transition-transform inline-flex items-center text-xs uppercase tracking-wide">
              Open Makeup Studio
              <ArrowRight className="w-3 h-3 ml-2" />
            </div>
          </Link>

          {/* Refabrication */}
          <Link
            href="/workflows/fabrication"
            className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-gray-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/10 group flex flex-col h-full animate-fadeIn"
          >
            <div className="mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-indigo-500/20">
                <Palette className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                Refabrication
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-4 text-xs leading-relaxed">
                Reshot alternative visual fabrications of catalog products dynamically with zero-bleed background integrity.
              </p>
              <ul className="text-[11px] text-gray-500 dark:text-gray-500 space-y-2">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                  Dynamic Brand & Category Detection
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                  Real-time Material Grain Resurfacing
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                  Structural Detail & Logo Protection
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                  Premium Leather & Material Indexes
                </li>
              </ul>
            </div>
            <div className="mt-auto text-indigo-500 font-bold group-hover:translate-x-2 transition-transform inline-flex items-center text-xs uppercase tracking-wide">
              Open Refabrication Studio
              <ArrowRight className="w-3 h-3 ml-2" />
            </div>
          </Link>

          {/* Accessorization */}
          <Link
            href="/workflows/accessorization"
            className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-gray-200 dark:border-slate-800 hover:border-purple-500 dark:hover:border-purple-500 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10 group flex flex-col h-full animate-fadeIn"
          >
            <div className="mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-purple-500/20">
                <Paperclip className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                Accessorization
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-4 text-xs leading-relaxed">
                Attach charms, straps, silk scarves, or brand tags to your products dynamically with custom feedback guidelines.
              </p>
              <ul className="text-[11px] text-gray-500 dark:text-gray-500 space-y-2">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                  Upload Base Product Shot
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                  Upload Custom Accessory/Charm
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                  Auto-Scaling & Clasp Attachment Physics
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                  Adjust with Custom Text Instructions
                </li>
              </ul>
            </div>
            <div className="mt-auto text-purple-500 font-bold group-hover:translate-x-2 transition-transform inline-flex items-center text-xs uppercase tracking-wide">
              Open Accessorization Studio
              <ArrowRight className="w-3 h-3 ml-2" />
            </div>
          </Link>

        </div>

        {/* Feature Highlights - Compact Version */}
        <div className="border-t border-gray-200 dark:border-gray-800 pt-6 mt-2 mb-4">
          <h3 className="text-xs font-semibold text-gray-900 dark:text-white mb-4 text-center uppercase tracking-wide opacity-50">Why visual catalog enrichment?</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
            <div className="text-center flex flex-row md:flex-col items-center justify-center gap-3 md:gap-0">
              <div className="inline-flex items-center justify-center p-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg md:mb-2">
                <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="text-left md:text-center">
                <h4 className="font-medium text-gray-900 dark:text-white text-xs">Automated Metadata</h4>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-relaxed hidden md:block">Extract detailed attributes instantly.</p>
              </div>
            </div>
            <div className="text-center flex flex-row md:flex-col items-center justify-center gap-3 md:gap-0">
              <div className="inline-flex items-center justify-center p-1.5 bg-purple-50 dark:bg-purple-900/20 rounded-lg md:mb-2">
                <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="text-left md:text-center">
                <h4 className="font-medium text-gray-900 dark:text-white text-xs">Creative Generation</h4>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-relaxed hidden md:block">Create lifestyle assets at scale.</p>
              </div>
            </div>
            <div className="text-center flex flex-row md:flex-col items-center justify-center gap-3 md:gap-0">
              <div className="inline-flex items-center justify-center p-1.5 bg-green-50 dark:bg-green-900/20 rounded-lg md:mb-2">
                <Shirt className="w-4 h-4 text-green-600 dark:text-green-400" />
              </div>
              <div className="text-left md:text-center">
                <h4 className="font-medium text-gray-900 dark:text-white text-xs">Interactive Experiences</h4>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-relaxed hidden md:block">Enable VTO and Makeup simulation.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
