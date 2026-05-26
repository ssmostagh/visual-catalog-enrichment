import os
import json
import base64
import time
from typing import Optional, Dict, List, Tuple
from google import genai
from google.genai.types import GenerateContentConfig, Modality, Part, ImageConfig

# Configs
PROJECT_ID = os.environ.get("GOOGLE_CLOUD_PROJECT", "mostaghim-llm")
LOCATION_GLOBAL = os.environ.get("GOOGLE_PREVIEW_REGION", "global")
FABRICATION_MODEL = "gemini-3.1-flash-image-preview"

CONFIG_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEATHER_INDEX_PATH = os.path.join(CONFIG_DIR, "config", "leather_index.json")

def get_client() -> genai.Client:
    return genai.Client(
        vertexai=True,
        project=PROJECT_ID,
        location=LOCATION_GLOBAL,
    )

def load_leather_catalog() -> List[Dict]:
    """Loads the leather catalog config index."""
    if not os.path.exists(LEATHER_INDEX_PATH):
        print(f"Warning: {LEATHER_INDEX_PATH} not found.")
        return []
    try:
        with open(LEATHER_INDEX_PATH, "r") as f:
            data = json.load(f)
            return data.get("leathers", [])
    except Exception as e:
        print(f"Error reading leather catalog: {e}")
        return []

def find_leather_by_id(leather_id: str) -> Optional[Dict]:
    """Retrieves leather attributes and descriptions by its identifier."""
    catalog = load_leather_catalog()
    for l in catalog:
        # Match explicit ID or filename
        filename = l.get("associated_file", "").split("/").pop().split(".")[0]
        if l.get("id") == leather_id or filename == leather_id:
            return l
    return None

def analyze_product_features(product_bytes: bytes, mime_type: str) -> Dict:
    """
    Analyzes the luxury product image dynamically using Gemini 3.1 Flash Lite to extract
    the product vertical category, visual structural markers, and any visible brands.
    """
    client = get_client()
    
    prompt = """
    Analyze this luxury product image and extract its visual design topography, hardware assets, and branding marks.
    We need this structured metadata to guide a downstream generative texture swap/re-fabrication model safely.
    
    You MUST return strict JSON only. Do not wrap in markdown backticks:
    {
      "product_type": "handbag" | "shoes" | "apparel" | "furniture" | "other",
      "brand": "string" | null,                     // e.g. "COACH", "GUCCI", or null
      "identifiable_text_logo": "string" | null,     // Any explicit letters/names stamped/engraved
      "hardware_features": ["string"],               // e.g. ["zipper", "metal ring", "gold buckles", "spring clasp"]
      "has_prominent_stitching": boolean
    }
    """
    
    try:
        response = client.models.generate_content(
            model="gemini-3.1-flash-lite-preview",
            contents=[
                Part.from_bytes(data=product_bytes, mime_type=mime_type),
                Part.from_text(text=prompt)
            ],
            config=GenerateContentConfig(
                temperature=0.0,
                response_modalities=[Modality.TEXT],
                response_mime_type="application/json"
            )
        )
        text = response.text.strip()
        # Clean markdown wrappers if present
        if text.startswith("```"):
            text = text.strip("`").strip("json").strip()
            
        return json.loads(text)
    except Exception as e:
        print(f"Dynamic product feature extraction failed: {e}")
        # Secure default fallbacks
        return {
            "product_type": "other",
            "brand": None,
            "identifiable_text_logo": None,
            "hardware_features": ["closures", "metal hardware", "fasteners"],
            "has_prominent_stitching": True
        }

