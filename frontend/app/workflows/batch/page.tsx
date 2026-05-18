"use client";

import { useEffect, useState, useRef } from "react";
import { Layers, RefreshCw, CheckCircle, Clock, Upload, X, Loader2, Sparkles, Image as ImageIcon, User as UserIcon, Bug, PlayCircle } from "lucide-react";

type Product = {
  id: string;
  sku: string;
  name: string;
  description: string;
  image_url?: string;
  image_urls: string[];
  generated_image_url?: string;
  vto_results?: { model_id: string; model_url: string; vto_url: string }[];
  video_url?: string;
  fidelity_score?: number;
  fidelity_report?: Record<string, any>;
  tags: string[];
  debug_info?: string[];
  metadata?: Record<string, any>;
  status: "pending" | "processing" | "completed" | "failed";
};

export default function PipelinePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  // Upload Form State
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadName, setUploadName] = useState("");
  const [uploadDesc, setUploadDesc] = useState("");
  const [uploadSku, setUploadSku] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Model State
  const [models, setModels] = useState<{ id: string; url: string; has_analysis: boolean }[]>([]);
  const [isModelModalOpen, setIsModelModalOpen] = useState(false);
  const [isModelUploading, setIsModelUploading] = useState(false);
  const modelInputRef = useRef<HTMLInputElement>(null);

  // Debug & Detail State
  const [debugProductId, setDebugProductId] = useState<string | null>(null);
  const [viewLogProductId, setViewLogProductId] = useState<string | null>(null);
  const [confirmRerunProductId, setConfirmRerunProductId] = useState<string | null>(null);

  const checkModelStatus = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/batch/models`);
      const data = await res.json();
      setModels(data);
    } catch (e) {
      // ignore
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/batch/products`);
      const data = await res.json();
      setProducts(data);
    } catch (e) {
      console.error("Failed to fetch products", e);
    }
  };

  useEffect(() => {
    fetchProducts();
    checkModelStatus();

    // Only poll if NO modals are open (but allow polling for Debug Log view)
    const shouldPoll = !isUploadModalOpen && !isModelModalOpen && !debugProductId && !confirmRerunProductId;

    let interval: NodeJS.Timeout | null = null;

    if (shouldPoll) {
      interval = setInterval(() => {
        fetchProducts();
        checkModelStatus();
      }, 2000);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsUploadModalOpen(false);
        setIsModelModalOpen(false);
        setDebugProductId(null);
        setViewLogProductId(null);
        setConfirmRerunProductId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      if (interval) clearInterval(interval);
      window.removeEventListener("keydown", handleKeyDown);
    }
  }, [isUploadModalOpen, isModelModalOpen, debugProductId, viewLogProductId, confirmRerunProductId]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setUploadFiles(Array.from(e.target.files));
    }
  };

  const handleModelSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);

      setIsModelUploading(true);
      try {
        await Promise.all(files.map(async (file) => {
          const fd = new FormData();
          fd.append("file", file);
          await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/batch/models`, { method: "POST", body: fd });
        }));

        checkModelStatus(); // Refresh list
        setIsModelModalOpen(false);
      } catch (e) {
        alert("Failed to upload models");
      } finally {
        setIsModelUploading(false);
      }
    }
  };

  const handleDeleteModel = async (id: string) => {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/batch/models/${id}`, { method: "DELETE" });
      checkModelStatus();
    } catch (e) {
      alert("Failed to delete model");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadFiles.length === 0) return;

    setIsSubmitting(true);
    const formData = new FormData();
    uploadFiles.forEach((file) => {
      formData.append("files", file);
    });
    formData.append("name", uploadName);
    formData.append("description", uploadDesc);
    formData.append("sku", uploadSku || `SKU-${Math.floor(Math.random() * 1000)}`);

    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/batch/products`, {
        method: "POST",
        body: formData,
      });
      setIsUploadModalOpen(false);
      // Reset form
      setUploadFiles([]);
      setUploadName("");
      setUploadDesc("");
      setUploadSku("");
      fetchProducts(); // Immediate refresh
    } catch (e) {
      console.error("Upload failed", e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const enrichItem = async (id: string) => {
    try {
      // Optimistic update
      setProducts(products.map(p => p.id === id ? { ...p, status: "processing" } : p));
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/batch/enrich/${id}`, { method: "POST" });
    } catch (e) {
      console.error("Enrichment trigger failed", e);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 p-8 font-sans">
      {/* Header with Export */}
      <header className="flex justify-between items-center mb-12 max-w-6xl mx-auto">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400">
            Visual Enrichment
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-lg">
            Generative Pipeline Demo
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/batch/export/csv`, "_blank")}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 px-6 py-3 rounded-full font-semibold flex items-center gap-2 transition-all"
          >
            <Layers className="w-5 h-5" /> Export CSV
          </button>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full font-semibold flex items-center gap-2 transition-all shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50"
          >
            <Upload className="w-5 h-5" /> Add Product
          </button>
        </div>
      </header>

      {/* Model Gallery */}
      <div className="max-w-6xl mx-auto mb-8 bg-slate-50 dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="font-bold text-lg">Model Gallery</h3>
            <p className="text-sm text-slate-500">Active models for batch VTO. <span className="font-mono bg-slate-200 dark:bg-slate-700 px-1 rounded">{models.length}</span> active.</p>
          </div>
          <button
            onClick={() => setIsModelModalOpen(true)}
            className="text-sm bg-blue-100 text-blue-600 px-3 py-1.5 rounded-lg font-semibold hover:bg-blue-200 transition-colors"
          >
            + Add Model
          </button>
        </div>

        {models.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto pb-2">
            {models.map(m => (
              <div key={m.id} className="relative w-20 h-20 shrink-0 rounded-lg overflow-hidden border border-slate-200 shadow-sm group">
                <img src={m.url} className="w-full h-full object-cover" />
                <button
                  onClick={() => handleDeleteModel(m.id)}
                  className="absolute top-0 right-0 p-1 bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-slate-400 border-2 border-dashed border-slate-200 rounded-lg">
            No models set. VTO will be skipped.
          </div>
        )}
      </div>

      {isModelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200 dark:border-slate-800 relative text-center">
            <button
              onClick={() => setIsModelModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-6 h-6" />
            </button>
            <h3 className="text-xl font-bold mb-4">Set Reference Model</h3>
            <p className="text-sm text-slate-500 mb-6">Upload a photo of a person to use for Virtual Try-On across this batch.</p>

            <div
              onClick={() => !isModelUploading && modelInputRef.current?.click()}
              className={`border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl h-40 flex flex-col items-center justify-center cursor-pointer mb-4 transition-colors ${isModelUploading ? 'opacity-50 cursor-not-allowed' : 'hover:border-blue-500'}`}
            >
              {isModelUploading ? (
                <>
                  <Loader2 className="w-10 h-10 text-blue-500 mb-2 animate-spin" />
                  <p className="text-sm font-semibold">Uploading...</p>
                </>
              ) : (
                <>
                  <UserIcon className="w-10 h-10 text-slate-400 mb-2" />
                  <p className="text-sm font-semibold">Click to Upload</p>
                </>
              )}
            </div>
            <input ref={modelInputRef} type="file" hidden accept="image/*" multiple onChange={handleModelSelect} disabled={isModelUploading} />
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 relative">
            <button
              onClick={() => setIsUploadModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-6 h-6" />
            </button>

            <h3 className="text-2xl font-bold mb-6">Add New Product</h3>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Image Drop Area */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl h-48 flex flex-col items-center justify-center cursor-pointer transition-colors ${uploadFiles.length > 0 ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
              >
                {uploadFiles.length > 0 ? (
                  <div className="text-center">
                    <ImageIcon className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-blue-600">{uploadFiles.length} files selected</p>
                    <div className="text-xs text-slate-500 max-h-12 overflow-y-auto px-2">
                      {uploadFiles.map(f => f.name).join(", ")}
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-slate-400">
                    <Upload className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-sm">Click to upload product images (multiple allowed)</p>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  className="hidden"
                  accept="image/*"
                  multiple
                />
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Product Name (e.g. Summer Dress)"
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />

                <div className="relative">
                  <div className="flex justify-between items-center mb-1">
                    <button
                      type="button"
                      onClick={async () => {
                        if (uploadFiles.length === 0) return alert("Please upload an image first.");
                        const btn = document.getElementById('gen-desc-btn');
                        if (btn) btn.innerText = "Generating...";

                        const fd = new FormData();
                        fd.append("file", uploadFiles[0]); // Use first file for description
                        try {
                          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/batch/generate-description`, { method: "POST", body: fd });
                          if (!res.ok) throw new Error("Failed");
                          const json = await res.json();
                          setUploadDesc(json.description);
                        } catch (e) {
                          alert("Failed to generate. Check backend console.");
                        } finally {
                          if (btn) btn.innerText = "✨ Auto-Describe";
                        }
                      }}
                      id="gen-desc-btn"
                      className="absolute right-2 top-2 text-xs bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-2 py-1 rounded-md flex items-center gap-1 hover:bg-indigo-200"
                    >
                      <Sparkles className="w-3 h-3" /> Auto-Describe
                    </button>
                  </div>
                  <textarea
                    placeholder="Description (e.g. Red flowery dress ...)"
                    value={uploadDesc}
                    onChange={(e) => setUploadDesc(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none h-24 resize-none pt-8"
                    required
                  />
                </div>

                <input
                  type="text"
                  placeholder="SKU (Optional)"
                  value={uploadSku}
                  onChange={(e) => setUploadSku(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all disabled:opacity-50"
              >
                {isSubmitting ? "Uploading..." : "Add to Catalog"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 gap-6">
        {products.map((p) => (
          <div key={p.id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 flex flex-col md:flex-row gap-8 transition-all hover:shadow-md">

            {/* Left: Product Info */}
            <div className="flex-1 flex gap-6">
              <div
                className="w-48 h-64 shrink-0 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 relative group cursor-pointer"
                onClick={() => setDebugProductId(p.id)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.generated_image_url || p.image_urls?.[0]} alt={p.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />

                {/* VTO Overlay if exists */}
                {p.vto_results && p.vto_results.length > 0 && (
                  <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm rounded-lg p-2 text-white/90 text-[10px] font-bold z-10">
                    VTO Ready ({p.vto_results.length})
                  </div>
                )}
                {/* Scene Overlay if generated background */}
                {(!p.vto_results || p.vto_results.length === 0) && p.generated_image_url && p.generated_image_url !== p.image_urls?.[0] && (
                  <div className="absolute top-2 right-2 bg-indigo-600/80 backdrop-blur-sm rounded-lg p-2 text-white/90 text-[10px] font-bold z-10 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Scene Ready
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold cursor-pointer hover:text-blue-500" onClick={() => setDebugProductId(p.id)}>{p.name}</h2>
                    <p className="text-sm font-mono text-slate-400">{p.sku}</p>
                  </div>
                  {/* Status & Fidelity Badges */}
                  <div className="flex items-center gap-2">
                    {p.fidelity_score !== undefined && (
                      <div className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase border ${
                        p.fidelity_score >= 0.7 ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' :
                        p.fidelity_score >= 0.5 ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' :
                        'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20'
                      }`}>
                        Fidelity: {(p.fidelity_score * 100).toFixed(0)}%
                      </div>
                    )}
                    <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${p.status === 'completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      p.status === 'processing' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                        'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                      {p.status === 'processing' && <Loader2 className="w-3 h-3 animate-spin" />}
                      {p.status === 'completed' && <CheckCircle className="w-3 h-3" />}
                      {p.status}
                    </div>
                    {/* Debug Button */}
                    <button
                      onClick={(e) => { e.stopPropagation(); setViewLogProductId(p.id); }}
                      className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-md transition-colors"
                      title="View Debug Logs"
                    >
                      <Bug className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed cursor-pointer" onClick={() => setDebugProductId(p.id)}>{p.description}</p>

                {/* Tags / Metadata */}
                <div className="pt-2">
                  {p.metadata && Object.keys(p.metadata).length > 0 ? (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                      {Object.entries(p.metadata).map(([k, v]) => (
                        (typeof v === 'string' || Array.isArray(v)) && v !== "N/A" ? (
                          <div key={k} className="flex flex-col">
                            <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">{k.replace(/_/g, " ")}</span>
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {Array.isArray(v) ? v.join(", ") : v}
                            </span>
                          </div>
                        ) : null
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {p.tags.length > 0 ? (
                        p.tags.map((tag, i) => (
                          <span key={i} className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                            {tag}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-400 italic">No metadata yet...</span>
                        )}
                      </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="w-full md:w-64 border-t md:border-t-0 md:border-l border-slate-100 dark:border-slate-800 md:pl-8 pt-6 md:pt-0 flex flex-col justify-center">
              {p.status === 'pending' || p.status === 'failed' ? (
                <div className="space-y-4">
                  <p className="text-sm text-slate-500">Pipeline Ready</p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div> Tag Extraction
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div> Creative Generation
                    </div>
                  </div>
                  <button
                    onClick={() => enrichItem(p.id)}
                    className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold py-3 rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" /> Power Up
                  </button>
                </div>
              ) : p.status === 'processing' ? (
                <div className="space-y-4 animate-pulse">
                    <p className="text-sm text-blue-500 font-semibold">Running Pipeline...</p>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-blue-600">
                      <Loader2 className="w-3 h-3 animate-spin" /> Analyzing Image...
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 opacity-50">
                      <div className="w-3 h-3"></div> Generating Assets...
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-2">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-full mb-2">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-green-600 dark:text-green-400">Enrichment Complete</h4>
                  <p className="text-xs text-slate-400">Products ready for syndication.</p>
                      <button onClick={() => setDebugProductId(p.id)} className="w-full text-xs text-blue-500 hover:underline mt-2">View Details</button>

                      <button
                        onClick={() => setConfirmRerunProductId(p.id)}
                        className="mt-4 text-[10px] uppercase font-bold tracking-wider text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center gap-1 w-full transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" /> Rerun Pipeline
                      </button>
                </div>
              )}
            </div>

          </div>
        ))}

        {products.length === 0 && !isUploadModalOpen && (
          <div className="text-center py-24 text-slate-400 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
            <Layers className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg font-medium">Catalog is empty</p>
            <p className="text-sm mb-6">Upload a product to start the enrichment demo.</p>
            <button onClick={() => setIsUploadModalOpen(true)} className="text-blue-500 hover:underline">Add First Product</button>
          </div>
        )}
      </div>

      {/* Rerun Pipeline Confirmation Modal */}
      {confirmRerunProductId && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 dark:border-slate-800 relative text-center animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold mb-3 text-slate-900 dark:text-white">Rerun Enrichment Pipeline?</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              This will overwrite current results and regenerate tags, descriptions, and scene images for this product.
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => setConfirmRerunProductId(null)}
                className="flex-1 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  enrichItem(confirmRerunProductId);
                  setConfirmRerunProductId(null);
                }}
                className="flex-1 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 transition-all flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" /> Rerun
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Debug Log Modal */}
      {viewLogProductId && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 text-slate-200 p-6 rounded-xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
              <h3 className="font-mono font-bold text-green-400 flex items-center gap-2"><Bug className="w-5 h-5" /> Live Debug Log</h3>
              <button onClick={() => setViewLogProductId(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto font-mono text-xs space-y-1 p-2 bg-black/50 rounded-lg">
              {products.find(p => p.id === viewLogProductId)?.debug_info?.map((log, i) => (
                <div key={i} className="border-l-2 border-green-500/30 pl-2 py-0.5">{log}</div>
              )) || <div className="text-slate-500 italic">No logs available...</div>}
            </div>
          </div>
        </div>
      )}

      {/* Detail / Edit Modal */}
      {debugProductId && (() => {
        const p = products.find(prod => prod.id === debugProductId);
        if (!p) return null;

        const DetailModal = ({ product }: { product: Product }) => {
          const [activeImage, setActiveImage] = useState(() => {
            if (product.generated_image_url && product.generated_image_url !== product.image_urls?.[0]) {
              return product.generated_image_url;
            }
            return product.image_urls?.[0] || "";
          });
          const activeVto = product.vto_results?.find(r => r.vto_url === activeImage);
          const [isVideoGenerating, setIsVideoGenerating] = useState(false);

          const handleSave = async (e: any) => {
            e.preventDefault();
            const fd = new FormData();
            const form = e.target;
            const formData = new FormData(form);
            await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/batch/products/${product.id}`, { method: "PUT", body: formData });
            fetchProducts();
            setDebugProductId(null);
          };

          const handleGenerateVideo = async () => {
            if (!activeVto) return;
            setIsVideoGenerating(true);
            try {
              await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/batch/products/${product.id}/video`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ vto_url: activeVto.vto_url })
              });
              alert("Video generation started! It will appear below when ready.");
            } catch (err) {
              alert("Failed to start video generation.");
            } finally {
              setIsVideoGenerating(false);
            }
          };

          return (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-700 text-slate-900 dark:text-slate-100 rounded-2xl w-full max-w-5xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="flex justify-between items-center p-6 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-2xl font-bold flex items-center gap-2">Product Details</h3>
                  <button onClick={() => setDebugProductId(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white"><X className="w-6 h-6" /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Left: Images */}
                  <div className="space-y-6">
                    <div className="aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 relative group">
                      <img src={activeImage} className="w-full h-full object-contain bg-black/5" />

                      {activeVto && (
                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-3">
                          <button
                            onClick={handleGenerateVideo}
                            disabled={isVideoGenerating}
                            className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2 rounded-full font-bold shadow-lg flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isVideoGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-5 h-5" />}
                            {isVideoGenerating ? "Generating..." : "Generate Video"}
                          </button>
                          <a
                            href={activeImage}
                            download={`vto_${product.sku}.png`}
                            className="bg-white text-slate-900 hover:bg-slate-200 px-4 py-2 rounded-full font-bold shadow-lg flex items-center gap-2 transition-all"
                          >
                            <Upload className="w-4 h-4 rotate-180" /> Save
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Thumbnails */}
                    <div>
                      <h4 className="font-bold mb-3 text-sm uppercase text-slate-500">Assets & Generations</h4>
                      <div className="flex flex-wrap gap-3">
                        {/* Original */}
                        <div
                          onClick={() => setActiveImage(product.image_urls?.[0] || "")}
                          className={`w-20 aspect-[3/4] rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${activeImage === product.image_urls?.[0] ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-slate-200 dark:border-slate-700 hover:border-blue-300'}`}
                        >
                          <img src={product.image_urls?.[0]} className="w-full h-full object-cover" />
                          <div className="text-[9px] text-center bg-slate-100 dark:bg-slate-800 text-slate-500 py-0.5">Original</div>
                        </div>

                        {/* Generated Scene (Only if different) */}
                        {product.generated_image_url && product.generated_image_url !== product.image_urls?.[0] && (
                          <div
                            onClick={() => setActiveImage(product.generated_image_url!)}
                            className={`w-20 aspect-[3/4] rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${activeImage === product.generated_image_url ? 'border-indigo-500 ring-2 ring-indigo-500/30' : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'}`}
                          >
                            <img src={product.generated_image_url} className="w-full h-full object-cover" />
                            <div className="text-[9px] text-center bg-indigo-100 dark:bg-indigo-900 text-indigo-500 py-0.5 font-bold">Scene</div>
                          </div>
                        )}

                        {/* VTO Results */}
                        {product.vto_results?.map((res, i) => (
                          <div
                            key={i}
                            onClick={() => setActiveImage(res.vto_url)}
                            className={`relative w-20 aspect-[3/4] rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${activeImage === res.vto_url ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-slate-200 dark:border-slate-700 hover:border-blue-300'}`}
                          >
                            <img src={res.vto_url} className="w-full h-full object-cover" />
                            <div className="absolute bottom-0 right-0 w-5 h-5 rounded-tl-lg bg-white overflow-hidden p-0.5">
                              <img src={res.model_url} className="w-full h-full object-cover rounded-full" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Info & Edit */}
                  <div className="space-y-6">
                    <form onSubmit={handleSave} className="space-y-4">
                      <div>
                        <label className="text-xs font-bold uppercase text-slate-500 mb-1 block">Product Name</label>
                        <input name="name" defaultValue={product.name} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-lg p-3 font-bold text-lg" />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold uppercase text-slate-500 mb-1 block">SKU</label>
                          <input name="sku" defaultValue={product.sku} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-lg p-3 font-mono" />
                        </div>
                        <div>
                          <label className="text-xs font-bold uppercase text-slate-500 mb-1 block">Status</label>
                          <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-500 capitalize">{product.status}</div>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-bold uppercase text-slate-500 mb-1 block">Description</label>
                        <textarea name="description" defaultValue={product.description} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-lg p-3 h-32 resize-none" />
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-4">
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold transition-all">
                          Save Changes
                        </button>

                        <a
                          href={`data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(product, null, 2))}`}
                          download={`${product.sku}_data.json`}
                          className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 py-3 rounded-xl font-bold transition-all text-center flex items-center justify-center gap-2"
                        >
                          <Layers className="w-4 h-4" /> Download JSON
                        </a>
                      </div>
                    </form>

                    {/* Fidelity Analysis */}
                    {product.fidelity_score !== undefined && (
                      <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-5 border border-slate-200 dark:border-slate-700">
                        <div className="flex justify-between items-center mb-4">
                          <h4 className="font-bold text-sm text-slate-500 uppercase flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-indigo-500" /> Fidelity Analysis
                          </h4>
                          <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                            product.fidelity_score >= 0.7 ? 'bg-emerald-100 text-emerald-700' :
                            product.fidelity_score >= 0.5 ? 'bg-amber-100 text-amber-700' :
                            'bg-rose-100 text-rose-700'
                          }`}>
                            {(product.fidelity_score * 100).toFixed(0)}% Match
                          </span>
                        </div>

                        {product.fidelity_report?.verdicts && (
                          <div className="space-y-3">
                            {Object.entries(product.fidelity_report.verdicts).map(([key, data]: [string, any]) => (
                              <div key={key} className="space-y-1">
                                <div className="flex justify-between text-xs font-bold capitalize">
                                  <span>{key}</span>
                                  <span className={data.score >= 0.7 ? 'text-emerald-600' : 'text-amber-600'}>
                                    {Math.round(data.score * 100)}%
                                  </span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full transition-all ${data.score >= 0.7 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                    style={{ width: `${data.score * 100}%` }}
                                  />
                                </div>
                                {data.comment && <p className="text-[10px] text-slate-500 leading-tight italic mt-1">{data.comment}</p>}
                              </div>
                            ))}
                            
                            {product.fidelity_report.refinement_suggestion && (
                              <div className="mt-4 p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-100 dark:border-indigo-800/50">
                                <span className="text-[10px] font-bold text-indigo-500 uppercase block mb-1">Refinement Suggestion</span>
                                <p className="text-xs text-indigo-700 dark:text-indigo-300">{product.fidelity_report.refinement_suggestion}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Metadata View */}
                    <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 mt-6">
                      <h4 className="font-bold text-sm mb-3 text-slate-500 uppercase">Metadata</h4>
                      <div className="grid grid-cols-2 gap-y-2 text-sm">
                        {product.metadata && Object.entries(product.metadata).map(([k, v]) => (
                          (typeof v === 'string' || Array.isArray(v)) && (
                            <div key={k} className="flex flex-col">
                              <span className="text-slate-400 capitalize text-xs">{k.replace("_", " ")}</span>
                              <span className="font-medium">
                                {Array.isArray(v) ? v.join(", ") : v}
                              </span>
                            </div>
                          )
                        ))}
                      </div>
                    </div>

                    {/* Video Player in Detail View */}
                    {product.video_url && (
                      <div className="mt-4">
                        <label className="text-xs font-bold uppercase text-slate-500 mb-1 block flex items-center gap-2"><PlayCircle className="w-3 h-3 text-pink-500" /> Generated Video </label>
                        <div className="aspect-video rounded-xl overflow-hidden bg-black border border-slate-800 shadow-lg relative">
                          <video src={product.video_url} controls loop autoPlay muted className="w-full h-full object-contain" />
                          <a
                            href={product.video_url}
                            download={`video_${product.sku}.mp4`}
                            className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-lg hover:bg-black/80"
                          >
                            <Upload className="w-4 h-4 rotate-180" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        };

        return <DetailModal product={p} />;
      })()}
    </div>
  );
}
