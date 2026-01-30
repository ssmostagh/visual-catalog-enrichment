# Visual Catalog Enrichment Accelerator

A hybrid Generative AI accelerator showcasing **Product Attribute Extraction**, **Creative Asset Generation**, and **Visual Enhancement** for retailers across Fashion, Beauty, and Furniture.

## Architecture

*   **Frontend**: Next.js 14, Tailwind CSS (Interactive UI).
*   **Backend**: Python FastAPI (AI Orchestration).
*   **AI Models**:
    *   **Gemini 2.0 Flash**: Multimodal metadata extraction, description generation, and creative background generation.
    *   **Veo**: High-fidelity 360-degree video generation for product visualization.
    *   **Imagen 3**: Advanced image editing and manipulation.

## Key Workflows

### 1. Visual Catalog Enrichment (Batch)
Automated processing of product images to generate SEO-ready titles, descriptions, and metadata tags with multi-vertical support.
*   **Multi-Vertical Support**: Automatically detects and processes **Fashion**, **Beauty**, and **Furniture** products.
*   **Batch Processing**: Drag-and-drop multiple images for parallel analysis.
*   **360° Video Generation**: Creates immersive 360-degree product videos for Beauty and Furniture items using Veo.
*   **Metadata Extraction**: Automatically identifies product attributes (color, material, style).
*   **Creative Descriptions**: Generates marketing copy tailored to your brand voice.

### 2. Virtual Makeup (Glam)
Interactive virtual makeup application for beauty products.
*   **Face Analysis**: Detects facial features for precise makeup application.
*   **Shade Simulation**: Realistic rendering of lipstick, eyeshadow, and other beauty products on user uploads or models.

### 3. Virtual Try-On (VTO)
Interactive virtual try-on experience for apparel.
*   **Size & Fit Analysis**: Extracts garment measurements and suggests best fit.
*   **Visual Generation**: Realistic rendering of garments on diverse models/mannequins.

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
