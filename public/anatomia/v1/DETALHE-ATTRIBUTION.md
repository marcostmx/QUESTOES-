# Créditos do corpo detalhado (A Bússola MED)

**BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.**

- Licença: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html (atualizada em 27/02/2025) e https://creativecommons.org/licenses/by/4.0/
- Base: BodyParts3D 4.0 (`isa_BP3D_4.0_obj_99.zip`), corpo masculino adulto de referência.
- Publicação: Mitsuhashi et al. (2009), *BodyParts3D: 3D structure database for anatomical concepts*. https://doi.org/10.1093/nar/gkn613

**Geometria já preparada para o navegador pelo human-atlas** (https://github.com/ashemag/human-atlas, commit `1c38bf35c254a891200d3cedecfd57abebe83d8d`, código MIT, dados CC BY 4.0): eixos e unidades em metros com y para cima, malhas simplificadas com o meshoptimizer (erro relativo de 0,2% por estrutura), normais quantizadas.

**O que a Bússola mudou (tools/med-models/detail):**

- *Esqueleto* (`build-skeleton.mjs`, desde a 1.1.0): ficaram só os ossos, os dentes, as cartilagens costais e os discos intervertebrais (os músculos, a gengiva e as cartilagens da laringe e do nariz que a origem punha no esqueleto saíram); as malhas de cada conceito da FMA viraram um nó só; a malha repetida na origem entrou uma vez; quantização e compressão meshopt para o glTF; nomes em português pela Terminologia Anatômica (SBA, 2001), feitos por regra e a revisar por alguém da área.
- *Músculos, órgãos, vasos, nervos e ligamentos* (`build-systems.mjs`, desde a 1.2.0): cada peça foi para um sistema pelos conceitos da FMA (e não pelo sistema da origem), e ganhou o grupo do modelo de hoje (open-anatomy-3d) em que ela se encaixa, pela posição; as malhas de cada conceito da FMA viraram uma peça só, e as peças de cada sistema, uma malha só, com o índice da peça em cada vértice; a pele, os cabelos e os pelos ficaram de fora (fica a pele de hoje); quantização e compressão meshopt; cores por sistema; nomes em português, espanhol e francês no app (a revisar por alguém da área).

Para estudo, não para diagnóstico. O BodyParts3D é um corpo masculino de referência: não traz todas as estruturas (o cóccix, o parênquima do pulmão, a tireoide e os nervos dos membros, por exemplo, não estão) nem as variações anatômicas.
