#!/usr/bin/env python3
"""
EasyOCR Server - Keep reader in memory for faster processing
Chạy như một server để tránh khởi tạo reader mỗi lần
"""

import sys
import json
import os
import time
import cv2
import numpy as np

# Fix encoding cho Windows
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

try:
    import easyocr
except ImportError:
    print(json.dumps({
        'success': False,
        'error': 'EasyOCR not installed. Run: pip install easyocr'
    }))
    sys.exit(1)

# Global cached reader
_reader = None
_languages = None

def get_reader(languages=['vi', 'en'], gpu=False):
    """Get or create cached reader"""
    global _reader, _languages
    
    lang_key = tuple(sorted(languages))
    
    if _reader is None or _languages != lang_key:
        print(f"[EasyOCR Server] 🔧 Initializing reader: {languages}", file=sys.stderr)
        _reader = easyocr.Reader(languages, gpu=gpu)
        _languages = lang_key
        print(f"[EasyOCR Server] ✅ Reader ready", file=sys.stderr)
    else:
        print(f"[EasyOCR Server] ⚡ Using cached reader (3s faster!)", file=sys.stderr)
    
    return _reader

def fast_preprocess(image, max_size=1600):
    """
    Fast preprocessing - resize và contrast enhancement
    """
    # Resize nếu quá lớn
    height, width = image.shape[:2]
    if max(height, width) > max_size:
        scale = max_size / max(height, width)
        new_width = int(width * scale)
        new_height = int(height * scale)
        image = cv2.resize(image, (new_width, new_height), interpolation=cv2.INTER_AREA)
        print(f"[EasyOCR Server] ⚡ Resized to {new_width}x{new_height}", file=sys.stderr)
    
    # Grayscale nếu là ảnh màu
    if len(image.shape) == 3:
        image = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    
    # Tăng contrast nhẹ
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
    enhanced = clahe.apply(image)
    
    return enhanced

def recognize_text(image_path, languages=['vi', 'en'], gpu=False, max_size=1600):
    """
    Recognize text from image - OPTIMIZED
    """
    try:
        start_time = time.time()
        
        # Check file exists
        if not os.path.exists(image_path):
            return {
                'success': False,
                'error': f'File not found: {image_path}'
            }
        
        # Read image
        image = cv2.imread(image_path)
        if image is None:
            return {
                'success': False,
                'error': 'Failed to read image'
            }
        
        # Fast preprocessing
        image = fast_preprocess(image, max_size)
        
        # Get cached reader
        reader = get_reader(languages, gpu)
        
        # OCR
        ocr_start = time.time()
        results = reader.readtext(image, detail=1)
        ocr_time = time.time() - ocr_start
        
        # Process results and calculate text height (font size indicator)
        text_blocks = []
        all_text = []
        total_confidence = 0
        
        for bbox, text, confidence in results:
            # Calculate text height from bounding box
            # bbox format: [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
            y_coords = [point[1] for point in bbox]
            text_height = max(y_coords) - min(y_coords)
            
            text_blocks.append({
                'text': text,
                'confidence': float(confidence),
                'bbox': [[float(x), float(y)] for x, y in bbox],
                'height': float(text_height)  # Text size indicator
            })
            all_text.append(text)
            total_confidence += confidence
        
        avg_confidence = (total_confidence / len(results) * 100) if results else 0
        processing_time = time.time() - start_time
        
        print(f"[EasyOCR Server] ✅ Done in {processing_time:.2f}s (OCR: {ocr_time:.2f}s)", file=sys.stderr)
        
        # Sort blocks by vertical position (top to bottom)
        sorted_blocks = sorted(text_blocks, key=lambda b: b['bbox'][0][1])
        
        # Group by vertical proximity (same line) and track max height per line
        lines = []
        line_heights = []
        current_line = []
        current_line_heights = []
        last_y = None
        y_threshold = 20  # pixels tolerance for same line
        
        for block in sorted_blocks:
            y = block['bbox'][0][1]
            
            if last_y is None or abs(y - last_y) < y_threshold:
                # Same line
                current_line.append(block['text'])
                current_line_heights.append(block['height'])
            else:
                # New line
                if current_line:
                    lines.append(' '.join(current_line))
                    line_heights.append(max(current_line_heights))  # Max height in this line
                current_line = [block['text']]
                current_line_heights = [block['height']]
            
            last_y = y
        
        # Add last line
        if current_line:
            lines.append(' '.join(current_line))
            line_heights.append(max(current_line_heights) if current_line_heights else 0)
        
        # Join lines with newline
        formatted_text = '\n'.join(lines)
        
        # Find largest text (likely the title)
        max_height = max(line_heights) if line_heights else 0
        largest_text_indices = [i for i, h in enumerate(line_heights) if h >= max_height * 0.9]  # Within 90% of max
        
        return {
            'success': True,
            'text': formatted_text,  # Now with proper newlines!
            'confidence': float(avg_confidence),
            'processingTime': float(processing_time),
            'ocrTime': float(ocr_time),
            'blocks': text_blocks,
            'blockCount': len(text_blocks),
            'lineHeights': [float(h) for h in line_heights],  # Height of each line
            'maxHeight': float(max_height),  # Largest text height
            'largestTextIndices': largest_text_indices  # Line indices with largest text
        }
        
    except Exception as e:
        print(f"[EasyOCR Server] ❌ Error: {str(e)}", file=sys.stderr)
        return {
            'success': False,
            'error': str(e)
        }

def main():
    """Main entry point"""
    if len(sys.argv) < 2:
        print(json.dumps({
            'success': False,
            'error': 'Usage: python easyocr_server.py <image_path> [languages] [gpu]'
        }))
        sys.exit(1)
    
    image_path = sys.argv[1]
    languages = sys.argv[2].split(',') if len(sys.argv) > 2 else ['vi', 'en']
    gpu = sys.argv[3].lower() == 'true' if len(sys.argv) > 3 else False
    
    result = recognize_text(image_path, languages, gpu)
    print(json.dumps(result, ensure_ascii=False))

if __name__ == '__main__':
    main()
