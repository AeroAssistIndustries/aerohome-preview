#!/bin/bash
# join.sh PICTURES OUT.mp4 [WIDTH] [CRF] : one seamless lap, H.264, 30 pictures a second, no sound, starts while it loads
set -e
W=${3:-2560}; Q=${4:-25}
ffmpeg -v error -y -framerate 30 -i "$1/%04d.jpg" -vf "scale=$W:-2:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset slow -crf $Q -profile:v high -g 60 -bf 3 -x264-params "aq-mode=3:aq-strength=0.9" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart -an "${2%.mp4}.part.mp4"
mv "${2%.mp4}.part.mp4" "$2"; ls -la "$2"; ffprobe -v error -show_entries stream=width,height,nb_frames,duration,bit_rate -of csv=p=0 "$2"