def generate_refabrication(
    product_bytes: bytes,
    leather_id: str,
    feedback: Optional[str] = None,
    product_mime: str = "image/png"
) -> bytes:
    """
    Re-fabricate a base luxury product dynamically into a premium target leather.
    Uses real-time feature visual detection to shape safe, brand-preservative prompt blueprints.
    """
    # 1. Fetch Leather specifications
    leather = find_leather_by_id(leather_id)
    if leather:
        leather_desc = leather.get("desc", "")
        # Apply denim fabric texturing check
        if "denim" in leather.get("id", "").lower():
            leather_desc += "\nCRITICAL TEXTURE INTEGRITY: This is premium, high-end natural animal suede leather dyed in a rich indigo denim color. It is absolutely NOT woven cotton denim fabric or jeans material. No woven fabric lines, threads, or diagonal textile weaves should be visible. It is pure, non-reflective velvety blue suede leather."
    else:
        friendly_name = leather_id.replace("_", " ").title()
        leather_desc = f"A premium luxurious {friendly_name} fabrication with high-end texture and designer surface finish."

    # 2. Dynamically Extract Target Product Structural Geometry
    features = analyze_product_features(product_bytes, product_mime)
    p_type = features.get("product_type", "other").lower()
    brand = features.get("brand") or features.get("identifiable_text_logo") or ""
    hardware = features.get("hardware_features", [])
    has_stitch = features.get("has_prominent_stitching", True)
    
    print(f"Dynamic Fabrication Model Mapping -> Category: {p_type.upper()}, Brand: {brand.upper() if brand else 'GENERIC'}")

    # 3. Assemble Custom Dynamic Brand & Structural Protection Blueprints
    category_instructions = []
    
    # Hardware/Metal preservations
    feat_names = ", ".join(hardware) if hardware else "structural highlights"
    category_instructions.append(f"- CRITICAL HARDWARE & STRUCTURAL PRESERVATION: The {p_type}'s original structural components (such as {feat_names}), zippers, buckles, loops, snaps, eyelets, and fasteners MUST be preserved and copied with 100% structural accuracy, retaining their exact original pixels, shapes, reflections, and metallic colors completely untouched. Absolutely do NOT generate or append any new connectors, gold chains, keychains, clips, or unreferenced hardware elements.")
    
    # Structural Stitch Lines
    if has_stitch:
        category_instructions.append(f"- CRITICAL STITCHING PRESERVATION: All visible structural stitching lines, thread pathways, seams, and margins must be preserved exactly, mapping cleanly over the new leather textures without fading or vanishing.")
        
    # Text/Stamp logo protections
    if brand:
        brand_upper = brand.upper()
        category_instructions.append(f"- CRITICAL BRANDING & LOGO PRESERVATION: The {p_type}'s visible signature branding stamp or engraved logo (stamping '{brand_upper}') MUST be preserved with absolute 100% pixel-perfect styling, retaining its exact thin font weight, letter spacing (kerning), and placement. The gold/silver foil stamp must sit flat and crisp on top of the new leather with absolute thinness and elegant legibility. Do NOT blur, bold, smudge, or distort the lettering.")
        
        # Specific Coach handbag branding constraints
        if p_type == "handbag" and "COACH" in brand_upper:
            category_instructions.append("- CRITICAL HANGTAG PRESERVATION: The leather branding hangtag must match the exact leather color and texture of the handbag. The brand name 'COACH' must remain clearly embossed in sharp uppercase letters on the hangtag.")
    else:
        category_instructions.append("- LOGO & STAMP PROTECTION: Any small brand marks, text engravings, or designer stamps visible on the product must remain flat, clean, and perfectly legible. Absolutely do NOT smudge or blur visible designer highlights.")

    # Pebbled vs Suede textures mappings
    texture_mapping = ""
    if "suede" in leather_id.lower() or "suede" in leather_desc.lower():
        texture_mapping = f"- CRITICAL TEXTURE RE-FABRICATION: The original material texture of the {p_type} in the first image must be COMPLETELY erased and replaced with the smooth, velvety, finely brushed suede nap specified. Any original bumps, pebbled grains, woven canvas weaves, or patent sheens must be completely removed, ensuring a non-reflective, soft matte finish."
    elif "pebble" in leather_id.lower() or "pebble" in leather_desc.lower():
         texture_mapping = f"- CRITICAL TEXTURE RE-FABRICATION: The original material texture of the {p_type} in the first image must be COMPLETELY replaced with a prominent, highly defined tumbled pebble-grain leather texture. All smooth, woven, or suede surfaces must show a rich grain topography."
    else:
         texture_mapping = f"- CRITICAL TEXTURE RE-FABRICATION: Erase the original surface texture and replace it with the clean, luxurious premium leather fabrication and color specified in the NEW LEATHER SPECIFICATIONS."

    category_rules_text = "\n    ".join(category_instructions)

    # 4. Build High-Fidelity Refabrication Prompt
    prompt = f"""
    Generate a high-quality, photorealistic product shot of the designer {p_type} in the first image, completely re-fabricated in the new leather material specified below. All textures, fine leather grains, stitchings, and hardware engravings must be rendered with pristine, high-fidelity clarity.
    
    NEW LEATHER SPECIFICATIONS:
    {leather_desc}
    
    INSTRUCTIONS:
    {category_rules_text}
    {texture_mapping}
    - The background and lighting must remain clean, minimal, and professionally lit, matching the original image setting.
    - Output only the final re-fabricated product image.
    """

    if feedback and feedback.strip():
        prompt += f"\n\nUSER ADJUSTMENT FEEDBACK FOR RE-GENERATION:\n{feedback.strip()}\nCRITICAL: You MUST strictly follow the above user adjustment feedback while preserving all other structural and branding constraints."

    # 5. Call Vertex AI Modality Image generator
    contents = [
        Part.from_bytes(data=product_bytes, mime_type=product_mime),
        Part.from_text(text=prompt)
    ]

    client = get_client()
    t0 = time.time()
    print(f"Starting Generative Re-fabrication for leather '{leather_id}'...")
    
    try:
        response = client.models.generate_content(
            model=FABRICATION_MODEL,
            contents=contents,
            config=GenerateContentConfig(
                temperature=0.4,
                response_modalities=[Modality.IMAGE],
                image_config=ImageConfig(
                    aspect_ratio="1:1",
                    image_size="2K",
                )
            ),
        )
        print(f"Generative Fabrication success in {time.time() - t0:.2f}s")
        return _extract_image_bytes(response)
        
    except Exception as e:
        print(f"Generative Fabrication failed: {e}")
        raise e

def _extract_image_bytes(response) -> bytes:
    """Helper to safely retrieve image bytes from GenerateContentResponse."""
    if response.candidates:
        for cand in response.candidates:
            if cand.content and cand.content.parts:
                for part in cand.content.parts:
                    if part.inline_data and part.inline_data.data:
                        return part.inline_data.data
                    try:
                        image_obj = part.as_image()
                        if image_obj:
                            import io
                            buffer = io.BytesIO()
                            image_obj.save(buffer, format="JPEG")
                            return buffer.getvalue()
                    except Exception:
                        pass
    raise RuntimeError("No image inline_data found in Gemini response")
