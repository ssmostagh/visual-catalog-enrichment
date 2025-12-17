"use client";

import { useEffect, useState, useRef } from "react";
import { Layers, RefreshCw, CheckCircle, Clock, Upload, X, Loader2, Sparkles, Image as ImageIcon } from "lucide-react";

type Product = {
  id: string;
  sku: string;
  name: string;
  description: string;
  image_url: string;
  generated_image_url?: string;
  tags: string[];
  metadata?: Record<string, any>;
  status: "pending" | "processing" | "completed" | "failed";
};

export default function PipelinePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  // Upload Form State
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadName, setUploadName] = useState("");
  const [uploadDesc, setUploadDesc] = useState("");
  const [uploadSku, setUploadSku] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchProducts();
    const interval = setInterval(fetchProducts, 2000);
    return () => clearInterval(interval);
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/batch/products");
      const data = await res.json();
      setProducts(data);
    } catch (e) {
      console.error("Failed to fetch products", e);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append("file", uploadFile);
    formData.append("name", uploadName);
    formData.append("description", uploadDesc);
    formData.append("sku", uploadSku || `SKU-${Math.floor(Math.random() * 1000)}`);

    try {
      await fetch("http://localhost:8000/api/batch/products", {
        method: "POST",
        body: formData,
      });
      setIsUploadModalOpen(false);
      // Reset form
      setUploadFile(null);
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
      await fetch(`http://localhost:8000/api/batch/enrich/${id}`, { method: "POST" });
    } catch (e) {
      console.error("Enrichment trigger failed", e);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 p-8 font-sans">
      <header className="flex justify-between items-center mb-12 max-w-6xl mx-auto">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400">
            Visual Enrichment
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-lg">
            Generative Pipeline Demo
          </p>
        </div>
        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full font-semibold flex items-center gap-2 transition-all shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50"
        >
          <Upload className="w-5 h-5" /> Add Product
        </button>
      </header>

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
                className={`border-2 border-dashed rounded-xl h-48 flex flex-col items-center justify-center cursor-pointer transition-colors ${uploadFile ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
              >
                {uploadFile ? (
                  <div className="text-center">
                    <ImageIcon className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-blue-600">{uploadFile.name}</p>
                  </div>
                ) : (
                  <div className="text-center text-slate-400">
                    <Upload className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-sm">Click to upload product image</p>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  className="hidden"
                  accept="image/*"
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
                    {/* <label className="text-xs font-semibold uppercase text-slate-400">Description</label> */}
                    <button
                      type="button"
                      onClick={async () => {
                        if (!uploadFile) return alert("Please upload an image first.");
                        const btn = document.getElementById('gen-desc-btn');
                        if (btn) btn.innerText = "Generating...";

                        const fd = new FormData();
                        fd.append("file", uploadFile);
                        try {
                          const res = await fetch("http://localhost:8000/api/batch/generate-description", { method: "POST", body: fd });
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
                />           </div>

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
              <div className="w-48 h-64 shrink-0 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 relative group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.generated_image_url || p.image_url} alt={p.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />

                {/* Overlay Badge */}
                {p.status === "completed" && (
                  <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur text-white text-[10px] px-2 py-1 rounded-md flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-yellow-400" /> Genie Generated
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold">{p.name}</h2>
                    <p className="text-sm font-mono text-slate-400">{p.sku}</p>
                  </div>
                  {/* Status Badge */}
                  <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${p.status === 'completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                    p.status === 'processing' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                      'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                    {p.status === 'processing' && <Loader2 className="w-3 h-3 animate-spin" />}
                    {p.status === 'completed' && <CheckCircle className="w-3 h-3" />}
                    {p.status}
                  </div>
                </div>

                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">{p.description}</p>

                {/* Tags / Metadata */}
                <div className="flex flex-wrap gap-2 pt-2">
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
                  {/* Fake progress steps for visualization */}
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
    </div>
  );
}
