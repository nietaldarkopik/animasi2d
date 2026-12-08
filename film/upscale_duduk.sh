#!/bin/bash
# Upscale aset pose duduk/jongkok/kepala sudut (karakter/<k>/duduk) dengan Real-ESRGAN ncnn-vulkan (GPU).
# Hasil: karakter/<k>/duduk/hd/{x2 (badan), x4 (kepala)}. Sumber tidak diubah.
cd "C:/wamp64/www/animasi2d"
EXE=tools/realesrgan/realesrgan-ncnn-vulkan.exe
for k in "$@"; do
  src=karakter/$k/duduk; stage=film/_scratch/hdin_duduk/$k
  rm -rf "$stage"; mkdir -p "$stage/x4" "$stage/x2" "$src/hd/x4" "$src/hd/x2"
  cp $src/${k}_kepala_*.png "$stage/x4/"
  cp $src/${k}_kursi_*.png $src/${k}_sila_*.png $src/${k}_jongkok_*.png "$stage/x2/" 2>/dev/null
  echo "== $k x4 (kepala sudut) $(date +%T)"
  $EXE -i "$stage/x4" -o "$src/hd/x4" -n realesrgan-x4plus-anime -s 4 -f png -j 1:1:1 > /dev/null 2>&1 || echo "GAGAL x4 $k"
  echo "== $k x2 (badan) $(date +%T)"
  $EXE -i "$stage/x2" -o "$src/hd/x2" -n realesr-animevideov3-x2 -s 2 -f png -j 1:1:1 > /dev/null 2>&1 || echo "GAGAL x2 $k"
  ls "$src/hd/x4" | wc -l; ls "$src/hd/x2" | wc -l
done
echo "SELESAI $(date +%T)"
