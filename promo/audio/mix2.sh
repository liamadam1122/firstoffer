#!/bin/bash
# Mix the placed voice (voice.wav) with music + sfx, two versions, two-pass loudnorm to -14 LUFS.
set -e
VO="highpass=f=70,deesser=i=0.4,equalizer=f=160:t=q:w=1:g=1.5,equalizer=f=4200:t=q:w=1.4:g=1.5,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=2"
pre() { ffmpeg -loglevel error -y "$@"; }
pre -i voice.wav -i music.wav -i sfx.wav -filter_complex "[0]$VO,asplit=2[v][key];[1]volume=0.17[m];[m][key]sidechaincompress=threshold=0.02:ratio=8:attack=10:release=300[md];[v]pan=stereo|c0=c0|c1=c0[vs];[vs][md][2]amix=inputs=3:normalize=0[o]" -map "[o]" -ar 48000 pre_music.wav
pre -i voice.wav -i sfx.wav -filter_complex "[0]$VO,pan=stereo|c0=c0|c1=c0[vs];[1]volume=0.8[s];[vs][s]amix=inputs=2:normalize=0[o]" -map "[o]" -ar 48000 pre_only.wav
for n in music only; do
  J=$(ffmpeg -hide_banner -i pre_$n.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
  get() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
  ffmpeg -loglevel error -y -i pre_$n.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true" -ar 48000 final_$n.wav
done
