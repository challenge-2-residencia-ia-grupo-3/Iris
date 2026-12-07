# Fixtures Multimodais E2E (`frontend/e2e/fixtures`)

Os arquivos desta pasta são usados exclusivamente pelos testes E2E automatizados (`frontend/e2e/smoke.mjs`) para exercitar os fluxos multimodais da Plataforma Íris no CI e localmente.

**Conformidade LGPD / Privacy by Design (`RNF-01`, `RNF-02`):** todos os artefatos abaixo são **100% sintéticos e fictícios** — não contêm voz real de pessoas, biometria, nomes próprios, dados escolares reais nem rótulos clínicos.

| Arquivo | Tipo | Origem | Conteúdo |
|---|---|---|---|
| `atividade_ocr.png` | Imagem PNG (`1200×520`, RGB) | **Gerada sinteticamente** (texto preto sobre fundo branco de alto contraste, sem fotos ou scans reais). | Atividade escolar fictícia de Ciências (6º ano) com 2 questões sobre fotossíntese para validação de OCR (`POST /api/v1/materials/upload` com Tesseract `por`). |
| `observacao_voz_ptbr.wav` | Áudio WAV (PCM 16-bit, mono, 16 kHz, 9,93 s) | **Voz sintética (TTS)** gerada localmente via sintetizador de fala PT-BR (Windows SAPI / `WAVEFORMATEX`), sem gravação humana e sem metadados `LIST`/`INFO`. | *"O aluno responde só a primeira parte e esquece de responder a segunda. Também abandona a leitura de textos muito longos."* — descreve apenas barreiras funcionais observáveis para validação do Faster-Whisper (`POST /api/v1/audio/transcribe`). |
