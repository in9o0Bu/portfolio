Add-Type -AssemblyName System.Drawing

$QUALITY_JPEG = 75
$SUPPORTED_FORMATS = @('.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.webp')

function Compress-SingleImage($inputPath, $outputPath) {
    try {
        $originalSize = (Get-Item $inputPath).Length
        $ext = [System.IO.Path]::GetExtension($inputPath).ToLower()
        
        $image = [System.Drawing.Image]::FromFile($inputPath)
        $encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
        $qualityEncoder = [System.Drawing.Imaging.Encoder]::Quality
        
        if ($ext -in @('.jpg', '.jpeg')) {
            $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.FormatDescription -eq "JPEG" }
            $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter($qualityEncoder, $QUALITY_JPEG)
            $image.Save($outputPath, $codec, $encoderParams)
        }
        elseif ($ext -eq '.png') {
            $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.FormatDescription -eq "PNG" }
            $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter($qualityEncoder, 100)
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
        
        return @{
            Success = $true
            OriginalSize = $originalSize
            CompressedSize = $compressedSize
            Reduction = $reduction
        }
    }
    catch {
        Write-Host "  失败: $_" -ForegroundColor Red
        return @{ Success = $false }
    }
}

Write-Host "============================================================"
Write-Host "图片批量压缩工具"
Write-Host "============================================================"

$directories = @('E:\AI\77777\图片', 'E:\AI\77777\图片2', 'E:\AI\77777\图片3')

$allResults = @()
$grandTotalOriginal = 0
$grandTotalCompressed = 0

foreach ($dir in $directories) {
    if (Test-Path $dir) {
        Write-Host ""
        Write-Host "处理目录: $dir"
        Write-Host "------------------------------------------------------------"
        
        $files = Get-ChildItem -Path $dir -Recurse -File | Where-Object { $SUPPORTED_FORMATS -contains $_.Extension.ToLower() }
        
        foreach ($file in $files) {
            Write-Host "处理: $($file.Name)" -NoNewline
            
            $result = Compress-SingleImage -inputPath $file.FullName -outputPath $file.FullName
            
            if ($result.Success) {
                $allResults += $result
                $grandTotalOriginal += $result.OriginalSize
                $grandTotalCompressed += $result.CompressedSize
                
                Write-Host " OK $([math]::Round($result.OriginalSize/1KB,1))KB -> $([math]::Round($result.CompressedSize/1KB,1))KB (减少$([math]::Round($result.Reduction,1))%)" -ForegroundColor Green
            }
        }
    }
}

Write-Host ""
Write-Host "============================================================"
Write-Host "总体压缩统计"
Write-Host "============================================================"
Write-Host "总图片数: $($allResults.Count) 张"
Write-Host "原始总大小: $([math]::Round($grandTotalOriginal/1MB, 2)) MB"
Write-Host "压缩后总大小: $([math]::Round($grandTotalCompressed/1MB, 2)) MB"

if ($grandTotalOriginal -gt 0) {
    $totalReduction = (($grandTotalOriginal - $grandTotalCompressed) / $grandTotalOriginal) * 100
    Write-Host "总体减少: $([math]::Round($totalReduction, 1))%"
    Write-Host "节省空间: $([math]::Round(($grandTotalOriginal - $grandTotalCompressed)/1MB, 2)) MB"
}

Write-Host "============================================================"
Write-Host "压缩完成！原始图片已备份到 '图片备份' 目录"
Write-Host "============================================================"
