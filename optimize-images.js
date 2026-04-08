const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// 压缩配置
const config = {
    jpegQuality: 75,
    pngQuality: 80,
    webpQuality: 80,
    maxWidth: 1200,
    maxHeight: 1200
};

// 要处理的图片目录
const imageDirectories = [
    '图片',
    '图片2',
    '图片3'
];

// 根目录的图片
const rootImages = [
    'vi.png',
    'logo设计.png',
    'vi1.png',
    'logo-black.png',
    'logo.png'
];

async function compressImage(inputPath, outputPath) {
    try {
        const ext = path.extname(inputPath).toLowerCase();
        const originalSize = fs.statSync(inputPath).size;
        
        // 创建临时输出路径
        const tempOutputPath = outputPath + '.tmp';
        
        let sharpInstance = sharp(inputPath);
        
        // 调整图片尺寸
        const metadata = await sharpInstance.metadata();
        if (metadata.width > config.maxWidth || metadata.height > config.maxHeight) {
            sharpInstance = sharpInstance.resize({
                width: config.maxWidth,
                height: config.maxHeight,
                fit: 'inside',
                withoutEnlargement: true
            });
        }
        
        // 根据格式选择压缩方式
        if (ext === '.png') {
            // 尝试转换为WebP格式
            const webpPath = outputPath.replace(ext, '.webp');
            await sharpInstance.webp({ quality: config.webpQuality }).toFile(webpPath);
            
            const webpSize = fs.statSync(webpPath).size;
            
            // 如果WebP更小，使用WebP
            if (webpSize < originalSize * 0.8) {
                fs.unlinkSync(inputPath);
                fs.renameSync(webpPath, inputPath.replace(ext, '.webp'));
                return {
                    success: true,
                    originalSize,
                    compressedSize: webpSize,
                    reduction: ((originalSize - webpSize) / originalSize) * 100,
                    format: 'webp'
                };
            } else {
                fs.unlinkSync(webpPath);
                // 否则使用PNG压缩
                await sharpInstance.png({ quality: config.pngQuality, compressionLevel: 9 }).toFile(tempOutputPath);
                
                // 替换原文件
                fs.unlinkSync(inputPath);
                fs.renameSync(tempOutputPath, inputPath);
            }
        } else if (ext === '.jpg' || ext === '.jpeg') {
            await sharpInstance.jpeg({ 
                quality: config.jpegQuality, 
                progressive: true,
                optimizeScans: true
            }).toFile(tempOutputPath);
            
            // 替换原文件
            fs.unlinkSync(inputPath);
            fs.renameSync(tempOutputPath, inputPath);
        } else {
            // 其他格式转换为JPEG
            const newPath = outputPath.replace(ext, '.jpg');
            await sharpInstance.jpeg({ quality: config.jpegQuality, progressive: true }).toFile(newPath);
            fs.unlinkSync(inputPath);
        }
        
        const compressedSize = fs.statSync(outputPath).size;
        const reduction = ((originalSize - compressedSize) / originalSize) * 100;
        
        return {
            success: true,
            originalSize,
            compressedSize,
            reduction,
            format: ext.substring(1)
        };
    } catch (error) {
        console.error(`压缩失败 ${inputPath}: ${error.message}`);
        // 清理临时文件
        const tempOutputPath = outputPath + '.tmp';
        if (fs.existsSync(tempOutputPath)) {
            fs.unlinkSync(tempOutputPath);
        }
        return { success: false };
    }
}

async function processDirectory(directory) {
    const results = [];
    let totalOriginal = 0;
    let totalCompressed = 0;
    
    if (!fs.existsSync(directory)) {
        console.log(`目录不存在: ${directory}`);
        return { results, totalOriginal, totalCompressed };
    }
    
    const files = fs.readdirSync(directory)
        .filter(file => /\.(jpg|jpeg|png|gif|webp)$/i.test(file))
        .map(file => path.join(directory, file));
    
    for (const file of files) {
        process.stdout.write(`处理: ${path.basename(file)} ... `);
        
        const result = await compressImage(file, file);
        
        if (result.success) {
            results.push(result);
            totalOriginal += result.originalSize;
            totalCompressed += result.compressedSize;
            
            console.log(`OK ${(result.originalSize/1024).toFixed(1)}KB -> ${(result.compressedSize/1024).toFixed(1)}KB (减少${result.reduction.toFixed(1)}%)`);
        } else {
            console.log('失败');
        }
    }
    
    return { results, totalOriginal, totalCompressed };
}

