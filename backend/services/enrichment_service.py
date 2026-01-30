import os
import base64
import json
import re
from typing import List
from services.catalog_service import Product, update_product
from concurrent.futures import ThreadPoolExecutor
import vertexai
from vertexai.generative_models import GenerativeModel, Part, Image
from vertexai.preview.vision_models import ImageGenerationModel

# Initialize Vertex AI
PROJECT_ID = os.environ.get("GOOGLE_CLOUD_PROJECT", None)
LOCATION = os.environ.get("GOOGLE_CLOUD_REGION", "us-central1")

try:
    if PROJECT_ID:
        vertexai.init(project=PROJECT_ID, location=LOCATION)
    else:
        vertexai.init(location=LOCATION)
except Exception as e:
    print(f"Warning: Vertex AI init failed: {e}")

async def generate_description_from_image(image_bytes: bytes, mime_type: str) -> str:
    try:
        # Switch to global for Preview models
        vertexai.init(project=PROJECT_ID, location="global")
        
        model = GenerativeModel("gemini-3-flash-preview")
        image_part = Part.from_data(data=image_bytes, mime_type=mime_type)
        
        prompt = "Describe this product for a retail catalog. Be concise, focusing on visual details like color, material, and style. Max 2 sentences."
        
        response = model.generate_content([prompt, image_part])
        
        # Restore default location
        vertexai.init(project=PROJECT_ID, location=LOCATION)
        
        return response.text
    except Exception as e:
        # Ensure we restore location even on error
        vertexai.init(project=PROJECT_ID, location=LOCATION)
        print(f"Description generation failed: {e}")
        return f"Error: {str(e)}"

import time

