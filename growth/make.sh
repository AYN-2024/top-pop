#!/bin/bash
# Joins pictures, labels and sound to $OUT/bo-pop-grew.mp4
cd "$(dirname "$0")/.."; export OUT=${OUT:-/tmp/growth}; python3 growth/join.py || exit 1
say() { echo "overlay=x=0:y='$4+90*exp(-(n-$2)/4)*cos((n-$2)/4.5)':enable='between(n,$2,$3)'"; }
N=$(ls $OUT/card | wc -l); N=$((N+732)); E=$(python3 -c "print($N/60)")
ffmpeg -y -v error -framerate 60 -i $OUT/seq/%04d.jpg -i $OUT/say1.png -i $OUT/say2.png -i $OUT/sound0.wav -i $OUT/sound1.wav -i $OUT/sound2.wav -filter_complex "[0:v][1:v]$(say 1 0 97 ${Y1:-285})[a];[a][2:v]$(say 2 640 731 ${Y2:-222}),format=yuv420p[v];[3:a]volume=${G0:-4.5}dB[s0];[4:a]volume=${G1:-5.5}dB[s1];[s0][s1][5:a]amix=inputs=3:normalize=0,afade=t=out:st=$(python3 -c "print($E-.5)"):d=0.5,alimiter=limit=0.8:level=false,aresample=48000[s]" -map '[v]' -map '[s]' -c:v libx264 -preset medium -crf 17 -profile:v high -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 256k -movflags +faststart -t $E $OUT/bo-pop-grew.mp4 && ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration $OUT/bo-pop-grew.mp4 | paste -sd' '
