import os
import json
import base64
from typing import List, Dict, Optional, Tuple, Any
from google import genai
from google.genai.types import GenerateContentConfig, Modality, Part
from pydantic import BaseModel

# ====================================================
# CONFIG
# ====================================================
# Default values can be overridden by env vars if needed, 
# but usually we rely on the client finding credentials/project context.
PROJECT_ID = os.getenv("GOOGLE_CLOUD_PROJECT", "consumer-genai-experiments")
ANALYSIS_LOCATION = os.getenv("GOOGLE_CLOUD_LOCATION", "us-central1")
VTO_LOCATION = os.getenv("VTO_LOCATION", "global")

ANALYSIS_MODEL = "gemini-2.5-flash"
VTO_MODEL = "gemini-3-pro-image-preview"

# Initialize clients lazily or globally? define a getter to be safe against missing env vars at import time
_client_flash: Optional[genai.Client] = None
_client_vto: Optional[genai.Client] = None

def get_flash_client() -> genai.Client:
    global _client_flash
    if _client_flash is None:
        _client_flash = genai.Client(
            vertexai=True,
            project=PROJECT_ID,
            location=ANALYSIS_LOCATION,
        )
    return _client_flash

def get_vto_client() -> genai.Client:
    global _client_vto
    if _client_vto is None:
        _client_vto = genai.Client(
            vertexai=True,
            project=PROJECT_ID,
            location=VTO_LOCATION,
        )
    return _client_vto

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
VTO_PROMPT_TEMPLATE = """
You are a fashion virtual try-on engine.

Inputs you receive:
1) PERSON_IMAGE (real person).
2) OUTFIT_IMAGE (product photo).
3) BRAND_SIZE_GUIDE_IMAGE (table with Size | Bust (in) | Waist (in) | Hip (in)).
4) TARGET_SIZE (size we want to generate: XS, S, M, L, XL, etc.).
5) OUTFIT_TYPE (dress, t-shirt, jeans, etc.).
6) ESTIMATED_BODY_MEASUREMENTS_JSON from a previous expert model:

{body_measurements_json}

7) PRODUCT_INFO_TEXT describing the garment's fabric, stretch, structure, drape,
   style, and how it is intended to fit (slim, relaxed, bodycon, oversized, etc.):

\"\"\"{product_info_text}\"\"\"

Your tasks:

1. Use ESTIMATED_BODY_MEASUREMENTS_JSON as the primary reference for the person's body:
   - Height
   - Bust/chest
   - Waist
   - Hips
   - Build (e.g., curvy, athletic)

2. Read the BRAND_SIZE_GUIDE_IMAGE very carefully.
   From the size chart, determine the person's best 'true size' based on the estimated measurements.

3. Also use PRODUCT_INFO_TEXT to understand:
   - How stretchy or rigid the fabric is.
   - How structured vs drapey the garment is.
   - Whether the design is meant to be bodycon, fitted, relaxed, oversized, etc.

4. For TARGET_SIZE:
   - If TARGET_SIZE is smaller than the best size → garment should look tight:
     • pulling across bust/waist/hips
     • tension lines and snug sleeves
   - If TARGET_SIZE matches the best size → garment should look perfect:
     • comfortable ease
     • no pulling, no excess fabric
   - If TARGET_SIZE is larger than the best size → garment should look loose:
     • extra ease and drape
     • slightly more relaxed, roomier shape

   Use PRODUCT_INFO_TEXT so that the tightness/looseness is realistic for this fabric and style.

5. Preserve:
   - Person’s face, skin tone, body shape, pose, background
   - Outfit color, pattern, fabric details

6. Strict rule:
   - Do NOT modify the person’s body proportions to force fit.
   - Only adjust the garment fit (tight/loose, wrinkles, drape).

Generate ONE highly realistic try-on image for the given TARGET_SIZE and OUTFIT_TYPE.

TARGET_SIZE: {target_size}
OUTFIT_TYPE: {outfit_type}
""".strip()

def generate_tryon(
    person_bytes: bytes,
    outfit_bytes: bytes,
    sizeguide_bytes: bytes,
    body_measurements_json: Dict[str, Any],
    target_size: str,
    outfit_type: str,
    product_info_text: str = "",
    person_mime: str = "image/png",
    outfit_mime: str = "image/png",
    size_mime: str = "image/png",
) -> bytes:
    """
    Generate a single virtual try-on for a specific size.
    """
    client = get_vto_client()
    body_json_str = json.dumps(body_measurements_json)
    
    prompt = VTO_PROMPT_TEMPLATE.format(
        target_size=target_size,
        outfit_type=outfit_type,
        body_measurements_json=body_json_str,
        product_info_text=product_info_text or "No extra product info provided.",
    )

    person_part = Part.from_bytes(data=person_bytes, mime_type=person_mime)
    outfit_part = Part.from_bytes(data=outfit_bytes, mime_type=outfit_mime)
    sizeguide_part = Part.from_bytes(data=sizeguide_bytes, mime_type=size_mime)

    contents = [
        person_part,
        outfit_part,
        sizeguide_part,
        prompt,
    ]

    response = client.models.generate_content(
        model=VTO_MODEL,
        contents=contents,
        config=GenerateContentConfig(
            temperature=0.5,
            response_modalities=[Modality.IMAGE],
        ),
    )

    return _extract_image_bytes(response)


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
    """Return first inline_data image bytes from a Gemini response."""
    if response.candidates:
        for cand in response.candidates:
            if cand.content and cand.content.parts:
                for part in cand.content.parts:
                    if part.inline_data and part.inline_data.data:
                        return part.inline_data.data
    raise RuntimeError("No image inline_data found in Gemini response")
