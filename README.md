# Visual Catalog Enrichment Demo

A hybrid Generative AI demo showcasing **Product Attribute Extraction** and **Creative Asset Generation** for retailers.

## Architecture

*   **Frontend**: Next.js 14, Tailwind CSS (Interactive UI).
*   **Backend**: Python FastAPI (AI Orchestration).
*   **AI Models**:
    *   **Gemini 3.0 Pro Preview / Flash Preview**: Multimodal metadata extraction and description generation.
    *   **Gemini 3.0 Pro Image Preview**: High-fidelity creative background generation and Virtual Try-On.

## Key Workflows

### 1. Visual Catalog Enrichment (Batch)
Automated processing of product images to generate SEO-ready titles, descriptions, and metadata tags.
*   **Batch Processing**: Drag-and-drop multiple images for parallel analysis.
*   **Metadata Extraction**: Automatically identifies product attributes (color, material, style).
*   **Creative Descriptions**: Generates marketing copy tailored to your brand voice.

### 2. Virtual Try-On (VTO)
Interactive virtual try-on experience for apparel.
*   **Size & Fit Analysis**: Extracts garment measurements and suggests best fit.
*   **Visual Generation**: Realistic rendering of garments on diverse models/mannequins.

## Project Structure

*   `backend/`: Python FastAPI service.
*   `frontend/`: Next.js Web Application.
    *   `app/workflows/batch`: Catalog Enrichment Workflow.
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
