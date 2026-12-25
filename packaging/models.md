# Offline language data

SciPlot Desktop includes English and Simplified Chinese language data from [Tesseract tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast) under Apache License 2.0. The license accompanies the files in models/tessdata.

The local English to Chinese model is the [Argos Translate](https://github.com/argosopentech/argos-translate) package translate-en_zh-1_9. The underlying [OPUS-MT model](https://github.com/Helsinki-NLP/Opus-MT) is credited to Jörg Tiedemann and Santhosh Thottingal, *OPUS-MT — Building open translation services for the World*, 2020, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The original package README and metadata accompany its unmodified SentencePiece and CTranslate2 data. SciPlot runs local inference and supplies its own segmentation and glossary. The unused Stanza data is omitted.