def process_product_batch(products: List[Product]):
    """
    Performs batch enrichment using Gemini 2.0 Flash (Metadata) and Pro Image (Media).
    Auto-detects vertical (Fashion, Beauty, Furniture) and applies appropriate workflow.
    """
    print("Starting batch processing with Multi-Vertical support...")
    
    # Switch to global for Preview models (Flash/Pro-Image often global)
    vertexai.init(project=PROJECT_ID, location="global")
    
    with open("/tmp/backend_debug.log", "a") as f:
        f.write("Entered process_product_batch v2\n")

    try:
        # We will use Gemini 2.0 Flash for metadata (fast, smart)
        # Note: enrichment_service uses vertexai SDK. 
        # router/background use google.genai SDK. They invoke their own clients.
        model = GenerativeModel("gemini-2.0-flash-exp") 

        from services import router_service, background_service
        from config import schema_loader

        def log_step(pid: str, msg: str):
             print(f"[{pid}] {msg}")
             try:
                 from services.catalog_service import get_all_products
                 products = get_all_products()
                 target = next((p for p in products if p.id == pid), None)
                 if target:
                     new_logs = target.debug_info + [f"[{time.strftime('%H:%M:%S')}] {msg}"]
                     update_product(pid, {"debug_info": new_logs})
             except Exception as e:
                 print(f"LOG_STEP ERROR: {e}")
                 pass

        for product in products:
            if product.status == "completed":
                continue
                
            log_step(product.id, f"Pipeline Started for {product.sku}...")

            try:
                # --- 0. Prepare Image Data ---
                image_bytes = None
                mime_type = "image/png"
                if product.image_url.startswith("data:"):
                    try:
                        header, encoded = product.image_url.split(",", 1)
                        mime_type = header.split(":")[1].split(";")[0]
                        image_bytes = base64.b64decode(encoded)
                    except Exception as img_err:
                        log_step(product.id, f"Error parsing image data: {img_err}")
                        continue
                else:
                    log_step(product.id, "Skipping: Only data URIs supported for now")
                    continue

                # --- 1. Detect Vertical ---
                log_step(product.id, "Detecting Vertical...")
                vertical = router_service.detect_vertical(image_bytes, mime_type)
                log_step(product.id, f"Detected Vertical: {vertical.upper()}")

                # --- 2. Load Dynamic Schema ---
                prompt_text = schema_loader.get_vertical_prompt(vertical)
                if not prompt_text:
                    prompt_text = "Analyze this product." # Fallback

                full_prompt = f"""
                Analyze this product: {product.name}
                Description: {product.description}
                
                {prompt_text}
                """

                # --- 3. Define Tasks ---

                # TASK A: Metadata Generation
                generation_config = {"response_mime_type": "application/json"}
                parts = [full_prompt, Part.from_data(data=image_bytes, mime_type=mime_type)]
                
                def generate_metadata():
                    return model.generate_content(parts, generation_config=generation_config)

                # TASK B: Media Generation (VTO or Background)
                def run_media_task():
                    if vertical == "fashion":
                        # --- FASHION: VTO Workflow ---
                        log_step(product.id, "Running VTO Workflow...")
                        # (Keep existing VTO logic)
                        from services.catalog_service import get_batch_models, set_batch_model_analysis
                        from services import vto_service
                        
                        models = get_batch_models()
                        results = [] 
                        
                        if not models:
                            return []

                        dummy_bytes = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=")
                        target_size = "M"

                        for mid, m_data in models.items():
                             try:
                                # Analyze if missing
                                model_analysis = m_data.get("analysis")
                                if not model_analysis:
                                     log_step(product.id, f"Analyzing body for model {mid[:6]}...")
                                     model_analysis = vto_service.analyze_body_with_flash(
                                         m_data["image"], 
                                         m_data["mime"]
                                     )
                                     set_batch_model_analysis(mid, model_analysis)
                                
                                # Call VTO
                                vto_img_bytes = vto_service.generate_tryon(
                                    person_bytes=m_data["image"],
                                    outfit_bytes=image_bytes, # The product
                                    sizeguide_bytes=dummy_bytes, 
                                    body_measurements_json=model_analysis,
                                    target_size=target_size,
                                    outfit_type="Dress", 
                                    product_info_text=product.description or "",
                                    person_mime=m_data["mime"],
                                    outfit_mime=mime_type,
                                    size_mime="image/png"
                                )
                                
                                b64_vto = base64.b64encode(vto_img_bytes).decode('utf-8')
                                vto_url = f"data:image/png;base64,{b64_vto}"
                                
                                b64_model = base64.b64encode(m_data["image"]).decode('utf-8')
                                model_url = f"data:{m_data['mime']};base64,{b64_model}"

                                results.append({
                                    "model_id": mid,
                                    "model_url": model_url,
                                    "vto_url": vto_url
                                })

                             except Exception as e:
                                 log_step(product.id, f"VTO Model {mid[:6]} Failed: {e}")

                        return results
                    
                    else:
                        # --- OTHERS: Background Generation ---
                        log_step(product.id, f"Running Background Gen for {vertical}...")
                        try:
                            bg_bytes = background_service.generate_scene(
                                image_bytes=image_bytes,
                                mime_type=mime_type,
                                vertical=vertical,
                                metadata={"brand": product.name} # Minimal data for now, pure visual
                                # Ideally we pass the extracted metadata, but parallel exec makes that hard.
                                # For phase 1, we use basic product info for the prompt context.
                            )
                            b64_bg = base64.b64encode(bg_bytes).decode('utf-8')
                            return f"data:image/jpeg;base64,{b64_bg}"
                        except Exception as e:
                            log_step(product.id, f"Background Gen Failed: {e}")
                            return None


                # --- 4. Parallel Execution ---
                log_step(product.id, "Submitting Parallel Tasks...")
                vto_results = []
                generated_image = product.image_url # Default to original if no gen works

                try:
                    with ThreadPoolExecutor(max_workers=2) as executor:
                        future_meta = executor.submit(generate_metadata)
                        future_media = executor.submit(run_media_task)
                        
                        # A. Metadata Result
                        try:
                            response = future_meta.result(timeout=30)
                            log_step(product.id, "Metadata Gen finished.")
                            
                            metadata_text = response.text
                            extracted_metadata = {}
                            try:
                                clean_text = metadata_text.strip()
                                if clean_text.startswith("```json"):
                                    clean_text = clean_text[7:]
                                if clean_text.endswith("```"):
                                    clean_text = clean_text[:-3]
                                extracted_metadata = json.loads(clean_text)
                            except json.JSONDecodeError:
                                extracted_metadata = {"error": "Failed to parse metadata"}

                            # Update Tags
                            new_tags = product.tags + ["enriched", f"vertical:{vertical}"]
                            for key, val in extracted_metadata.items():
                                if val and val != "N/A":
                                    if isinstance(val, list):
                                        for v in val: new_tags.append(f"{key}: {v}")
                                    else:
                                        new_tags.append(f"{key}: {val}")

                            update_product(product.id, {
                                "tags": new_tags,
                                "metadata": extracted_metadata,
                                "status": "processing"
                            })
                            
                        except Exception as meta_err:
                             log_step(product.id, f"Metadata Task Failed: {meta_err}")

                        # B. Media Result
                        try:
                            media_result = future_media.result(timeout=120)
                            log_step(product.id, "Media Gen finished.")
                            
                            if vertical == "fashion":
                                vto_results = media_result
                            else:
                                if media_result: # It returns a string URL/Base64
                                    generated_image = media_result
                                    
                        except Exception as media_err:
                            log_step(product.id, f"Media Task Failed: {media_err}")

                except Exception as exc:
                    log_step(product.id, f"Parallel Execution Failed: {exc}")

                # Final Save
                update_product(product.id, {
                    "generated_image_url": generated_image, 
                    "vto_results": vto_results, 
                    "status": "completed"
                })
                log_step(product.id, f"Finished {product.sku}")
                
            except Exception as e:
                log_step(product.id, f"Error processing {product.sku}: {e}")
                update_product(product.id, {"status": "failed"})

    finally:
        vertexai.init(project=PROJECT_ID, location=LOCATION)

