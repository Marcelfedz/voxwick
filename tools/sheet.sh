# sheet.sh prefix columns width : joins shots/<prefix>*.png into shots/sheet.png
cd "$(dirname "$0")/../shots" && rm -f sheet.png; i=0; rm -rf .s; mkdir .s; for f in $1*.png; do cp "$f" .s/$(printf %03d $i).png; i=$((i+1)); done
ffmpeg -loglevel error -y -i .s/%03d.png -vf "scale=$3:-1,tile=$2x$(( (i + $2 - 1) / $2 ))" -frames:v 1 sheet.png; rm -rf .s
