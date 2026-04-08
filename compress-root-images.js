const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const rootImages = [
    'vi.png',
    'logo设计.png',
    'vi1.png',
    'logo-black.png',
    'logo.png'
];

async function compressImage(inputPath) {
    if (!fs.existsSync(inputPath)) {
        console.log(`文件不存在: ${inputPath}`);
        return { success: false };
    }
    
    const ext = path.extname(inputPath).toLowerCase();
    const originalSize = fs.statSync(inputPath).size;
    
    try {
        let sharpInstance = sharp(inputPath);
        
        if (ext === '.png') {
            await sharpInstance
                .png({ quality: 90, compressionLevel: 9 })
                .toFile(inputPath + '.tmp');
        } else if (ext === '.jpg' || ext === '.jpeg') {
            await sharpInstance
                .jpeg({ quality: 75, progressive: true })
                .toFile(inputPath + '.tmp');
        } else {
            const newPath = inputPath.replace(ext, '.jpg');
            await sharpInstance
                .jpeg({ quality: 75, progressive: true })
                .toFile(newPath);
            fs.unlinkSync(inputPath);
            fs.renameSync(newPath, inputPath);
            
            const compressedSize = fs.statSync(inputPath).size;
            const reduction = ((originalSize - compressedSize) / originalSize) * 100;
            return { success: true, originalSize, compressedSize, reduction };
        }
        
        fs.unlinkSync(inputPath);
        fs.renameSync(inputPath + '.tmp', inputPath);
        
        const compressedSize = fs.statSync(inputPath).size;
        const reduction = ((originalSize - compressedSize) / originalSize) * 100;
        
        return { success: true, originalSize, compressedSize, reduction };
    } catch (error) {
        console.error(`  失败: ${error.message}`);
        if (fs.existsSync(inputPath + '.tmp')) {
            fs.unlinkSync(inputPath + '.tmp');
        }
        return { success: false };
    }
}

async function main() {
    console.log('='.repeat(60));
    console.log('根目录图片压缩工具');
    console.log('='.repeat(60));
    
    let totalOriginal = 0;
    let totalCompressed = 0;
    let successCount = 0;
    
    for (const image of rootImages) {
        process.stdout.write(`处理: ${image} ... `);
        
        const result = await compressImage(image);
        
        if (result.success) {
            successCount++;
            totalOriginal += result.originalSize;
            totalCompressed += result.compressedSize;
            
            console.log(`OK ${(result.originalSize/1024).toFixed(1)}KB -> ${(result.compressedSize/1024).toFixed(1)}KB (减少${result.reduction.toFixed(1)}%)`);
        }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('压缩统计');
    console.log('='.repeat(60));
    console.log(`处理图片数: ${successCount} / ${rootImages.length}`);
    console.log(`原始总大小: ${(totalOriginal/1024/1024).toFixed(2)} MB`);
    console.log(`压缩后总大小: ${(totalCompressed/1024/1024).toFixed(2)} MB`);
    
    if (totalOriginal > 0) {
        const totalReduction = ((totalOriginal - totalCompressed) / totalOriginal) * 100;
        console.log(`总体减少: ${totalReduction.toFixed(1)}%`);
        console.log(`节省空间: ${((totalOriginal - totalCompressed)/1024/1024).toFixed(2)} MB`);
    }
    
    console.log('='.repeat(60));
    console.log('压缩完成！');
    console.log('='.repeat(60));
}

main().catch(console.error);
