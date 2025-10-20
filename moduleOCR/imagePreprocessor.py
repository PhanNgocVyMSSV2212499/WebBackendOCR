#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Image Preprocessing Service
Module tiền xử lý ảnh để cải thiện OCR
"""

import cv2
import numpy as np
import sys
import os

# Fix encoding cho Windows
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')


class ImagePreprocessor:
    """Service tiền xử lý ảnh cho OCR"""
    
    def __init__(self):
        pass
    
    def preprocess(self, image_path, method='auto'):
        """
        Tiền xử lý ảnh cho OCR
        
        Args:
            image_path: Đường dẫn đến file ảnh
            method: Phương pháp xử lý ('auto', 'grayscale', 'threshold', 'denoise', 'all')
            
        Returns:
            np.array: Ảnh đã được xử lý
        """
        # Đọc ảnh
        image = cv2.imread(image_path)
        
        if image is None:
            raise ValueError(f"Không thể đọc ảnh: {image_path}")
        
        print(f"[ImagePreprocessor] Ảnh gốc: {image.shape}", file=sys.stderr)
        
        if method == 'auto' or method == 'all':
            # Áp dụng tất cả các bước xử lý
            image = self.enhance_image(image)
        elif method == 'grayscale':
            image = self.to_grayscale(image)
        elif method == 'threshold':
            image = self.apply_threshold(image)
        elif method == 'denoise':
            image = self.denoise(image)
        
        return image
    
    def enhance_image(self, image):
        """
        Tăng cường chất lượng ảnh (auto mode)
        """
        # 1. Chuyển sang grayscale
        if len(image.shape) == 3:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        else:
            gray = image
        
        # 2. Giảm noise
        denoised = cv2.fastNlMeansDenoising(gray, None, 10, 7, 21)
        
        # 3. Tăng contrast
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
        enhanced = clahe.apply(denoised)
        
        # 4. Adaptive threshold để làm rõ chữ
        thresh = cv2.adaptiveThreshold(
            enhanced, 255, 
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
            cv2.THRESH_BINARY, 
            11, 2
        )
        
        # 5. Morphology để loại bỏ nhiễu nhỏ
        kernel = np.ones((1,1), np.uint8)
        processed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
        
        print(f"[ImagePreprocessor] Đã xử lý: grayscale → denoise → contrast → threshold → morphology", file=sys.stderr)
        
        return processed
    
    def to_grayscale(self, image):
        """Chuyển sang ảnh xám"""
        if len(image.shape) == 3:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            print(f"[ImagePreprocessor] Chuyển sang grayscale", file=sys.stderr)
            return gray
        return image
    
    def apply_threshold(self, image):
        """Áp dụng threshold để tách chữ và nền"""
        gray = self.to_grayscale(image)
        
        # Otsu's thresholding
        _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        
        print(f"[ImagePreprocessor] Áp dụng Otsu threshold", file=sys.stderr)
        return thresh
    
    def denoise(self, image):
        """Giảm nhiễu ảnh"""
        gray = self.to_grayscale(image)
        
        # Non-local means denoising
        denoised = cv2.fastNlMeansDenoising(gray, None, 10, 7, 21)
        
        print(f"[ImagePreprocessor] Giảm nhiễu", file=sys.stderr)
        return denoised
    
    def deskew(self, image):
        """
        Xoay ảnh để chữ thẳng (deskew)
        """
        gray = self.to_grayscale(image)
        
        # Tìm góc nghiêng
        coords = np.column_stack(np.where(gray > 0))
        angle = cv2.minAreaRect(coords)[-1]
        
        if angle < -45:
            angle = -(90 + angle)
        else:
            angle = -angle
        
        # Xoay ảnh
        (h, w) = image.shape[:2]
        center = (w // 2, h // 2)
        M = cv2.getRotationMatrix2D(center, angle, 1.0)
        rotated = cv2.warpAffine(image, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        
        print(f"[ImagePreprocessor] Xoay ảnh {angle:.2f}°", file=sys.stderr)
        return rotated
    
    def resize_if_needed(self, image, min_height=800):
        """
        Resize ảnh nếu quá nhỏ
        """
        (h, w) = image.shape[:2]
        
        if h < min_height:
            scale = min_height / h
            new_w = int(w * scale)
            new_h = int(h * scale)
            resized = cv2.resize(image, (new_w, new_h), interpolation=cv2.INTER_CUBIC)
            print(f"[ImagePreprocessor] Resize từ {w}x{h} lên {new_w}x{new_h}", file=sys.stderr)
            return resized
        
        return image
    
    def save_processed(self, image, output_path):
        """
        Lưu ảnh đã xử lý
        """
        cv2.imwrite(output_path, image)
        print(f"[ImagePreprocessor] Đã lưu: {output_path}", file=sys.stderr)


def main():
    """Test preprocessing"""
    if len(sys.argv) < 3:
        print("Usage: python imagePreprocessor.py <input_image> <output_image> [method]")
        print("Methods: auto, grayscale, threshold, denoise, all")
        sys.exit(1)
    
    input_path = sys.argv[1]
    output_path = sys.argv[2]
    method = sys.argv[3] if len(sys.argv) > 3 else 'auto'
    
    if not os.path.exists(input_path):
        print(f"Error: File không tồn tại: {input_path}")
        sys.exit(1)
    
    try:
        preprocessor = ImagePreprocessor()
        processed_image = preprocessor.preprocess(input_path, method)
        preprocessor.save_processed(processed_image, output_path)
        
        print(f"✅ Xử lý thành công: {input_path} → {output_path}")
        
    except Exception as e:
        print(f"❌ Lỗi: {str(e)}")
        sys.exit(1)


if __name__ == '__main__':
    main()
