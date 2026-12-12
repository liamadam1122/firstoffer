#!/bin/bash
# usage: cut.sh out.mp4 start:end start:end ...
SRC=/tmp/rel/firstoffer-reel-v3.mp4; OUT=$1; shift
f=""; c=""; i=0
for seg in "$@"; do s=${seg%:*}; e=${seg#*:}; d=$(echo "$e-$s" | bc)
 f+="[0:v]trim=$s:$e,setpts=PTS-STARTPTS[v$i];[0:a]atrim=$s:$e,asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st=$(echo "$d-0.04"|bc):d=0.04[a$i];"
 c+="[v$i][a$i]"; i=$((i+1)); done
ffmpeg -v error -y -i $SRC -filter_complex "${f}${c}concat=n=$i:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart $OUT
