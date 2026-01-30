from fastapi import APIRouter, BackgroundTasks, UploadFile, File, Form
import time
import base64
from services.catalog_service import get_all_products, update_product, Product, add_batch_model, get_batch_models, remove_batch_model, set_batch_model_analysis
from services.enrichment_service import process_product_batch
from services import vto_service
import base64

router = APIRouter()

@router.get("/models")
def list_models():
    """List all active batch models."""
    models = get_batch_models()
    # Return list with base64 images for frontend display
    result = []
    for mid, m in models.items():
        b64 = base64.b64encode(m["image"]).decode("utf-8")
        result.append({
            "id": mid,
            "url": f"data:{m['mime']};base64,{b64}",
            "has_analysis": m["analysis"] is not None
        })
    return result

@router.post("/models")
async def add_model(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    """Add a new batch model."""
    contents = await file.read()
    model_id = add_batch_model(contents, file.content_type)
    
    # Analyze in background to keep upload fast
    background_tasks.add_task(analyze_model_bg, model_id, contents, file.content_type)
    
    return {"status": "ok", "id": model_id, "message": "Analyzing in background..."}

def analyze_model_bg(model_id: str, contents: bytes, mime_type: str):
    try:
        print(f"[{model_id}] Starting background analysis...")
        analysis = vto_service.analyze_body_with_flash(contents, mime_type)
        set_batch_model_analysis(model_id, analysis)
        print(f"[{model_id}] Background analysis complete.")
    except Exception as e:
        print(f"[{model_id}] Background analysis failed: {e}")

@router.delete("/models/{model_id}")
def delete_model(model_id: str):
    remove_batch_model(model_id)
    return {"status": "ok"}


@router.get("/products")
def list_products():
    return get_all_products()

@router.post("/products")
async def create_product(
    file: UploadFile = File(...), 
    name: str = Form(...), 
    description: str = Form(...),
    sku: str = Form(...)
):
    """
    Upload a single product for the demo.
    """
    # In a real app, upload to GCS. Here we'll read bytes and store base64 for demo simplicity (mock url).
    contents = await file.read()
    # Mock URL - in real app this is a GCS link
    # We will just use a placeholder or data URI if small enough, but let's stick to a mock GCS url pattern/placeholder
    # actually, for the frontend to render it, we need real data.
    # Let's return a data URI for the frontend to render immediately.
    encoded = base64.b64encode(contents).decode("utf-8")
    data_uri = f"data:{file.content_type};base64,{encoded}"
    
    new_product = Product(
        id=str(int(time.time())),
        sku=sku,
        name=name,
        description=description,
        image_url=data_uri, # Storing Data URI for local demo rendering
        tags=[],
        debug_info=["[Init] Product created."],
        status="pending"
    )
    products = get_all_products()
    products.append(new_product)
    return new_product

@router.post("/enrich/{product_id}")
async def enrich_single_product(product_id: str, background_tasks: BackgroundTasks):
    """
    Trigger pipeline for one product.
    """
    print(f"Received enrich request for {product_id}")
    update_product(product_id, {"status": "processing"})
    background_tasks.add_task(process_single_product_task, product_id)
    return {"status": "started"}

def process_single_product_task(product_id: str):
    log_file = "/tmp/backend_debug.log"
    with open(log_file, "a") as f:
        f.write(f"Task started for {product_id}\n")
    try:
        # Re-using the import from services (need to move logic or import it)
        from services.enrichment_service import process_product_batch
        # Find product
        products = get_all_products()
        target = [p for p in products if p.id == product_id]
        if target:
            with open(log_file, "a") as f:
                f.write(f"Found product {product_id}, starting batch...\n")
            process_product_batch(target)
        else:
            with open(log_file, "a") as f:
                f.write(f"Product {product_id} NOT FOUND\n")
            print(f"Product {product_id} NOT FOUND in {len(products)} products")
    except Exception as e:
        with open(log_file, "a") as f:
            f.write(f"CRITICAL ERROR: {e}\n")
            import traceback
            traceback.print_exc(file=f)
        print(f"CRITICAL ERROR in background task: {e}")
        import traceback
        traceback.print_exc()

@router.post("/generate-description")
async def generate_description_endpoint(file: UploadFile = File(...)):
    """
    Generate a description for an uploaded image using Gemini.
    """
    from services.enrichment_service import generate_description_from_image
    
    contents = await file.read()
    # We need to pass bytes to the service
    description = await generate_description_from_image(contents, file.content_type)
    return {"description": description}

    description = await generate_description_from_image(contents, file.content_type)
    return {"description": description}

@router.get("/export/csv")
def export_csv():
    from services.catalog_service import generate_csv_export
    from fastapi.responses import PlainTextResponse
    csv_content = generate_csv_export()
    return PlainTextResponse(content=csv_content, media_type="text/csv")

@router.put("/products/{product_id}")
async def edit_product(product_id: str, 
                       name: str = Form(...), 
                       description: str = Form(...),
                       sku: str = Form(...)
):
    update_product(product_id, {
        "name": name,
        "description": description,
        "sku": sku
    })
    return {"status": "ok"}
    return {"status": "ok"}

@router.post("/products/{product_id}/video")
async def generate_video_for_product(product_id: str, background_tasks: BackgroundTasks, payload: dict = None):
    """
    Generate video for a specific VTO result.
    Payload: { "vto_url": "..." } or index.
    """
    vto_url = payload.get("vto_url") if payload else None
    
    # Background task
    background_tasks.add_task(generate_video_task, product_id, vto_url)
    return {"status": "started", "message": "Video generation started in background."}

def generate_video_task(product_id: str, vto_url: str):
    from services.catalog_service import get_all_products, update_product
    import base64
    from services.vto_service import get_us_central_client
    from google.genai import types
    import time
    
    products = get_all_products()
    product = next((p for p in products if p.id == product_id), None)
    if not product:
        print(f"Product {product_id} not found for video gen.")
        return

    # Log start
    new_logs = product.debug_info + [f"[{time.strftime('%H:%M:%S')}] Starting Manual Video Gen..."]
    update_product(product_id, {"debug_info": new_logs})
    
    try:
        # --- 1. Detect Vertical ---
        # We look for "vertical:fashion", "vertical:beauty", etc. in tags
        vertical = "fashion" # Default
        for tag in product.tags:
            if tag.startswith("vertical:"):
                vertical = tag.split(":")[1].lower()
                break
        
        new_logs.append(f"[{time.strftime('%H:%M:%S')}] Detected Vertical for Video: {vertical}")

        # --- 2. Determine Image Source ---
        # If user explicitly clicked a VTO result (vto_url passed), use it.
        # Otherwise, pick best available image based on vertical.
        
        target_url = vto_url
        
        if not target_url:
            if vertical == "fashion":
                # Fashion prefers VTO
                if product.vto_results:
                    target_url = product.vto_results[0]["vto_url"]
                else:
                    target_url = product.generated_image_url or product.image_url
            else:
                # Beauty/Furniture prefer Scene or Original (VTO usually empty)
                target_url = product.generated_image_url or product.image_url

        if not target_url:
            raise ValueError("No image available for video generation.")
            
        new_logs.append(f"[{time.strftime('%H:%M:%S')}] Using Image Source: {target_url[:30]}...")
        update_product(product_id, {"debug_info": new_logs})

        # Decode Image
        mime_type = "image/png" # Default fallback
        img_bytes = None
        
        if "base64," in target_url:
            header, b64_data = target_url.split("base64,", 1)
            img_bytes = base64.b64decode(b64_data)
            # Extract mime from "data:image/jpeg;"
            if "data:" in header and ";" in header:
                mime_type = header.split("data:")[1].split(";")[0]
        else:
            # Check if it's a mock URL or actual URL. 
            # For this demo, we mostly use data URIs. If distinct URL, we'd need to fetch it.
            # Assuming data URI for now as per current limitation.
             raise ValueError("Target URL must be a data URI for this demo.")

        # --- 3. Construct Prompt per Vertical ---
        video_prompt = ""
        if vertical == "fashion":
            video_prompt = "Cinematic vertical video (9:16). The subject walks confidently in frame, performs a smooth turn or twirl to showcase the outfit from all angles, and poses. High fashion, detailed textures, natural movement."
        elif vertical == "furniture":
            video_prompt = "Cinematic vertical video (9:16). Smooth 360 degree orbital camera movement around the furniture piece. Studio lighting, high resolution, detailed textures, 4k, photorealistic, slow motion."
        elif vertical == "beauty":
            video_prompt = "Cinematic vertical video (9:16). Close up, smooth 360 degree orbital camera rotation around the beauty product. Glamour lighting, macro details, high resolution, 4k, photorealistic."
        else:
             # Generics
            video_prompt = "Cinematic vertical video (9:16). Smooth 360 degree camera movement showcasing the product. High resolution, professional lighting."

        new_logs.append(f"[{time.strftime('%H:%M:%S')}] Using Prompt: {video_prompt}")
        update_product(product_id, {"debug_info": new_logs})

        # --- 4. Call Veo API ---
        video_client = get_us_central_client()
        
        video_source = types.GenerateVideosSource(
            prompt=video_prompt,
            image=types.Image(image_bytes=img_bytes, mime_type=mime_type)
        )
        
        video_config = types.GenerateVideosConfig(
            aspect_ratio="9:16",
            number_of_videos=1,
            duration_seconds=4,
            person_generation="allow_all",
            generate_audio=False,
            resolution="720p",
            seed=0,
        )

        vid_operation = video_client.models.generate_videos(
            model="veo-3.1-fast-generate-001",
            source=video_source,
            config=video_config
        )
        
        # Log that operation is pending
        new_logs.append(f"[{time.strftime('%H:%M:%S')}] Request Sent. Waiting for video generation...")
        update_product(product_id, {"debug_info": new_logs})
        
        # Block and wait for result (safe in background task)
        import google.auth
        from google.auth.transport.requests import Request as AuthRequest
        import requests
        import json

        operation_name = vid_operation.name
        # print(f"Operation Name: {operation_name}")
        
        credentials, project_id = google.auth.default()
        if not credentials.valid:
            credentials.refresh(AuthRequest())
            
        # Poll loop construction
        location = "us-central1"
        model_id_api = "veo-3.1-fast-generate-001" 
        poll_endpoint = f"https://{location}-aiplatform.googleapis.com/v1/projects/{project_id}/locations/{location}/publishers/google/models/{model_id_api}:fetchPredictOperation"
        
        start_time = time.time()
        timeout = 600 # 10 minutes
        
        vid_response_data = None
        
        while time.time() - start_time < timeout:
             new_logs.append(f"[{time.strftime('%H:%M:%S')}] Polling Veo Status...")
             update_product(product_id, {"debug_info": new_logs})
             
             headers = {"Authorization": f"Bearer {credentials.token}"}
             resp = requests.post(poll_endpoint, headers=headers, json={"operationName": operation_name})
             
             if not resp.ok:
                 print(f"Polling failed: {resp.text}")
                 time.sleep(5)
                 continue
                 
             op_data = resp.json()
             if op_data.get("done"):
                 vid_response_data = op_data
                 break
                 
             time.sleep(5)
             
        if not vid_response_data:
             raise TimeoutError("Video generation timed out.")

        video_url_res = None
        response_body = vid_response_data.get("response", {})
        
        videos = response_body.get("videos", []) or response_body.get("generatedVideos", []) or response_body.get("predictions", [])
        
        if videos:
            vid_obj = videos[0]
            # Handle URI - likely GCS URI
            if "uri" in vid_obj:
                 video_url_res = vid_obj["uri"]
            elif "video" in vid_obj and "uri" in vid_obj["video"]:
                 video_url_res = vid_obj["video"]["uri"]
            elif "gcsUri" in vid_obj:
                 video_url_res = vid_obj["gcsUri"]
            elif "videoGcsUri" in vid_obj:
                 video_url_res = vid_obj["videoGcsUri"]
            # Handle Inline Bytes?
            elif "video_bytes" in vid_obj:
                 vid_base64 = base64.b64encode(vid_obj["video_bytes"]).decode('utf-8')
                 video_url_res = f"data:video/mp4;base64,{vid_base64}"
            elif "bytesBase64Encoded" in vid_obj:
                 video_url_res = f"data:video/mp4;base64,{vid_obj['bytesBase64Encoded']}"
            elif "inlineData" in vid_obj:
                 video_url_res = f"data:video/mp4;base64,{vid_obj['inlineData'].get('data')}"
                 
        # Fallback 
        if not video_url_res and "candidates" in response_body:
             part = response_body["candidates"][0]["content"]["parts"][0]
             if "file_data" in part:
                 video_url_res = part["file_data"]["file_uri"]
        
        if video_url_res:
            new_logs = product.debug_info + [f"[{time.strftime('%H:%M:%S')}] Video Gen Success!"]
            update_product(product_id, {
                "video_url": video_url_res,
                "debug_info": new_logs
            })
        else:
            raise RuntimeError("No video content returned.")

    except Exception as e:
        print(f"Video Gen Failed: {e}")
        new_logs = product.debug_info + [f"[{time.strftime('%H:%M:%S')}] Video Gen Failed: {e}"]
        update_product(product_id, {"debug_info": new_logs})

