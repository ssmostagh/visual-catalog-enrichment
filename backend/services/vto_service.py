import os
import json
import base64
from typing import List, Dict, Optional, Tuple, Any
from google import genai
from google.genai.types import GenerateContentConfig, Modality, Part, ImageConfig
from pydantic import BaseModel

# ====================================================
# CONFIG
# ====================================================
# Default values can be overridden by env vars if needed, 
# but usually we rely on the client finding credentials/project context.
PROJECT_ID = os.getenv("GOOGLE_CLOUD_PROJECT", "mostaghim-llm")
# Strict Region Requirements
LOCATION_US_CENTRAL = os.getenv("GOOGLE_CLOUD_REGION", "us-central1")
LOCATION_GLOBAL = os.getenv("GOOGLE_PREVIEW_REGION", "global")

ANALYSIS_MODEL = "gemini-3.1-flash-lite-preview"
VTO_MODEL_PREVIEW = "gemini-3.1-flash-image-preview"
VTO_MODEL_PROD = "gemini-3.1-flash-image-preview"

def get_global_client() -> genai.Client:
    return genai.Client(
        vertexai=True,
        project=PROJECT_ID,
        location=LOCATION_GLOBAL,
    )

def get_us_central_client() -> genai.Client:
    return genai.Client(
        vertexai=True,
        project=PROJECT_ID,
        location=LOCATION_US_CENTRAL,
    )

# For backward compatibility if other services import these
get_flash_client = get_global_client
get_vto_client = get_global_client # Default to global for preview stuff

# ====================================================
# 1) BODY ANALYSIS
# ====================================================
BODY_ANALYSIS_PROMPT = """
You are a fashion fit and body measurement assistant.

You receive a single PERSON_IMAGE of one person standing.
From just this image, estimate the person's body in the most realistic and practical way possible.

Return a SHORT JSON object only (no explanation text) with keys:

{
  "estimated_height_in": number,        // person's approximate height in inches
  "bust_or_chest_in": number,          // fullest part of chest/bust
  "waist_in": number,                  // natural waist
  "hip_in": number,                    // fullest part of hips
  "build": "slim|medium|curvy|broad|athletic",
  "posture_notes": "string",
  "confidence_0_to_1": number          // how confident you are in these estimates
}

Rules:
- Use reasonable, fashion-relevant ranges (for example: height 58-74 inches, etc.).
- If unsure, still give your best numeric estimate rather than writing 'unknown'.
- Do NOT wrap JSON in backticks. Output must be plain JSON only.
""".strip()

def analyze_body_with_flash(
    person_bytes: bytes,
    person_mime: str = "image/png",
) -> Dict[str, Any]:
    """
    Use Gemini 2.5 Flash to estimate the person's body measurements from the image.
    """
    client = get_flash_client()
    
    person_part = Part.from_bytes(data=person_bytes, mime_type=person_mime)

    response = client.models.generate_content(
        model=ANALYSIS_MODEL,
        contents=[person_part, BODY_ANALYSIS_PROMPT],
        config=GenerateContentConfig(
            temperature=0.2,
            response_modalities=[Modality.TEXT],
        ),
    )

    body_json_str = _extract_text(response)
    body_json_str = _strip_md_fence(body_json_str)
    
    try:
        return json.loads(body_json_str)
    except json.JSONDecodeError:
        raise ValueError(f"Failed to parse body analysis JSON: {body_json_str}")

# ====================================================
# 2) SIZE SELECTION
# ====================================================
SIZE_SELECTION_PROMPT = """
You are a senior fashion fit expert.

You receive:

ESTIMATED_BODY_MEASUREMENTS_JSON:
{body_measurements_json}

PRODUCT_INFO_TEXT:
\"\"\"{product_info_text}\"\"\"

AVAILABLE_SIZES: [{available_sizes}]

Goals:
1) Infer the approximate base size for this model in THIS SPECIFIC GARMENT,
   taking into account body measurements AND the product info (fabric, stretch,
   cut, intended fit, etc.).
2) Decide which sizes are realistically TRY-ON-ABLE for this model.
   - Slightly tight or slightly loose is OK for try-on.
   - If a size would be physically impossible (for example, model is effectively XXL
     and size XS could not close at all or vice versa), mark that size as SKIPPED.
3) Prefer natural, realistic fit decisions over extreme distortion.

Return JSON ONLY (no commentary) in this shape:

{{
  "base_size": "XS|S|M|L|XL|XXL|null",
  "try_on_sizes": ["sizes from AVAILABLE_SIZES that are reasonable to render"],
  "skipped_sizes": ["sizes from AVAILABLE_SIZES that are unrealistic"],
  "reason": "short, one liner for each size"
}}

Rules:
- The union of try_on_sizes and skipped_sizes must cover ONLY values from AVAILABLE_SIZES.
- If you are unsure, err on the side of INCLUDING a size in try_on_sizes.
- If the model appears larger than the smallest sizes (e.g., effectively XXL vs XS),
  you MAY put that size into skipped_sizes.
- Output must be valid JSON, not wrapped in backticks.
""".strip()

