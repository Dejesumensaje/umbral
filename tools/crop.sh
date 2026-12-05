#!/bin/zsh
R=docs/design/references
crop(){ # piso file name x y w h
  mkdir -p artifacts/refs/$1
  sips -c $7 $6 --cropOffset $5 $4 "$R/$2" --out artifacts/refs/$1/$name.png >/dev/null 2>&1
}
doit(){ # piso file ; then 9 boxes "x y w h"
  p=$1; f=$2; shift 2
  names=(nivel paleta materiales tileset daniel animaciones amenaza props momentos)
  i=1
  for b in "$@"; do
    set -- ${=b}; name=$names[$i]; crop $p "$f" $name $1 $2 $3 $4; i=$((i+1)); set --
  done
}
doit piso-1a "Piso 1_ Lobby y Administración.png" "328 60 868 440" "12 285 298 130" "12 422 298 118" "12 548 600 165" "612 548 255 165" "877 548 355 165" "1240 548 292 165" "12 725 502 255" "522 725 690 250"
doit piso-1b "Donde Mueren Las Luces_ Piso 1.png" "328 60 868 440" "12 285 298 130" "12 422 298 118" "12 548 600 165" "612 548 255 165" "877 548 355 165" "1240 548 292 165" "12 725 502 255" "522 725 690 250"
doit piso-3 "Industrial Service Floor Infographic.png" "335 62 835 438" "12 285 298 130" "12 422 298 112" "12 545 590 155" "600 545 240 155" "850 545 372 155" "1232 545 300 155" "12 710 502 278" "514 710 690 280"
doit piso-4 "Infografía pixel art_ Planta quemada.png" "333 62 862 438" "12 285 298 145" "12 432 298 105" "12 545 590 158" "605 545 245 158" "848 545 372 158" "1230 545 302 158" "12 716 492 260" "514 716 680 260"
doit piso-5 "Rooftop Threshold_ Where Lights Die.png" "328 58 862 450" "12 280 298 148" "12 428 298 110" "12 552 585 140" "607 552 268 140" "880 552 328 140" "1218 552 315 140" "12 705 468 278" "485 705 705 278"
