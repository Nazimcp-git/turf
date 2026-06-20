import os
import re

workspace_dir = r"c:\Users\hp\Documents\nazim\turf"

# Regex patterns to find input, textarea, select elements
tag_pattern = re.compile(r'<((?:input|textarea|select))\b[^>]*>', re.IGNORECASE | re.DOTALL)
class_pattern = re.compile(r'class\s*=\s*["\']([^"\']*)["\']', re.IGNORECASE)

issues = []

for root, dirs, files in os.walk(workspace_dir):
    # Skip build or node_modules or git dirs
    if any(p in root for p in [".git", "node_modules", "dist", "build"]):
        continue
    for file in files:
        if file.endswith(".js") or file.endswith(".html"):
            path = os.path.join(root, file)
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
            
            # Find all tag occurrences
            for match in tag_pattern.finditer(content):
                tag_full = match.group(0)
                tag_name = match.group(1).lower()
                
                # Exclude checkbox, radio, file type inputs because their text color is not styled via text class
                if 'type="checkbox"' in tag_full or 'type="radio"' in tag_full or 'type="file"' in tag_full:
                    continue
                if "type='checkbox'" in tag_full or "type='radio'" in tag_full or "type='file'" in tag_full:
                    continue
                
                # Get class attribute
                class_match = class_pattern.search(tag_full)
                classes = class_match.group(1) if class_match else ""
                
                # Check for issues:
                # 1. Has "text-white" but DOES NOT have "bg-navy" or "bg-navy-light" or similar dark bg
                # And is not in AuthPage or scannerService or SplashPage
                is_auth_or_scan = "AuthPage" in file or "scannerService" in file or "SplashPage" in file
                
                has_text_white_without_dark = "text-white" in classes and "dark:text-white" not in classes
                
                # 2. Check if it lacks any text color class and might inherit text-white from a parent
                # (We will just print classes to manually check)
                
                if has_text_white_without_dark and not is_auth_or_scan:
                    line_num = content[:match.start()].count("\n") + 1
                    issues.append({
                        "file": path,
                        "line": line_num,
                        "tag": tag_name,
                        "class": classes,
                        "snippet": tag_full.strip()
                    })

print(f"Found {len(issues)} inputs with text-white without dark: prefix:")
for iss in issues:
    print(f"File: {iss['file']}:{iss['line']}")
    print(f"Snippet: {iss['snippet']}")
    print(f"Class: {iss['class']}")
    print("-" * 40)