def select_tryon_sizes(
    body_measurements_json: Dict[str, Any],
    product_info_text: str,
    sizes: List[str],
) -> Dict[str, Any]:
    """
    Use Gemini 2.5 Flash (text) to choose which sizes to actually try on.
    """
    if not product_info_text:
        return {
            "try_on_sizes": sizes,
            "base_size": None,
            "reason": "No product info provided; all sizes used."
        }

    client = get_flash_client()
    body_json_str = json.dumps(body_measurements_json)
    
    prompt = SIZE_SELECTION_PROMPT.format(
        body_measurements_json=body_json_str,
        product_info_text=product_info_text[:4000],
        available_sizes=", ".join(sizes),
    )

    response = client.models.generate_content(
        model=ANALYSIS_MODEL,
        contents=[prompt],
        config=GenerateContentConfig(
            temperature=0.1,
            response_modalities=[Modality.TEXT],
        ),
    )

    text = _extract_text(response)
    text = _strip_md_fence(text)

    try:
        data = json.loads(text)
        # Normalize keys if needed, though prompt instructions are strict.
        return data
    except json.JSONDecodeError:
        # Fallback
        return {
            "try_on_sizes": sizes,
            "base_size": None,
            "reason": "Could not parse size selection JSON; using all sizes."
        }

# ====================================================
# 3) VTO GENERATION
# ====================================================

# ====================================================
# 3) GENERATIVE VTO (Gemini 3 Image Gen)
# ====================================================

# Prompt Strategy:
# We will use a generative approach:
# 1. Describe the garment in detail (if not already provided).
# 2. Prompt Gemini to generate a photo of the Person wearing the Garment.

def generate_garment_description(
    garment_bytes: bytes,
    garment_mime: str = "image/png"
) -> str:
    """
    Generate a visual description of the garment to help the generation prompt.
    """
    try:
        client = get_global_client()
        prompt = "Describe this garment in high visual detail for an image generator prompt. Include color, fabric texture, sleeve style, neckline, fit, and any patterns. Be concise."
        
        response = client.models.generate_content(
            model=ANALYSIS_MODEL,
            contents=[
                Part.from_bytes(data=garment_bytes, mime_type=garment_mime),
                prompt
            ],
             config=GenerateContentConfig(
                temperature=0.3,
                response_modalities=[Modality.TEXT],
            ),
        )
        return _extract_text(response)
    except Exception as e:
        print(f"Garment description failed: {e}")
        return "A stylish fashion garment."

