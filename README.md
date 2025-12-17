# Visual Catalog Enrichment Demo

A hybrid Generative AI demo showcasing **Product Attribute Extraction** and **Creative Asset Generation** for retailers.

## Architecture

*   **Frontend**: Next.js 14, Tailwind CSS (Interactive UI)
*   **Backend**: Python FastAPI (AI Orchestration)
*   **AI Models**:
    *   **Gemini 3.0 Pro Preview**: Multimodal metadata extraction (tags, color, description).
    *   **Gemini 3.0 Pro Image Preview**: High-fidelity creative background generation.

## Project Structure

*   `backend/`: Python FastAPI service.
*   `frontend/`: Next.js Web Application.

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
