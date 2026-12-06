#!/bin/zsh
# pixelize de las cuatro tandas + post. Desde un árbol con scripts/assets: KIT=<kit> zsh <kit>/assets/source/tools/daniel-rehacer.sh
K=$KIT/assets/source/kit; O=${R2:-artifacts/ronda-2/kit-daniel}/out
rm -rf $O; mkdir -p $O
node scripts/assets/pixelize.ts $K/daniel-caminar.recortes.json --out $O --palette $K/daniel-paleta.json >/dev/null
node scripts/assets/pixelize.ts $K/daniel-caminar-lampara.recortes.json --out $O --palette $K/daniel-paleta-lampara.json >/dev/null
node scripts/assets/pixelize.ts $K/daniel-vistas-r2.recortes.json --out $O --palette $K/daniel-paleta.json >/dev/null
node scripts/assets/pixelize.ts $K/daniel-vistas-lampara-r2.recortes.json --out $O --palette $K/daniel-paleta-lampara.json >/dev/null
node $KIT/assets/source/tools/daniel-post.mjs $O
ls $O | wc -l