async function processRootImages() {
    const results = [];
    let totalOriginal = 0;
    let totalCompressed = 0;
    
    for (const image of rootImages) {
        if (fs.existsSync(image)) {
            process.stdout.write(`处理: ${image} ... `);
            
            const result = await compressImage(image, image);
            
            if (result.success) {
                results.push(result);
                totalOriginal += result.originalSize;
                totalCompressed += result.compressedSize;
                
                console.log(`OK ${(result.originalSize/1024).toFixed(1)}KB -> ${(result.compressedSize/1024).toFixed(1)}KB (减少${result.reduction.toFixed(1)}%)`);
            } else {
                console.log('失败');
            }
        }
    }
    
    return { results, totalOriginal, totalCompressed };
}

async function main() {
    console.log('='.repeat(60));
    console.log('图片优化工具');
    console.log('='.repeat(60));
    
    let allResults = [];
    let grandTotalOriginal = 0;
    let grandTotalCompressed = 0;
    
    // 处理图片目录
    for (const dir of imageDirectories) {
        console.log(`\n处理目录: ${dir}`);
        console.log('-'.repeat(60));
        
        const result = await processDirectory(dir);
        
        allResults = allResults.concat(result.results);
        grandTotalOriginal += result.totalOriginal;
        grandTotalCompressed += result.totalCompressed;
        
        if (result.results.length > 0) {
            const avgReduction = result.results.reduce((sum, r) => sum + r.reduction, 0) / result.results.length;
            console.log(`\n目录统计: ${result.results.length} 张图片`);
            console.log(`原始大小: ${(result.totalOriginal/1024/1024).toFixed(2)} MB`);
            console.log(`压缩后: ${(result.totalCompressed/1024/1024).toFixed(2)} MB`);
            console.log(`平均减少: ${avgReduction.toFixed(1)}%`);
        }
    }
    
    // 处理根目录图片
    console.log('\n处理根目录图片');
    console.log('-'.repeat(60));
    
    const rootResult = await processRootImages();
    allResults = allResults.concat(rootResult.results);
    grandTotalOriginal += rootResult.totalOriginal;
    grandTotalCompressed += rootResult.totalCompressed;
    
    if (rootResult.results.length > 0) {
        const avgReduction = rootResult.results.reduce((sum, r) => sum + r.reduction, 0) / rootResult.results.length;
        console.log(`\n根目录统计: ${rootResult.results.length} 张图片`);
        console.log(`原始大小: ${(rootResult.totalOriginal/1024/1024).toFixed(2)} MB`);
        console.log(`压缩后: ${(rootResult.totalCompressed/1024/1024).toFixed(2)} MB`);
        console.log(`平均减少: ${avgReduction.toFixed(1)}%`);
    }
    
    // 总体统计
    console.log('\n' + '='.repeat(60));
    console.log('总体优化统计');
    console.log('='.repeat(60));
    console.log(`总图片数: ${allResults.length} 张`);
    console.log(`原始总大小: ${(grandTotalOriginal/1024/1024).toFixed(2)} MB`);
    console.log(`压缩后总大小: ${(grandTotalCompressed/1024/1024).toFixed(2)} MB`);
    
    if (grandTotalOriginal > 0) {
        const totalReduction = ((grandTotalOriginal - grandTotalCompressed) / grandTotalOriginal) * 100;
        console.log(`总体减少: ${totalReduction.toFixed(1)}%`);
        console.log(`节省空间: ${((grandTotalOriginal - grandTotalCompressed)/1024/1024).toFixed(2)} MB`);
    }
    
    console.log('='.repeat(60));
    console.log('图片优化完成！');
    console.log('='.repeat(60));
}

main().catch(console.error);
