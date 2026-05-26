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

def generate_refabrication(
    product_bytes: bytes,
    leather_id: str,
    feedback: Optional[str] = None,
    product_mime: str = "image/png"
) -> bytes:
    """
    Re-fabricate a base handbag product using a target premium leather description.
    """
    # 1. Fetch Leather specifications
    leather = find_leather_by_id(leather_id)
    if leather:
        leather_desc = leather.get("desc", "")
        # Apply specialized denim fabric texturing integrity check
        if "denim" in leather.get("id", "").lower():
            leather_desc += "\nCRITICAL TEXTURE INTEGRITY: This is premium, high-end natural animal suede leather dyed in a rich indigo denim color. It is absolutely NOT woven cotton denim fabric or jeans material. No woven fabric lines, threads, or diagonal textile weaves should be visible. It is pure, non-reflective velvety blue suede leather."
    else:
        # Generate dynamic fallback description
        friendly_name = leather_id.replace("_", " ").title()
        leather_desc = f"A premium luxurious {friendly_name} fabrication with high-end texture and designer surface finish."

    # 2. Build High-Fidelity Refabrication Prompt
    prompt = f"""
    Generate a high-quality, photorealistic product shot of the designer handbag in the first image, completely re-fabricated in the new leather material specified below. All textures, fine leather grains, stitchings, and hardware engravings must be rendered with pristine, high-fidelity clarity.
    
    NEW LEATHER SPECIFICATIONS:
    {leather_desc}
    
    INSTRUCTIONS:
    - CRITICAL HARDWARE & STRUCTURAL PRESERVATION: The designer handbag's original metal hardware, rings, loops, strap connectors, buckles, zippers, snaps, rivets, closures, and any existing clasps (such as a gold kiss-lock clasp) MUST be preserved and copied with 100% structural accuracy, retaining their exact original pixels, shapes, and gold color completely untouched. Absolutely do NOT add or generate a gold kiss-lock clasp (the two gold spheres) if the original base handbag does not have one. Absolutely do NOT replace any hardware connectors with different types (such as spring clasps or dog-leash clips). All hardware structures must remain completely identical to the original base image.
    - CRITICAL HANGTAG COLOR & TEXTURE MATCHING: The leather branding hangtag MUST be re-fabricated in the exact same new leather color, grain, and texture as the rest of the handbag (e.g., if the bag is maroon suede, the hangtag must be maroon suede).
    - CRITICAL BRANDING INTEGRITY: The leather hangtag MUST have the authentic, sharp, and perfectly spelled 'COACH' brand name clearly embossed or stamped in the center of the leather tag. Ensure the text is perfectly sharp, legible, and correctly spelled 'COACH' in clean uppercase letters, without any distortion or blurring.
    - CRITICAL LOGO & BRANDING PRESERVATION: The handbag's front signature branding logo (whether it is the stylized gold metal 'C' or the gold foil 'COACH NEW YORK' written stamp) MUST be preserved with absolute 100% pixel-perfect styling, retaining its exact thin font weight, letter spacing (kerning), and placement. It MUST remain extremely thin, delicate, and elegant, with sharp high-contrast letter edges. Absolutely do NOT thicken, bold, stretch, or blur the lettering to compensate for the new leather texture; the gold foil stamp must sit flat and crisp on top of the leather with absolute thinness and pristine, elegant legibility exactly as it appears in the original base image.
    - CRITICAL TEXTURE RE-FABRICATION: The original texture of the handbag in the first image must be COMPLETELY erased and replaced with the new leather texture specified in the NEW LEATHER SPECIFICATIONS. There must be absolutely ZERO bleed-through, influence, or retention of the original bag's texture.
    - If the original bag is smooth leather and the new specification is pebbled leather, the generated bag MUST exhibit a highly prominent, defined tumbled pebble-grain texture across all leather surfaces.
    - If the original bag is pebbled leather and the new specification is suede, the original pebbled bumps must be completely erased and replaced with a smooth, velvety, finely brushed suede nap.
    - Ensure the new color, grain, texture (e.g., smooth, pebbled, suede), sheen, and luster match the specifications perfectly.
    - The background and lighting must remain clean, minimal, and professionally lit.
    - Output only the final re-fabricated product image.
    """

    if feedback and feedback.strip():
        prompt += f"\n\nUSER ADJUSTMENT FEEDBACK FOR RE-GENERATION:\n{feedback.strip()}\nCRITICAL: You MUST strictly follow the above user adjustment feedback while preserving all other structural and branding constraints."

    # 3. Call Vertex AI Modality Image generator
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
