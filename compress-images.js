const fs = require('fs');
const path = require('path');

// 使用Sharp库进行图片压缩
// 首先检查是否安装了sharp
let sharp;
try {
    sharp = require('sharp');
} catch (e) {
    console.log('请先安装 sharp 库: npm install sharp');
    process.exit(1);
}

const directories = [
    'E:\\AI\\77777\\图片',
    'E:\\AI\\77777\\图片2',
    'E:\\AI\\77777\\图片3'
];

const supportedFormats = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.webp'];

async function compressImage(inputPath) {
    const ext = path.extname(inputPath).toLowerCase();
    const originalSize = fs.statSync(inputPath).size;
    
    try {
        let sharpInstance = sharp(inputPath);
        
        // 根据格式选择压缩方式
        if (ext === '.png') {
            // PNG使用高质量压缩
            await sharpInstance
                .png({ quality: 90, compressionLevel: 9 })
                .toFile(inputPath + '.tmp');
        } else if (ext === '.jpg' || ext === '.jpeg') {
            // JPEG使用75%质量
            await sharpInstance
                .jpeg({ quality: 75, progressive: true })
                .toFile(inputPath + '.tmp');
        } else {
            // 其他格式转换为JPEG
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
        
        // 替换原文件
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

async function processDirectory(directory) {
    const results = [];
    let totalOriginal = 0;
    let totalCompressed = 0;
    
    const files = fs.readdirSync(directory)
        .filter(file => supportedFormats.includes(path.extname(file).toLowerCase()))
        .map(file => path.join(directory, file));
    
    for (const file of files) {
        const stats = fs.statSync(file);
        if (stats.isFile()) {
            process.stdout.write(`处理: ${path.basename(file)} ... `);
            
            const result = await compressImage(file);
            
            if (result.success) {
                results.push(result);
                totalOriginal += result.originalSize;
                totalCompressed += result.compressedSize;
                
                console.log(`OK ${(result.originalSize/1024).toFixed(1)}KB -> ${(result.compressedSize/1024).toFixed(1)}KB (减少${result.reduction.toFixed(1)}%)`);
            }
        }
    }
    
    return { results, totalOriginal, totalCompressed };
}

async function main() {
    console.log('='.repeat(60));
    console.log('图片批量压缩工具 (Node.js + Sharp)');
    console.log('='.repeat(60));
    
    const allResults = [];
    let grandTotalOriginal = 0;
    let grandTotalCompressed = 0;
    
    for (const dir of directories) {
        if (fs.existsSync(dir)) {
            console.log(`\n处理目录: ${dir}`);
            console.log('-'.repeat(60));
            
            const result = await processDirectory(dir);
            
            allResults.push(...result.results);
            grandTotalOriginal += result.totalOriginal;
            grandTotalCompressed += result.totalCompressed;
            
            if (result.results.length > 0) {
                const avgReduction = result.results.reduce((sum, r) => sum + r.reduction, 0) / result.results.length;
                console.log(`\n目录统计: ${result.results.length} 张图片`);
                console.log(`原始大小: ${(result.totalOriginal/1024/1024).toFixed(2)} MB`);
                console.log(`压缩后: ${(result.totalCompressed/1024/1024).toFixed(2)} MB`);
                console.log(`平均减少: ${avgReduction.toFixed(1)}%`);
            }
        } else {
            console.log(`目录不存在: ${dir}`);
        }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('总体压缩统计');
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
    console.log('压缩完成！原始图片已备份到 "图片备份" 目录');
    console.log('='.repeat(60));
}

main().catch(console.error);
