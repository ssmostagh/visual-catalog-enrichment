import os
import json
import base64
from typing import Dict, Any, List
from google import genai
from google.genai.types import GenerateContentConfig, Modality, Part

# Config
# Using the demo-specific flash model for speed and multimodal reasoning
FIDELITY_MODEL = "gemini-3.1-flash-lite-preview"

def get_client() -> genai.Client:
    project_id = os.getenv("GOOGLE_CLOUD_PROJECT")
    location = os.getenv("GOOGLE_PREVIEW_REGION", "global")
    return genai.Client(vertexai=True, project=project_id, location=location)

GECKO_PROMPT = """
You are an expert product fidelity evaluator.
Your task is to compare a REFERENCE_IMAGE (original product) with a CANDIDATE_IMAGE (AI-generated asset).

REFERENCE DESCRIPTION:
{description}

RUBRIC:
1. Color Match: Does the candidate preserve the exact hue and saturation of the reference? (0-1)
2. Silhouette/Shape: Is the physical geometry and structure identical? (0-1)
3. Texture/Material: Does the surface look like the same material (e.g., leather, silk, glass)? (0-1)
4. Detail Fidelity: Are specifics like logos, buttons, or labels preserved correctly? (0-1)

OVERALL FIDELITY SCORE:
Weighted average of the above (0.0 to 1.0).

Return JSON ONLY:
{{
  "score": number,
  "verdicts": {{
    "color": {{"score": number, "comment": "string"}},
    "shape": {{"score": number, "comment": "string"}},
    "texture": {{"score": number, "comment": "string"}},
    "details": {{"score": number, "comment": "string"}}
  }},
  "failing_attributes": ["list of attributes with score < 0.7"],
  "refinement_suggestion": "advice for the image generator to improve fidelity"
}}
""".strip()

def run_gecko_evaluation(
    reference_bytes: bytes,
    candidate_bytes: bytes,
    description: str,
    reference_mime: str = "image/png",
    candidate_mime: str = "image/png"
) -> Dict[str, Any]:
    """
    Evaluates the fidelity of a generated image against a reference using Gemini.
    """
    client = get_client()
    
    parts = [
        Part.from_bytes(data=reference_bytes, mime_type=reference_mime),
        Part.from_bytes(data=candidate_bytes, mime_type=candidate_mime),
        Part.from_text(text=GECKO_PROMPT.format(description=description))
    ]
    
    try:
        response = client.models.generate_content(
            model=FIDELITY_MODEL,
            contents=parts,
            config=GenerateContentConfig(
                temperature=0.1,
                response_modalities=[Modality.TEXT],
                response_mime_type="application/json"
            )
        )
        
        text = response.text
        # Cleanup markdown if present (though response_mime_type should handle it)
        if text.startswith("```"):
            text = text.strip("`").strip("json").strip()
            
        return json.loads(text)
        
    except Exception as e:
        print(f"Fidelity evaluation failed: {e}")
        return {
            "score": 0.0,
            "verdicts": {},
            "error": str(e),
            "failing_attributes": [],
            "refinement_suggestion": "Retry with original prompt."
        }
