import os
import base64
import json
import re
from typing import List
from services.catalog_service import Product, update_product
from concurrent.futures import ThreadPoolExecutor
from google import genai
from google.genai.types import GenerateContentConfig, Part

# Initialize Vertex AI
PROJECT_ID = os.environ.get("GOOGLE_CLOUD_PROJECT", None)
LOCATION = os.environ.get("GOOGLE_CLOUD_REGION", "us-central1")


async def generate_description_from_image(image_bytes: bytes, mime_type: str) -> str:
    try:
        client = genai.Client(vertexai=True, project=PROJECT_ID, location="global")
        
        prompt = "Describe this product for a retail catalog. Be concise, focusing on visual details like color, material, and style. Max 2 sentences."
        
        response = client.models.generate_content(
            model="gemini-3.1-flash-lite-preview",
            contents=[
                Part.from_bytes(data=image_bytes, mime_type=mime_type),
                Part.from_text(text=prompt)
            ]
        )
        return response.text
    except Exception as e:
        print(f"Description generation failed: {e}")
        return f"Error: {str(e)}"

import time

def process_product_batch(products: List[Product]):
    """
    Performs batch enrichment using Gemini 2.0 Flash (Metadata) and Pro Image (Media).
    Auto-detects vertical (Fashion, Beauty, Furniture) and applies appropriate workflow.
    """
    print("Starting batch processing with Multi-Vertical support...")
    
    with open("/tmp/backend_debug.log", "a") as f:
        f.write("Entered process_product_batch v2\n")

    try:
        client = genai.Client(vertexai=True, project=PROJECT_ID, location="global")
        model_name = "gemini-3.1-flash-lite-preview"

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
            extracted_metadata = {}

            try:
                # --- 0. Prepare Image Data ---
                outfit_images = []
                mime_types = []
                
                if not product.image_urls:
                    log_step(product.id, "Skipping: No images found for product")
                    continue
                     
                for url in product.image_urls:
                    if url.startswith("data:"):
                        try:
                            header, encoded = url.split(",", 1)
                            m_type = header.split(":")[1].split(";")[0]
                            img_bytes = base64.b64decode(encoded)
                            outfit_images.append(img_bytes)
                            mime_types.append(m_type)
                        except Exception as img_err:
                            log_step(product.id, f"Error parsing image data: {img_err}")
                    else:
                        log_step(product.id, "Skipping an image: Only data URIs supported for now")
                
                if not outfit_images:
                    log_step(product.id, "Skipping: No valid images decoded")
                    continue
                    
                # Use first image as primary for legacy/single-image calls
                image_bytes = outfit_images[0]
                mime_type = mime_types[0]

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
                parts = [full_prompt, Part.from_bytes(data=image_bytes, mime_type=mime_type)]
                
                def generate_metadata():
                    config = GenerateContentConfig(response_mime_type="application/json")
                    return client.models.generate_content(
                        model=model_name,
                        contents=parts,
                        config=config
                    )

                # TASK B: Media Generation (VTO or Background) with Fidelity Loop
                def run_media_task():
                    from services import fidelity_service
                    
                    max_retries = 3
                    attempt = 1
                    current_prompt_refinement = ""
                    
                    # Generate garment description once per product
                    garment_description = ""
                    if vertical == "fashion":
                        try:
                            from services import vto_service
                            log_step(product.id, "Generating garment description...")
                            garment_description = vto_service.generate_garment_description(image_bytes, mime_type)
                            log_step(product.id, f"Generated Description: {garment_description[:50]}...")
                        except Exception as e:
                            log_step(product.id, f"Failed to generate description: {e}")
                        
                        specific_instructions = ""
                        category = extracted_metadata.get("category", "").lower()
                        if "bag" in category or "purse" in category:
                            specific_instructions = """- CRITICAL: The strap of the bag in the final result must match the strap of the new bag in the reference image. Do NOT use, retain, or blend with the strap from the original person's image. The old strap must be completely removed and replaced.
    - CRITICAL: The color of the item must precisely match the exact shade in the reference images. Do not let it be altered by the lighting in the person's image."""
                    
                    final_media_result = None
                    final_fidelity_score = 0.0
                    final_fidelity_report = {}

                    while attempt <= max_retries:
                        log_step(product.id, f"Media Attempt {attempt}/{max_retries}...")
                        
                        media_output = None
                        if vertical == "fashion":
                            # --- FASHION: VTO Workflow ---
                            log_step(product.id, "Running VTO Workflow...")
                            from services.catalog_service import get_batch_models, set_batch_model_analysis
                            from services import vto_service
                            
                            models = get_batch_models()
                            results = [] 
                            
                            if not models:
                                return [], 0.0, {}

                            dummy_bytes = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=")
                            target_size = "M"

                            # For fidelity, we'll evaluate the first model in the batch for simplicity in this demo
                            # or we could evaluate all. Let's do the first one for the score.
                            for mid, m_data in models.items():
                                 try:
                                    model_analysis = m_data.get("analysis")
                                    if not model_analysis:
                                         log_step(product.id, f"Analyzing body for model {mid[:6]}...")
                                         model_analysis = vto_service.analyze_body_with_flash(
                                             m_data["image"], 
                                             m_data["mime"]
                                         )
                                         set_batch_model_analysis(mid, model_analysis)
                                    
                                    # Call VTO
                                    refined_info = (product.description or "") + "\n" + garment_description + "\n" + current_prompt_refinement
                                    extracted_dims = extracted_metadata.get("dimensions")
                                    vto_img_bytes = vto_service.generate_tryon(
                                        person_bytes=m_data["image"],
                                        outfit_list=outfit_images,
                                        sizeguide_bytes=dummy_bytes, 
                                        body_measurements_json=model_analysis,
                                        target_size=target_size,
                                        specific_instructions=specific_instructions,
                                        outfit_type="Dress", 
                                        product_info_text=refined_info,
                                        person_mime=m_data["mime"],
                                        outfit_mime=mime_type,
                                        size_mime="image/png",
                                        item_measurements=extracted_dims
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
                                    
                                    # Scoring (using first result)
                                    if not media_output:
                                        media_output = vto_img_bytes

                                 except Exception as e:
                                     log_step(product.id, f"VTO Model {mid[:6]} Failed: {e}")

                            media_output_bytes = media_output
                            media_output_url = results
                        
                        else:
                            # --- OTHERS: Background Generation ---
                            log_step(product.id, f"Running Background Gen for {vertical}...")
                            try:
                                refined_meta = {"brand": product.name, "refinement": current_prompt_refinement}
                                bg_bytes = background_service.generate_scene(
                                    image_bytes=image_bytes,
                                    mime_type=mime_type,
                                    vertical=vertical,
                                    metadata=refined_meta
                                )
                                b64_bg = base64.b64encode(bg_bytes).decode('utf-8')
                                media_output_bytes = bg_bytes
                                media_output_url = f"data:image/jpeg;base64,{b64_bg}"
                            except Exception as e:
                                log_step(product.id, f"Background Gen Failed: {e}")
                                return None, 0.0, {}

                        # --- FIDELITY EVALUATION ---
                        if media_output_bytes:
                            log_step(product.id, "Running Gecko Fidelity Evaluation...")
                            eval_result = fidelity_service.run_gecko_evaluation(
                                reference_bytes=image_bytes,
                                candidate_bytes=media_output_bytes,
                                description=product.description or product.name,
                                reference_mime=mime_type,
                                candidate_mime="image/jpeg" if vertical != "fashion" else "image/png"
                            )
                            
                            score = eval_result.get("score", 0.0)
                            log_step(product.id, f"Fidelity Score: {score}")
                            
                            final_media_result = media_output_url
                            final_fidelity_score = score
                            final_fidelity_report = eval_result
                            
                            if score >= 0.7:
                                log_step(product.id, "Fidelity Threshold Passed.")
                                break
                            else:
                                log_step(product.id, f"Fidelity Low ({score}). Refinement suggested.")
                                current_prompt_refinement = eval_result.get("refinement_suggestion", "")
                                attempt += 1
                        else:
                            log_step(product.id, "No media generated to evaluate.")
                            break
                            
                    return final_media_result, final_fidelity_score, final_fidelity_report


                # --- 4. Parallel Execution ---
                log_step(product.id, "Submitting Parallel Tasks...")
                vto_results = []
                generated_image = product.image_url # Default to original if no gen works

                # --- 4. Sequential Execution ---
                log_step(product.id, "Starting Sequential Metadata Task...")
                try:
                    response = generate_metadata()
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

                    # Update Tags & Product State
                    new_tags = product.tags + ["enriched", f"vertical:{vertical}"]
                    for key, val in extracted_metadata.items():
                         if key in ["tags", "keywords", "labels"] and isinstance(val, list):
                              new_tags.extend(val)
                         elif key == "brand":
                              pass
                         elif key in ["category", "gender", "color", "material", "style", "occasion"]:
                              if isinstance(val, list):
                                  for v in val: new_tags.append(f"{key}: {v}")
                              else:
                                  new_tags.append(f"{key}: {val}")

                    update_product(product.id, {
                        "tags": list(set(new_tags)), # Deduplicate tags
                        "metadata": extracted_metadata,
                    })
                    
                except Exception as meta_err:
                    log_step(product.id, f"Metadata Task Failed: {meta_err}")

                log_step(product.id, "Starting Sequential Media Task...")
                try:
                    media_result, fidelity_score, fidelity_report = run_media_task()
                    log_step(product.id, "Media Gen finished.")
                    
                    if vertical == "fashion":
                        vto_results = media_result
                    else:
                        if media_result:
                            generated_image = media_result
                            
                    update_product(product.id, {
                        "fidelity_score": fidelity_score,
                        "fidelity_report": fidelity_report
                    })
                            
                except Exception as media_err:
                    log_step(product.id, f"Media Task Failed: {media_err}")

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
        pass

