# Créditos e licenças

| O que | Origem | Licença |
|---|---|---|
| Biblioteca 3D `lib/three.*.min.js` | three.js 0.180.0 | MIT (texto em `lib/three-LICENSE.txt`) |
| Texturas de pedra, basalto, cantaria, chão, areia, madeira, casca, palha e linho (`recursos/texturas`, menos as listadas abaixo) | Poly Haven, obtidas pelo repositório Papyszoo/CC0-Public-Domain-Textures; redimensionadas e clareadas | CC0 |
| Céu `ceu_06.jpg` | Poly Haven, "Kloppenheim 06 (Pure Sky)"; convertido para JPEG, com o horizonte suavizado | CC0 |
| Corpo, rosto, pele, olhos, cabelos, sobrancelhas, cílios, expressões (piscar, boca) e esqueleto das pessoas (`recursos/pessoas`) | Dados do MakeHuman / MPFB2, lidos pelo repositório NastyFFM/HumanGenWeb; modificados | CC0 (dados) |
| Ideia do cálculo de corpo em `ferramentas/humano.py` | Portado de NastyFFM/HumanGenWeb | MIT |
| Roupas, barbas, mechas de cabelo, sandálias, animações, casas, templo, barcos, objetos, árvores, ovelhas, relevo e água | Feitos por código para este jogo | do projeto |
| `arvores.webp` (ramos de figueira e arbustos) | Imagens de folhas do ez-tree 1.1.0, de Daniel Greenheck, recoloridas e recompostas em `ferramentas/arvores.py`; ramos de oliveira, palma e cipreste desenhados pelo mesmo arquivo | MIT (`lib/ez-tree-LICENSE.txt`) e do projeto |
| `silhar.webp`, `silhar_n.webp`, `barro.webp` | Montadas em `ferramentas/arvores.py` a partir de texturas do Poly Haven (rock_boulder_dry, withered_grass, clay_plaster) | CC0 |
| Chão `chao_*.webp`: terra (dirt_floor), relva (leafy_grass), cascalho (rocky_trail_02), rocha (marble_cliff_03), encosta (rocky_terrain) | Poly Haven, obtidas pelo repositório Papyszoo/CC0-Public-Domain-Textures; cor neutralizada e máscara de rocha criada por `ferramentas/texturas_chao.py` | CC0 |
| `folhas.webp`, `agua_ondas.webp`, `rede.webp`, `dobra.webp` | Desenhadas por código em `ferramentas/texturas.py`, `ferramentas/agua.py` e `ferramentas/dobra.py` | do projeto |
| Fontes Marcellus e Alegreya Sans | Google Fonts | SIL OFL 1.1 |

Os retratos em `recursos/retratos` são imagens dos próprios modelos 3D. Nenhuma pessoa real foi usada como modelo.

## O que é registro e o que é imaginação

- As falas são paráfrases dos Evangelhos, com a passagem indicada.
- Vêm de textos ou achados da época: talhas de pedra, casas de basalto em Cafarnaum, barco do lago, tear de pesos, moinho manual, prensa de azeite, túmulo na rocha, figueira brava em Jericó.
- São imaginados: o rosto de Jesus e de todas as pessoas, a disposição das casas, a forma da sinagoga, as cores exatas das roupas, os trabalhadores e viajantes.
- As distâncias foram muito encurtadas, e o templo aparece menor do que era.

## Como os arquivos foram preparados

`ferramentas/` guarda os programas usados uma única vez para gerar pessoas, texturas e retratos. O jogo não precisa deles para funcionar.
