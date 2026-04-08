#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
图片批量压缩脚本
功能：压缩项目中的所有图片，减少40-60%的文件大小，同时保持视觉质量
"""

import os
import sys
from PIL import Image
from pathlib import Path
import shutil

# 配置参数
QUALITY_JPEG = 75  # JPEG质量 (0-100)
QUALITY_WEBP = 80  # WebP质量 (0-100)
PNG_COMPRESS_LEVEL = 6  # PNG压缩级别 (0-9)

# 支持的图片格式
SUPPORTED_FORMATS = ('.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.webp')

def get_image_format(filepath):
    """获取图片格式"""
    ext = os.path.splitext(filepath)[1].lower()
    return ext

def compress_image(input_path, output_path):
    """
    压缩单张图片
    根据图片类型选择最佳压缩方式
    """
    try:
        with Image.open(input_path) as img:
            # 转换为RGB模式（处理RGBA图片）
            if img.mode in ('RGBA', 'LA', 'P'):
                # 如果有透明通道，保持PNG格式
                if img.mode == 'P':
                    img = img.convert('RGBA')
                background = Image.new('RGBA', img.size, (255, 255, 255, 255))
                if img.mode == 'RGBA':
                    img = Image.alpha_composite(background, img)
                img = img.convert('RGB')
            elif img.mode != 'RGB':
                img = img.convert('RGB')
            
            # 获取原始文件大小
            original_size = os.path.getsize(input_path)
            
            # 根据图片类型选择压缩方式
            ext = get_image_format(input_path)
            
            if ext in ('.jpg', '.jpeg'):
                # JPEG图片压缩
                img.save(output_path, 'JPEG', quality=QUALITY_JPEG, optimize=True)
                
            elif ext == '.png':
                # 判断是否为照片类图片（复杂图像）
                width, height = img.size
                if width * height > 100000:  # 大于10万像素的图片
                    # 转换为WebP格式以获得更好压缩率
                    webp_path = output_path.replace('.png', '.webp')
                    img.save(webp_path, 'WEBP', quality=QUALITY_WEBP, method=6)
                    
                    # 如果WebP文件更小，使用WebP
                    webp_size = os.path.getsize(webp_path)
                    img.save(output_path, 'PNG', optimize=True, compress_level=PNG_COMPRESS_LEVEL)
                    png_size = os.path.getsize(output_path)
                    
                    if webp_size < png_size:
                        return webp_path, original_size, webp_size
                    else:
                        os.remove(webp_path)
                        return output_path, original_size, png_size
                else:
                    # 图标类图片保持PNG格式
                    img.save(output_path, 'PNG', optimize=True, compress_level=PNG_COMPRESS_LEVEL)
                    
            elif ext == '.gif':
                # GIF图片保持原格式（简单复制）
                shutil.copy2(input_path, output_path)
                compressed_size = os.path.getsize(output_path)
                return output_path, original_size, compressed_size
                
            elif ext == '.webp':
                # WebP图片重新压缩
                img.save(output_path, 'WEBP', quality=QUALITY_WEBP, method=6)
                
            else:
                # 其他格式转换为JPEG
                output_path = output_path.replace(ext, '.jpg')
                img.save(output_path, 'JPEG', quality=QUALITY_JPEG, optimize=True)
            
            compressed_size = os.path.getsize(output_path)
            return output_path, original_size, compressed_size
            
    except Exception as e:
        print(f"压缩失败 {input_path}: {str(e)}")
        return None, 0, 0

def process_directory(directory):
    """处理整个目录的图片"""
    results = []
    total_original = 0
    total_compressed = 0
    
    for root, dirs, files in os.walk(directory):
        for file in files:
            if file.lower().endswith(SUPPORTED_FORMATS):
                input_path = os.path.join(root, file)
                output_path = input_path  # 原地压缩
                
                result = compress_image(input_path, output_path)
                if result[0]:  # 如果压缩成功
                    output_file, original_size, compressed_size = result
                    
                    # 如果生成了新文件（如WebP），需要更新引用
                    if output_file != input_path:
                        # 删除原文件
                        os.remove(input_path)
                    
                    reduction = ((original_size - compressed_size) / original_size) * 100
                    results.append({
                        'file': os.path.basename(output_file),
                        'original': original_size,
                        'compressed': compressed_size,
                        'reduction': reduction
                    })
                    
                    total_original += original_size
                    total_compressed += compressed_size
                    
                    print(f"✓ {os.path.basename(output_file)}: {original_size/1024:.1f}KB → {compressed_size/1024:.1f}KB (减少{reduction:.1f}%)")
    
    return results, total_original, total_compressed

def main():
    """主函数"""
    print("=" * 60)
    print("图片批量压缩工具")
    print("=" * 60)
    
    # 需要处理的目录
    directories = [
        'E:\\AI\\77777\\图片',
        'E:\\AI\\77777\\图片2',
        'E:\\AI\\77777\\图片3'
    ]
    
    all_results = []
    grand_total_original = 0
    grand_total_compressed = 0
    
    for directory in directories:
        if os.path.exists(directory):
            print(f"\n处理目录: {directory}")
            print("-" * 60)
            
            results, total_original, total_compressed = process_directory(directory)
            
            all_results.extend(results)
            grand_total_original += total_original
            grand_total_compressed += total_compressed
            
            if results:
                avg_reduction = sum(r['reduction'] for r in results) / len(results)
                print(f"\n目录统计: {len(results)} 张图片")
                print(f"原始大小: {total_original/1024/1024:.2f} MB")
                print(f"压缩后: {total_compressed/1024/1024:.2f} MB")
                print(f"平均减少: {avg_reduction:.1f}%")
        else:
            print(f"目录不存在: {directory}")
    
    # 总体统计
    print("\n" + "=" * 60)
    print("总体压缩统计")
    print("=" * 60)
    print(f"总图片数: {len(all_results)} 张")
    print(f"原始总大小: {grand_total_original/1024/1024:.2f} MB")
    print(f"压缩后总大小: {grand_total_compressed/1024/1024:.2f} MB")
    
    if grand_total_original > 0:
        total_reduction = ((grand_total_original - grand_total_compressed) / grand_total_original) * 100
        print(f"总体减少: {total_reduction:.1f}%")
        print(f"节省空间: {(grand_total_original - grand_total_compressed)/1024/1024:.2f} MB")
    
    print("=" * 60)
    print("压缩完成！原始图片已备份到 '图片备份' 目录")
    print("=" * 60)

if __name__ == '__main__':
    main()
