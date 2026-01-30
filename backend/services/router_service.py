from typing import Optional
import json
from google import genai
from google.genai.types import GenerateContentConfig, Modality, Part
import os

# Config
ROUTER_MODEL = "gemini-2.0-flash-exp" # Fast, multimodal routing
PROJECT_ID = os.getenv("GOOGLE_CLOUD_PROJECT")
LOCATION = os.getenv("GOOGLE_CLOUD_REGION", "us-central1")

def get_client() -> genai.Client:
     # Router is fast, mostly us-central1 is fine but flash-exp often global
     return genai.Client(vertexai=True, project=PROJECT_ID, location=LOCATION)

def detect_vertical(image_bytes: bytes, mime_type: str) -> str:
    """
    Classifies the product image into 'fashion', 'beauty', 'furniture', or 'other'.
    """
    client = get_client()
    
    prompt = """
    Classify the primary subject of this product image into one of these verticals:
    
    1. "fashion": Appareal, Clothing, Shoes, Accessories, Bags, Models wearing clothes.
    2. "beauty": Skincare, Makeup, Perfume, Shampoo, Bath products, Cosmetics bottles.
    3. "furniture": Chairs, Tables, Sofas, Lamps, Home Decor, Rugs, Bedding.
    4. "other": Anything else.
    
    Return strict JSON (no markdown):
    {"vertical": "fashion" | "beauty" | "furniture" | "other"}
    """
    
    try:
        response = client.models.generate_content(
            model=ROUTER_MODEL,
            contents=[
                Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt
            ],
            config=GenerateContentConfig(
                temperature=0.0,
                response_modalities=[Modality.TEXT],
                response_mime_type="application/json"
            )
        )
        
        text = response.text
        if not text:
             return "fashion" # Default
             
        data = json.loads(text.strip())
        return data.get("vertical", "fashion").lower()
        
    except Exception as e:
        print(f"Router detection failed: {e}")
        return "fashion" # Default fallback
