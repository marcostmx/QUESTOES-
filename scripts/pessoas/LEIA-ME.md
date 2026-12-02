# Pessoas realistas (public/pessoas/v2)

Geradas com o [humanforge](https://www.npmjs.com/package/humanforge) 0.9.0 (MIT) sobre os assets do
MakeHuman/MPFB2 (CC0), baixados de `raw.githubusercontent.com/abdulrehman043/humanforge/v0.9.0/assets/human`.

1. Copie `src/` do pacote humanforge para `.tmp-humanforge/src` e `gerar.txt` para `.tmp-humanforge/gerar.ts`.
2. Sirva os assets numa porta local e, no navegador do app em modo dev, importe `/.tmp-humanforge/gerar.ts`:
   `await m.iniciar(urlDosAssets)` e `await m.exportar(config)` para cada pessoa de `elenco.json`
   (`jaleco`, `calca` e `top` são roupas modeladas aqui, a partir do corpo).
3. Otimize: `npx tsx scripts/pessoas-otimizar.ts <pasta-dos-glb> public/pessoas/v2`.

Ao trocar as pessoas, mude a pasta para a próxima versão (`v3`…) (o cache offline guarda `/pessoas/vN` para sempre).
