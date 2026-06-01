import os
import base64
import time
from typing import Optional, List, Tuple
from google.genai.types import GenerateContentConfig, Modality, Part, ImageConfig
from services.fabrication_service import get_client, analyze_product_features, _extract_image_bytes

ACCESSORIZATION_MODEL = "gemini-3.1-flash-image-preview"

def generate_accessorization(
    product_bytes: bytes,
    accessories: List[Tuple[bytes, str]], # List of (accessory_bytes, accessory_mime)
    feedback: Optional[str] = None,
    product_mime: str = "image/png",
    bag_measurements: Optional[str] = None
) -> bytes:
    """
    Generates a high-quality, photorealistic image of the base product with the accessory attached.
    """
    # 1. Dynamically Extract Target Product Structural Geometry & Brand
    features = analyze_product_features(product_bytes, product_mime)
    p_type = features.get("product_type", "handbag").lower()
    brand = features.get("brand") or features.get("identifiable_text_logo") or ""
    product_description = features.get("description") or (f"{brand.upper()} {p_type}".strip() if brand else p_type)

    brand_label = brand.upper() if brand else "the"
    product_label = f"{brand_label} {p_type}" if brand else f"the {p_type}"

    # 2. Assemble Custom Dynamic Brand & Structural Protection Prompt Blueprint
    base_product_section = f"""[BASE PRODUCT]
- Base Product: {product_description}
- Reference Image: Image 1 (first upload)"""
    
    if bag_measurements and bag_measurements.strip():
        base_product_section += f"\n- Physical Measurements: {bag_measurements.strip()}\n  (CRITICAL: The generated base product must be rendered in perfect proportion to these physical dimensions, and all accessories must be dynamically scaled relative to these measurements.)"

    prompt = f"""[TASK]
Add multiple accessories to the base {p_type} while maintaining 100% product fidelity of the original item.

{base_product_section}
"""

    # Dynamically output accessory definitions
    for i, (acc_bytes, acc_mime) in enumerate(accessories):
        ref_img_num = i + 2
        if p_type == "furniture":
            prompt += f"""
[ACCESSORY {i+1}: PILLOW / THROW (Reference Image: Image {ref_img_num})]
- Accessory Type: Cushion, pillow, or throw blanket as shown in Image {ref_img_num}
- Attachment Area: Positioned naturally and elegantly on the seating surface or armrest/backrest of the furniture.
- Styling Instructions: 
  - Upright cushions/pillows MUST sit naturally against the backrest or armrest.
  - Draped throw blankets MUST show soft, realistic folds with accurate material texture.
  - Absolutely no metal clips, keyrings, or hanging leather loops should be generated.
"""
        else:
            if i == 0:
                prompt += f"""
[ACCESSORY 1: THE WRAPPED ITEM (Reference Image: Image {ref_img_num})]
- Accessory Type: Silk scarf, ribbon, leather wrap, or charm shown in Image {ref_img_num}
- Attachment Area: Wrapped securely around the top handle or shoulder strap of the bag.
- Styling Instructions: Tight, neat spiral wraps around the arch. End with a clean knot at the right base with short, elegant hanging tails that do not hang lower than 1/3 of the bag's height.
  (Note: If this accessory is actually a hanging charm instead of a wrap, please apply the Accessory 2 hanging styling and proportion rule below instead.)
"""
            elif i == 1:
                prompt += f"""
[ACCESSORY 2: THE HANGING ITEM (Reference Image: Image {ref_img_num})]
- Accessory Type: Leather charm, tassel, keychain, or accessory shown in Image {ref_img_num}
- Attachment Area: Attached to the side metal hardware (D-ring/grommet) on the right side of the bag, hanging just below the handle base.
- STRICT PROPORTION RULE: Scale down this accessory significantly. The entire length of this hanging accessory must be small—it must stop exactly at the midway horizontal line of the bag (aligned with the bottom of the front flap). The bottom half of the bag must remain completely clear.
  (Note: If this accessory is actually a wrapped item instead of a charm, please apply the Accessory 1 wrapped styling above instead.)
"""
            else:
                prompt += f"""
[ACCESSORY {i+1}: ADDITIONAL ACCESSORY (Reference Image: Image {ref_img_num})]
- Accessory Type: Accessory shown in Image {ref_img_num}
- Placement & Styling: Elegant, realistic placement. Keep overall proportions delicate and perfectly scaled. Ensure no clipping or overlapping with other accessories.
"""

    # Build [FIDELITY & EXECUTION RULES] section
    if p_type == "furniture":
        prompt += f"""
[FIDELITY & EXECUTION RULES]
1. Do not distort, warp, or alter the shape, texture, color, or material of the [BASE PRODUCT]. The base furniture MUST preserve 100% structural fidelity.
2. Treat all accessories as separate, layered objects. They must not merge, bleed color, or clip into each other or the furniture.
3. The overall scale of the accessories must look realistic and delicate, not oversized or bulky.
"""
    else:
        prompt += f"""
[FIDELITY & EXECUTION RULES]
1. Do not distort, warp, or alter the shape, texture, color, or hardware of the [BASE PRODUCT] ({product_description}).
2. Treat all accessories as separate, layered objects. They must not merge or clip into each other.
3. The overall scale of the accessories must look realistic and delicate, not oversized or bulky.
4. Do NOT alter or hallucinate clasp styles, details, or metals. If a charm has a specific green loop or gold hook, render it with 100% identical visual fidelity as shown in its reference image.
5. Brand signatures, lettering, and embossing (e.g., COACH, GUCCI, if visible on the base product) must remain 100% pixel-perfect and completely untouched.
"""

    prompt += f"""
- The background should remain clean, minimal, and professionally lit (matching the original product shot).
- Output only the final generated image.
"""

    if feedback and feedback.strip():
        prompt += f"\n\nUSER ADJUSTMENT FEEDBACK FOR RE-GENERATION:\n{feedback.strip()}\nCRITICAL: You MUST strictly follow the above user adjustment feedback while preserving all other structural and branding constraints."

    # 3. Assemble multi-modal contents
    contents = [Part.from_bytes(data=product_bytes, mime_type=product_mime)]
    for acc_bytes, acc_mime in accessories:
        contents.append(Part.from_bytes(data=acc_bytes, mime_type=acc_mime))
    contents.append(Part.from_text(text=prompt))

    client = get_client()
    t0 = time.time()
    print(f"Starting Generative Accessorization for {p_type}...")
    
    try:
        response = client.models.generate_content(
            model=ACCESSORIZATION_MODEL,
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
        print(f"Generative Accessorization success in {time.time() - t0:.2f}s")
        return _extract_image_bytes(response)
        
    except Exception as e:
        print(f"Generative Accessorization failed: {e}")
        raise e