def generate_tryon(
    person_bytes: bytes,
    outfit_list: List[bytes],
    sizeguide_bytes: bytes, # unused in gen mode but kept for signature
    body_measurements_json: Dict[str, Any],
    target_size: str,
    outfit_type: str,
    product_info_text: str = "",
    specific_instructions: str = "",
    person_mime: str = "image/png",
    outfit_mime: str = "image/png",
    size_mime: str = "image/png",
    item_measurements: Optional[str] = None,
) -> bytes:
    """
    Generate a virtual try-on using Gemini 3 Image Generation (Prompting).
    """
    import time
    
    # 1. Get Garment Description dynamically if product info is sparse, otherwise use product info
    if not product_info_text or len(product_info_text.strip()) < 5:
        descriptions = []
        for idx, out_bytes in enumerate(outfit_list):
            desc = generate_garment_description(out_bytes, outfit_mime)
            descriptions.append(desc)
        garment_desc = " and ".join(descriptions) if descriptions else "the fashion garments shown in the images"
    else:
        garment_desc = "the fashion garments shown in the reference images described in PRODUCT INFO"
    
    # 2. Construct Prompt
    measurements_injection = ""
    if item_measurements:
        measurements_injection = f"\n    - ITEM PHYSICAL MEASUREMENTS / DIMENSIONS: {item_measurements}. The generated product (especially if it is an accessory, bag, or purse) must be rendered on/with the person in absolute proportion to these physical dimensions relative to the person's height, body scale, and hand/shoulder size. Do not shrink or oversize it."

    prompt = f"""
    Render a high-quality, professional, and photorealistic catalog studio lookbook shot of a model wearing or holding the product shown in the reference images.
    The final image must show the model from the first image styled in the garments, maintaining an anatomically proportional and realistic scale.

    PRODUCT VISUAL DETAILS:
    {garment_desc}

    PRODUCT INFO:
    {product_info_text}

    INSTRUCTIONS:
    - SENSOR & SPATIAL ALIGNMENT: The head and face must perfectly match the identity, features, complexion, and hair of the person in the first image.
    - PROPORTIONS & SCALE: The scale of the head and body must be anatomically correct and proportional. If the first image is a close-up or headshot, the model in the final generation must be zoomed out naturally to show the complete styled garment, with their head scaled down proportionally to match a realistic human body anatomy and silhouette. Absolutely NO giant, enlarged, or disproportionately huge heads.
    - Match the natural lighting, skin tone representation, and pose characteristics of the model in the first image, adapted gracefully to suit the styled product's crop.
    - Render the model styled in the garments or holding the accessories shown.{measurements_injection}
    - Ensure the garment's color, pattern, texture, and details match the reference images and the PRODUCT VISUAL DETAILS above exactly.
    - The garment fit, silhouette, and drape must follow the reference images and the PRODUCT VISUAL DETAILS exactly (e.g., loose drape, shift fit, structured, fitted, layered, or flared). If the garment is loose-fitting or a shift dress, it must hang loosely, drape straight down, and billow away from the model's body outline without contouring to the waist or faking a cinched waistline.
    - Do NOT add any imaginary waist seams, belts, cinches, or design alterations that are not present in the reference garment. Keep the fit and drape completely true to the design of the item.
    {specific_instructions}
    - If a belt is shown, wear it on the waist over the pants.
    - The lighting and background should match the original reference photo's environment.
    - Do not introduce extra limbs, accessories, layers, or design hallucinations.
    - Output a realistic, high-fashion, and perfectly proportioned studio catalog shot.
    """

    person_part = Part.from_bytes(data=person_bytes, mime_type=person_mime)
    
    contents = [
        person_part,
    ]
    
    for out_bytes in outfit_list:
        contents.append(Part.from_bytes(data=out_bytes, mime_type=outfit_mime))
        
    contents.append(Part.from_text(text=prompt))

    client = get_global_client() # Preview models are global
    t0 = time.time()
    
    print(f"Starting Generative VTO with {VTO_MODEL_PREVIEW}...")
    
    try:
        response = client.models.generate_content(
            model=VTO_MODEL_PREVIEW,
            contents=contents,
            config=GenerateContentConfig(
                temperature=0.5,
                response_modalities=[Modality.IMAGE],
                image_config=ImageConfig(
                    aspect_ratio="3:4"
                )
            ),
        )
        print(f"Generative VTO success in {time.time() - t0:.2f}s")
        return _extract_image_bytes(response)
        
    except Exception as e:
        print(f"Generative VTO failed: {e}")
        raise e



# ====================================================
# HELPERS
# ====================================================
def _extract_text(response) -> str:
    """Return concatenated text from a Gemini response."""
    texts = []
    if response.candidates:
        for cand in response.candidates:
            if cand.content and cand.content.parts:
                for part in cand.content.parts:
                    if part.text:
                        texts.append(part.text)
    
    if not texts and hasattr(response, "text") and response.text:
        return response.text
        
    if not texts:
        # In a real app we might want to log this or handle more gracefully
        # but for now raising error is appropriate if we expected text.
        # However, for 2.5 flash we definitely expect text.
        return "" 
    return "\n".join(texts).strip()

def _strip_md_fence(text: str) -> str:
    """Strip ``` or ```json fences if Gemini returns markdown-formatted JSON."""
    t = text.strip()
    if t.startswith("```"):
        lines = t.splitlines()
        # drop first line (``` or ```json)
        lines = lines[1:]
        # drop last fence if present
        if lines and lines[-1].strip().startswith("```"):
            lines = lines[:-1]
        return "\n".join(lines).strip()
    return t

def _extract_image_bytes(response) -> bytes:
    """Return first inline_data image bytes or as_image() bytes from a Gemini response."""
    if response.candidates:
        for cand in response.candidates:
            if cand.content and cand.content.parts:
                for part in cand.content.parts:
                    try:
                        image_obj = part.as_image()
                        if image_obj:
                            import io
                            buffer = io.BytesIO()
                            image_obj.save(buffer, format="JPEG")
                            return buffer.getvalue()
                    except Exception:
                        pass
                        
                    if part.inline_data and part.inline_data.data:
                        return part.inline_data.data
    raise RuntimeError("No image inline_data found in Gemini response")
