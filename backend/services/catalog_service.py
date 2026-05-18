from typing import List, Optional, Dict
from pydantic import BaseModel

class Product(BaseModel):
    id: str
    sku: str
    name: str
    description: str
    image_urls: List[str] = []
    tags: List[str] = []
    generated_image_url: Optional[str] = None
    vto_image_url: Optional[str] = None # Deprecated, keeping for backward compat
    vto_results: List[Dict[str, str]] = [] # List of { model_id, model_url, vto_url }
    video_url: Optional[str] = None # Veo video URL or base64
    fidelity_score: Optional[float] = None # 0.0 to 1.0 Gecko score
    fidelity_report: Optional[Dict] = None # Detailed rubric results
    debug_info: List[str] = [] # Real-time debug logs
    status: str = "pending"  # pending, processing, completed
    metadata: Optional[Dict] = {}

    @property
    def image_url(self) -> str:
        return self.image_urls[0] if self.image_urls else ""

# Mock Data
MOCK_PRODUCTS = []

# Batch State (In-Memory for Demo)
# models: dict of id -> { image: bytes, mime: str, analysis: dict }
BATCH_STATE = {
    "models": {} 
}

import uuid

def add_batch_model(image_bytes: bytes, mime_type: str) -> str:
    model_id = str(uuid.uuid4())
    BATCH_STATE["models"][model_id] = {
        "id": model_id,
        "image": image_bytes,
        "mime": mime_type,
        "analysis": None
    }
    return model_id

def get_batch_models():
    return BATCH_STATE["models"]

def remove_batch_model(model_id: str):
    if model_id in BATCH_STATE["models"]:
        del BATCH_STATE["models"][model_id]

def set_batch_model_analysis(model_id: str, analysis: dict):
    if model_id in BATCH_STATE["models"]:
        BATCH_STATE["models"][model_id]["analysis"] = analysis


def get_all_products() -> List[Product]:
    return MOCK_PRODUCTS

def update_product(product_id: str, updates: Dict):
    for i, p in enumerate(MOCK_PRODUCTS):
        if p.id == product_id:
            updated_data = p.dict()
            updated_data.update(updates)
            new_p = Product(**updated_data)
            MOCK_PRODUCTS[i] = new_p
            return new_p
    return None
    
def generate_csv_export() -> str:
    import csv
    import io
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Headers
    headers = ["id", "sku", "name", "description", "status", "tags", 
               "brand", "gender", "category", "color", "material", "style", "occasion",
               "model_1_vto", "model_video"]
    writer.writerow(headers)
    
    for p in MOCK_PRODUCTS:
        # Flatten metadata
        meta = p.metadata or {}
        
        # Get first VTO link if any
        vto_1 = ""
        if p.vto_results:
             vto_1 = p.vto_results[0].get("vto_url", "")
             
        row = [
            p.id,
            p.sku,
            p.name,
            p.description,
            p.status,
            ", ".join(p.tags),
            meta.get("brand", ""),
            meta.get("gender", ""),
            meta.get("category", ""),
            meta.get("color", ""),
            meta.get("material", ""),
            meta.get("style", ""),
            meta.get("occasion", ""),
            vto_1[:30] + "..." if vto_1 else "", # Truncate data URIs for CSV readability if huge, but user wants to export... 
            # Actually for Data URIs CSV is bad. We should probably say "Included" or keep it if they really want it.
            # User said: "images don't need to be stored, we can make dummy GCS URIs for them"
            # So let's generate dummy GCS URIs
            f"gs://bucket/vto/{p.sku}_vto.png" if vto_1 else "",
            f"gs://bucket/video/{p.sku}_video.mp4" if p.video_url else ""
        ]
        writer.writerow(row)
        
    return output.getvalue()
