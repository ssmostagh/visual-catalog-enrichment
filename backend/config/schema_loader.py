import csv
import os
from typing import List, Dict

CONFIG_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(CONFIG_DIR, "attributes.csv")

def load_attributes(vertical: str) -> List[Dict]:
    """
    Loads attributes for a specific vertical from the CSV config.
    """
    attributes = []
    if not os.path.exists(CSV_PATH):
        print(f"Error: {CSV_PATH} not found")
        return []
        
    with open(CSV_PATH, mode='r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            if row['vertical'].lower() == vertical.lower():
                attributes.append(row)
    return attributes

def get_vertical_prompt(vertical: str) -> str:
    """
    Generates a prompt string for the given vertical based on the CSV schema.
    """
    attributes = load_attributes(vertical)
    if not attributes:
        # Fallback prompts or empty if invalid
        print(f"Warning: No attributes found for vertical '{vertical}'. using default.")
        return ""
        
    prompt_lines = [
        f"Analyze this {vertical} product and extract the following metadata in JSON format.",
        'Use "N/A" (string) or empty list [] if unknown.',
        ""
    ]
    
    for attr in attributes:
        name = attr['attribute_name']
        atype = attr['attribute_type']
        options = attr['options']
        desc = attr['description']
        
        line = f"- {name}: {desc}."
        
        if atype == "enum" and options:
            opts_formatted = options.replace('|', '", "')
            line += f' Options: ["{opts_formatted}"]'
        elif atype == "list" and options:
             opts_formatted = options.replace('|', '", "')
             line += f' Options (one or more): ["{opts_formatted}"]'
             
        prompt_lines.append(line)
        
    return "\n".join(prompt_lines)
