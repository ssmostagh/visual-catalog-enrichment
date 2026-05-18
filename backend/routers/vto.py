from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import List, Optional
import json
import base64
from pydantic import BaseModel
from services import vto_service

router = APIRouter()

class SizeRecommendationRequest(BaseModel):
    body_measurements: dict
    product_info: str
    available_sizes: List[str]

@router.post("/analyze-body")
async def analyze_body(
    person_image: UploadFile = File(...)
):
    """
    Analyze body measurements from a uploaded image using Gemini 2.5 Flash.
    """
    try:
        content = await person_image.read()
        analysis = vto_service.analyze_body_with_flash(
            person_bytes=content,
            person_mime=person_image.content_type or "image/png"
        )
        return analysis
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/recommend-size")
async def recommend_size(request: SizeRecommendationRequest):
    """
    Recommend size based on body measurements and product info.
    """
    try:
        result = vto_service.select_tryon_sizes(
            body_measurements_json=request.body_measurements,
            product_info_text=request.product_info,
            sizes=request.available_sizes
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/try-on")
async def virtual_try_on(
    person_image: UploadFile = File(...),
    garment_images: List[UploadFile] = File(...),
    size_guide_image: Optional[UploadFile] = File(None),
    body_measurements: Optional[str] = Form("{}"), # JSON string
    target_size: Optional[str] = Form("M"),
    outfit_type: Optional[str] = Form("Dress"),
    product_info: Optional[str] = Form(""),
    item_measurements: Optional[str] = Form(None)
):
    """
    Generate a virtual try-on image.
    """
    try:
        person_bytes = await person_image.read()
        
        garments_bytes = []
        for g in garment_images:
             garments_bytes.append(await g.read())
             
        sizeguide_bytes = await size_guide_image.read() if size_guide_image else b""
        
        try:
            body_meas = json.loads(body_measurements) if body_measurements else {}
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="Invalid JSON for body_measurements")

        result_bytes = vto_service.generate_tryon(
            person_bytes=person_bytes,
            outfit_list=garments_bytes,
            sizeguide_bytes=sizeguide_bytes,
            body_measurements_json=body_meas,
            target_size=target_size,
            outfit_type=outfit_type,
            product_info_text=product_info,
            person_mime=person_image.content_type or "image/png",
            outfit_mime="image/png", # default for list, can be refined if we track each
            size_mime=size_guide_image.content_type if size_guide_image else "image/png",
            item_measurements=item_measurements
        )
        
        # Return base64 encoded string or raw bytes? 
        # Usually APIs return JSON with base64 or blob. 
        # Notebook returns base64 string "data:image/png;base64,...", let's replicate that simply or just return raw.
        # Returning a JSON with base64 is safer for this demo structure often.
        
        b64_img = base64.b64encode(result_bytes).decode('utf-8')
        mime_type = "image/png" # Gemini usually returns png
        
        return {
            "image": f"data:{mime_type};base64,{b64_img}"
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
