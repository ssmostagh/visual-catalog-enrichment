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
    Performs batch enrichment using Gemini 3.0 and Gemini 3.0 Image Preview.
    """
    print("Starting batch processing...")
    
    # Switch to global for Preview models
    vertexai.init(project=PROJECT_ID, location="global")
    
    with open("/tmp/backend_debug.log", "a") as f:
        f.write("Entered process_product_batch\n")

    try:
        # Initialize model with tools
        model = GenerativeModel("gemini-3-flash-preview")
        
        # Use Gemini 3 for background generation (via VTO service client)
        from services.vto_service import get_vto_client
        img_client = get_vto_client()
        img_model_name = "gemini-3-pro-image-preview"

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
                # --- 1. Generate Metadata (Gemini 3.0) ---
                log_step(product.id, "1. Calling Gemini 3.0 for Metadata...")
                t_start_gemini = time.time()
                prompt = f"""
                Analyze this product: {product.name}
                Description: {product.description}
                
                Extract the following metadata in JSON format. Use "N/A" (string) or empty list if unknown.
                
                - brand: Brand name if visible (string).
                - gender: "Men", "Women", "Unisex", "Kids", "N/A".
                - category: "Dress", "Top", "Bottom", "Outerwear", "Shoes", "Accessory", "N/A".
                - color: List of dominant colors (e.g. ["Red", "Black"]).
                - pattern: List of patterns (e.g. ["Solid", "Floral", "Striped", "Plaid", "Polka Dot"]).
                - material: List of inferred fabrics (e.g. ["Cotton", "Polyester"]).
                - style: List of styles (e.g. ["Casual", "Bohemian"]).
                - occasion: List of occasions (e.g. ["Summer", "Party"]).
                - neckline: "Crew", "V-Neck", "Collared", "Halter", "Strapless", "Turtleneck", "Scoop", "Boat Neck", "Square", "Sweetheart", "Off-Shoulder", "One-Shoulder", "Cowl", "Keyhole", "Mock Neck", "Plunge", "N/A".
                - sleeve_length: "Sleeveless", "Short Sleeve", "Long Sleeve", "3/4 Sleeve", "Cap Sleeve", "Bell Sleeve", "N/A".
                - top_silhouette: "Fitted", "Peplum", "Boxy", "Wrap", "Tunic", "Crop", "Oversized", "Regular", "N/A".
                - dress_silhouette: "A-Line", "Sheath", "Shift", "Bodycon", "Wrap", "Fit and Flare", "Slip", "Shirt", "Empire", "Mermaid", "Tea Length", "Maxi", "N/A".
                - bottom_silhouette: "Skinny", "Straight Leg", "Bootcut", "Flare", "Wide Leg", "Boyfriend", "Mom", "Jogger", "Cargo", "A-Line", "Pencil", "Pleated", "Tiered", "N/A".
                - bottom_length: "Mini", "Midi", "Maxi", "Above Knee", "Knee Length", "Ankle", "Full Length", "Cropped", "Short", "N/A".
                - waist_rise: "High Rise", "Mid Rise", "Low Rise", "N/A".
                - fit: "Tight", "Regular", "Loose", "Oversized", "Slim", "Relaxed".
                - seo_keywords: List of 5 high-value SEO keywords.
                """
                
                parts = [prompt]
                
                # Handle Data URI
                if product.image_url.startswith("data:"):
                    try:
                        header, encoded = product.image_url.split(",", 1)
                        mime_type = header.split(":")[1].split(";")[0]
                        data = base64.b64decode(encoded)
                        image_part = Part.from_data(data=data, mime_type=mime_type)
                        parts.append(image_part)
                    except Exception as img_err:
                        log_step(product.id, f"Error parsing image data: {img_err}")
                
                # Request JSON explicitly
                generation_config = {
                    "response_mime_type": "application/json"
                }

                def generate_metadata():
                    return model.generate_content(parts, generation_config=generation_config)

                # --- PARALLEL GENERATION START ---
                log_step(product.id, "Starting Parallel Generation (Metadata + VTO)...")
                t_start_parallel = time.time()
                
                # Define VTO Task
                def run_vto_task():
                    """Helper to run VTO generation for ALL active models"""
                    # --- 1.5 VTO Generation (Loop over Models) ---
                    from services.catalog_service import get_batch_models, set_batch_model_analysis
                    from services import vto_service
                    
                    models = get_batch_models()
                    results = [] # List of { model_id, model_url, vto_url }
                    
                    if not models:
                        return []

                    # Get Garment Bytes Once
                    garment_bytes = None
                    garment_mime = "image/png"
                    if product.image_url.startswith("data:"):
                        try:
                            header, encoded = product.image_url.split(",", 1)
                            garment_mime = header.split(":")[1].split(";")[0]
                            garment_bytes = base64.b64decode(encoded)
                        except:
                            pass
                    
                    if not garment_bytes:
                        return []

                    dummy_bytes = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=")
                    target_size = "M"

                    # Iterate over all models
                    for mid, m_data in models.items():
                         try:
                            print(f"[{product.sku}] VTO for Model {mid[:8]}...")
                            # Analyze if missing
                            model_analysis = m_data["analysis"]
                            if not model_analysis:
                                 log_step(product.id, f"Analyzing body for model {mid[:6]}...")
                                 model_analysis = vto_service.analyze_body_with_flash(
                                     m_data["image"], 
                                     m_data["mime"]
                                 )
                                 set_batch_model_analysis(mid, model_analysis)
                            
                            t_vto_start = time.time()
                            vto_img_bytes = vto_service.generate_tryon(
                                person_bytes=m_data["image"],
                                outfit_bytes=garment_bytes,
                                sizeguide_bytes=dummy_bytes, 
                                body_measurements_json=model_analysis,
                                target_size=target_size,
                                outfit_type="Dress", 
                                product_info_text=product.description or "",
                                person_mime=m_data["mime"],
                                outfit_mime=garment_mime,
                                size_mime="image/png"
                            )
                            t_vto_end = time.time()
                            log_step(product.id, f"VTO Model {mid[:6]} finished in {t_vto_end - t_vto_start:.2f}s")
                            
                            b64_vto = base64.b64encode(vto_img_bytes).decode('utf-8')
                            vto_url = f"data:image/png;base64,{b64_vto}"
                            
                            # Also get model image for display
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

                # Execute Both in Parallel
                vto_result_url = []
                try:
                    with ThreadPoolExecutor(max_workers=2) as executor:
                        log_step(product.id, "Submitting Metadata and VTO tasks...")
                        future_meta = executor.submit(generate_metadata)
                        future_vto = executor.submit(run_vto_task)
                        
                        # Process Metadata (blocking on meta only)
                        try:
                            response = future_meta.result(timeout=30)
                            elapsed_gemini = time.time() - t_start_gemini
                            log_step(product.id, f"Metadata Gen finished in {elapsed_gemini:.2f}s")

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
                                print(f"Failed to parse JSON for {product.sku}")
                                extracted_metadata = {"error": "Failed to parse metadata"}

                            # Update Tags based on Metadata
                            new_tags = product.tags + ["enriched"] 
                            
                            # Helper to add tags
                            def add_tag(key, prefix):
                                val = extracted_metadata.get(key)
                                if val:
                                    if isinstance(val, list):
                                        for v in val:
                                            new_tags.append(f"{prefix}: {v}")
                                    elif val != "N/A":
                                        new_tags.append(f"{prefix}: {val}")
                            
                            add_tag("color", "Color")
                            add_tag("material", "Material")
                            add_tag("style", "Style")
                            add_tag("pattern", "Pattern")
                            add_tag("occasion", "Occasion")

                            # IMMEDIATE UPDATE: Save metadata
                            update_product(product.id, {
                                "tags": new_tags,
                                "metadata": extracted_metadata,
                                "status": "processing"
                            })
                        except Exception as meta_err:
                             log_step(product.id, f"Metadata Task Failed: {meta_err}")

                        # Process VTO (blocking on VTO)
                        try:
                            vto_result_url = future_vto.result(timeout=120) # VTO takes longer
                            log_step(product.id, "VTO Gen finished.")
                        except Exception as vto_err:
                            log_step(product.id, f"VTO Task Failed/Timeout: {vto_err}")
                            vto_result_url = []

                except Exception as exc:
                    log_step(product.id, f"Parallel Execution Failed: {exc}")

                update_product(product.id, {
                    "tags": new_tags,
                    "generated_image_url": product.image_url, 
                    "vto_results": vto_result_url, 
                    "status": "completed"
                })
                log_step(product.id, f"Finished {product.sku}")
                log_step(product.id, f"Finished {product.sku}")
                
            except Exception as e:
                with open("/tmp/backend_debug.log", "a") as f:
                    f.write(f"Error processing {product.sku}: {e}\n")
                    import traceback
                    traceback.print_exc(file=f)
                
                print(f"Error processing {product.sku}: {e}")
                update_product(product.id, {"status": "failed"})

    finally:
        # Restore default just in case
        vertexai.init(project=PROJECT_ID, location=LOCATION)

