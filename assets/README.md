# Assets pendentes (bloqueados)

Documentação apenas — não é um asset servido pela página (não referenciado em `index.html`/CSS, não é varrido pelo harness de QA).

Dois assets do Task 13 (brief `.superpowers/sdd/2026-09-09-lp-scrollcraft/task-13-brief.md`,
Steps 1–2) dependiam do MCP Higgsfield para geração de vídeo/imagem. A conta está no plano
free com 0 créditos, então a geração foi bloqueada — nenhuma imagem/vídeo stock foi usada
como substituto. O design não depende deles: o brilho âmbar da hero já é renderizado pelo
shader OGL (`js/spark.js`); o vídeo era apenas uma camada atmosférica adicional atrás dele.

## 1. Vídeo de fundo da hero

- **Destino final:** `assets/hero/loop.mp4` (≤ 2MB, mudo, loop) + poster `assets/hero/poster.avif`
- **Prompt (Higgsfield `generate_video`):**
  > Cinematic macro shot in near-total darkness. Slow-drifting dust motes catching a single
  > warm amber light beam from above, soft bokeh, shallow depth of field, subtle volumetric
  > fog, no people, no text, no objects, seamless loop, 8 seconds, 16:9, film grain.
- **Como plugar depois de gerado:**
  1. Baixe o MP4 gerado.
  2. Se > 2MB, recomprima:
     ```
     ffmpeg -i in.mp4 -vf scale=1280:-2 -c:v libx264 -crf 30 -an -movflags +faststart assets/hero/loop.mp4
     ```
     (`brew install ffmpeg` se necessário)
  3. Gere o poster a partir do próprio vídeo:
     ```
     ffmpeg -i assets/hero/loop.mp4 -frames:v 1 _qa/raw/poster.png
     node _qa/img.mjs _qa/raw/poster.png assets/hero/poster.avif 1600
     ```
  4. Em `index.html`, dentro de `<video class="hero__video" ...>`, adicione:
     ```html
     <source src="assets/hero/loop.mp4" type="video/mp4">
     ```
     e o atributo `poster="assets/hero/poster.avif"` na própria tag `<video>`.
     Nenhuma mudança de JS é necessária — o elemento já existe e já está estilizado
     (`css/sections.css` → `.hero__video`).

## 2. Textura de papel do ato "ideia"

- **Destino final:** `assets/ideia/paper.avif` (≤ 400KB, via `_qa/img.mjs`)
- **Prompt (Higgsfield `generate_image`):**
  > Extreme close-up of dark charcoal paper texture with faint pencil sketch lines and a
  > single warm amber highlight at the edge, moody, minimal, no text.
- **Como plugar depois de gerado:**
  1. Baixe o PNG/JPG gerado.
  2. Converta e comprima:
     ```
     node _qa/img.mjs <arquivo-baixado> assets/ideia/paper.avif 1600
     ```
  3. Em `css/sections.css`, no bloco do ato 01, adicione:
     ```css
     .act--ideia {
       background: url(../assets/ideia/paper.avif) center / cover no-repeat;
     }
     .act--ideia::before {
       content: '';
       position: absolute;
       inset: 0;
       background: color-mix(in srgb, var(--ink) 78%, transparent);
       z-index: 0;
     }
     .ideia__wrap, .ideia__layers {
       position: relative;
     }
     ```
     (`.ideia__wrap`/`.ideia__layers` já devem ter `z-index: 1`/`2` definidos, acima do `::before`.)

## Quando os créditos Higgsfield voltarem

Rode os dois passos acima, confirme tamanhos com `du -k assets/hero/* assets/ideia/*`,
rode `npm run qa:check` e os asserts em `_qa/asserts/*.mjs` para garantir que nada quebrou,
e commite normalmente.
