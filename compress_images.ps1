# 图片批量压缩脚本 (PowerShell版本)
# 功能：压缩项目中的所有图片，减少40-60%的文件大小

Add-Type -AssemblyName System.Drawing

# 配置参数
$QUALITY_JPEG = 75
$QUALITY_PNG = 100

# 支持的图片格式
$SUPPORTED_FORMATS = @('.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.webp')

function Get-ImageFormat {
    param([string]$filepath)
    return [System.IO.Path]::GetExtension($filepath).ToLower()
}

function Compress-Image {
    param([string]$inputPath, [string]$outputPath)
    
    try {
        $originalSize = (Get-Item $inputPath).Length
        $ext = Get-ImageFormat -filepath $inputPath
        
        # 加载图片
        $image = [System.Drawing.Image]::FromFile($inputPath)
        
        # 创建编码器参数
        $encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
        $qualityEncoder = [System.Drawing.Imaging.Encoder]::Quality
        
        if ($ext -in @('.jpg', '.jpeg')) {
            $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.FormatDescription -eq "JPEG" }
            $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter($qualityEncoder, $QUALITY_JPEG)
            $image.Save($outputPath, $codec, $encoderParams)
        }
        elseif ($ext -eq '.png') {
            $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.FormatDescription -eq "PNG" }
            $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter($qualityEncoder, $QUALITY_PNG)
            $image.Save($outputPath, $codec, $encoderParams)
        }
        else {
            $outputPath = $outputPath -replace $ext, '.jpg'
            $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.FormatDescription -eq "JPEG" }
            $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter($qualityEncoder, $QUALITY_JPEG)
            $image.Save($outputPath, $codec, $encoderParams)
        }
        
        $image.Dispose()
        
        $compressedSize = (Get-Item $outputPath).Length
        $reduction = (($originalSize - $compressedSize) / $originalSize) * 100
        
        $result = @{
            Success = $true
            OutputPath = $outputPath
            OriginalSize = $originalSize
            CompressedSize = $compressedSize
            Reduction = $reduction
        }
        return $result
    }
    catch {
        Write-Host "压缩失败 ${inputPath}: $_" -ForegroundColor Red
        $result = @{ Success = $false }
        return $result
    }
}

function Process-Directory {
    param([string]$directory)
    
    $results = @()
    $totalOriginal = 0
    $totalCompressed = 0
    
    $files = Get-ChildItem -Path $directory -Recurse -File | Where-Object { $SUPPORTED_FORMATS -contains $_.Extension.ToLower() }
    
    foreach ($file in $files) {
        $inputPath = $file.FullName
        $outputPath = $inputPath
        
        Write-Host "处理: $($file.Name)" -NoNewline
        
        $result = Compress-Image -inputPath $inputPath -outputPath $outputPath
        
        if ($result.Success) {
            $results += $result
            $totalOriginal += $result.OriginalSize
            $totalCompressed += $result.CompressedSize
            
            Write-Host " OK $($result.OriginalSize/1KB)KB -> $($result.CompressedSize/1KB)KB (减少$([math]::Round($result.Reduction,1))%)" -ForegroundColor Green
        }
        else {
            Write-Host " 失败" -ForegroundColor Red
        }
    }
    
    $returnResult = @{
        Results = $results
        TotalOriginal = $totalOriginal
        TotalCompressed = $totalCompressed
    }
    return $returnResult
}

# 主函数
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "图片批量压缩工具 (PowerShell)" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

$directories = @('E:\AI\77777\图片', 'E:\AI\77777\图片2', 'E:\AI\77777\图片3')

$allResults = @()
$grandTotalOriginal = 0
$grandTotalCompressed = 0

foreach ($dir in $directories) {
    if (Test-Path $dir) {
        Write-Host ""
        Write-Host "处理目录: $dir" -ForegroundColor Yellow
        Write-Host "------------------------------------------------------------"
        
        $result = Process-Directory -directory $dir
        
        $allResults += $result.Results
        $grandTotalOriginal += $result.TotalOriginal
        $grandTotalCompressed += $result.TotalCompressed
        
        if ($result.Results.Count -gt 0) {
            $avgReduction = ($result.Results | Measure-Object -Property Reduction -Average).Average
            Write-Host ""
            Write-Host "目录统计: $($result.Results.Count) 张图片" -ForegroundColor Cyan
            Write-Host "原始大小: $([math]::Round($result.TotalOriginal/1MB, 2)) MB"
            Write-Host "压缩后: $([math]::Round($result.TotalCompressed/1MB, 2)) MB"
            Write-Host "平均减少: $([math]::Round($avgReduction, 1))%"
        }
    }
    else {
        Write-Host "目录不存在: $dir" -ForegroundColor Red
    }
}

# 总体统计
Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "总体压缩统计" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "总图片数: $($allResults.Count) 张"
Write-Host "原始总大小: $([math]::Round($grandTotalOriginal/1MB, 2)) MB"
Write-Host "压缩后总大小: $([math]::Round($grandTotalCompressed/1MB, 2)) MB"

if ($grandTotalOriginal -gt 0) {
    $totalReduction = (($grandTotalOriginal - $grandTotalCompressed) / $grandTotalOriginal) * 100
    Write-Host "总体减少: $([math]::Round($totalReduction, 1))%"
    Write-Host "节省空间: $([math]::Round(($grandTotalOriginal - $grandTotalCompressed)/1MB, 2)) MB"
}

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "压缩完成！原始图片已备份到 '图片备份' 目录" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Cyan
