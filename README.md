# Visual Catalog Enrichment Accelerator

A hybrid Generative AI accelerator showcasing **Product Attribute Extraction**, **Creative Asset Generation**, and **Visual Enhancement** for retailers across Fashion, Beauty, and Furniture.

## Architecture

*   **Frontend**: Next.js 14, Tailwind CSS (Interactive UI).
*   **Backend**: Python FastAPI (AI Orchestration).
*   **AI Models**:
    *   **Gemini 3.1 Flash Lite Preview (`gemini-3.1-flash-lite-preview`)**: Multimodal product metadata extraction, marketing description generation, vertical routing classification, VTO body/size fit analysis, and automated product fidelity evaluation.
    *   **Gemini 3.1 Flash Image Preview (`gemini-3.1-flash-image-preview`)**: High-fidelity generative Virtual Try-On (VTO), Virtual Makeup (Glam) simulation, and creative lifestyle scene generation.
    *   **Veo**: High-fidelity 360-degree video generation for product visualization.
    *   **Imagen 3**: Advanced image editing and manipulation.

## Key Workflows

### 1. Visual Catalog Enrichment (Batch)
Automated processing of product images to generate SEO-ready titles, descriptions, and metadata tags with multi-vertical support.
*   **Multi-Vertical Support**: Automatically detects and processes **Fashion**, **Beauty**, and **Furniture** products.
*   **Batch Processing**: Drag-and-drop multiple images for parallel analysis.
*   **360° Video Generation**: Creates immersive 360-degree product videos for Beauty and Furniture items using Veo.
*   **Lifestyle Scene & Background Generation**: Seamlessly places products into stunning lifestyle backdrops using Gemini 3.1 Flash Image Preview.
*   **Product Fidelity Evaluation**: Automated evaluation scoring (rubric verifying color match, silhouette, texture, and details) against original reference items using Gemini 3.1 Flash Lite Preview.
*   **Metadata Extraction**: Automatically identifies product attributes (color, material, style).
*   **Creative Descriptions**: Generates marketing copy tailored to your brand voice.

### 2. Virtual Makeup (Glam)
Interactive virtual makeup application for beauty products.
*   **Face Analysis**: Detects facial features for precise makeup application.
*   **Shade Simulation**: Realistic rendering of lipstick, eyeshadow, and other beauty products on user uploads or models using Gemini 3.1 Flash Image Preview.

### 3. Virtual Try-On (VTO)
Interactive virtual try-on experience for apparel.
*   **Body & Size Fit Analysis**: Extracts garment measurements, estimates user body parameters, and determines realistic try-on sizes using Gemini 3.1 Flash Lite Preview.
*   **Visual Generation**: Realistic photorealistic rendering of garments on diverse models/mannequins using Gemini 3.1 Flash Image Preview.

## Project Structure

*   `backend/`: Python FastAPI service.
*   `frontend/`: Next.js Web Application.
    *   `app/workflows/batch`: Catalog Enrichment Workflow.
    *   `app/workflows/glam`: Virtual Makeup Workflow.
    *   `app/workflows/vto`: Virtual Try-On Workflow.

## Getting Started

### Prerequisites

*   Python 3.10+
*   Node.js 18+
*   Google Cloud Project with Vertex AI API enabled.

> [!IMPORTANT]
> **CRITICAL RULE: ALL GEMINI PREVIEW MODELS MUST STRICTLY USE THE 'GLOBAL' REGION.**
> When using Gemini preview models (`gemini-3.1-flash-lite-preview`, `gemini-3.1-flash-image-preview`), your GenAI Client location must be set to `global`. Do not use `us-central1` or any other regional endpoints for preview models.

```bash
export GOOGLE_CLOUD_PROJECT="your-project-id"
export GOOGLE_CLOUD_REGION="us-central1"
export GOOGLE_PREVIEW_REGION="global" # Mandatory for Gemini 3.1 Preview models
```

### 1. Backend Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Run Server
uvicorn main:app --reload --port 8000
```

### 2. Frontend Setup

```bash
cd frontend
npm install

# Run Client
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the demo.

## License

Apache 2.0 - See [LICENSE](LICENSE) for details.
