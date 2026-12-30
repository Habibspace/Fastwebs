# Typography V2 — font provenance and candidate decisions

Reviewed 30 December 2026. This milestone adds nine active families, preserving all 17 prior active families and the 12 prior pairings. All nine additions have original SIL Open Font License 1.1 source evidence. This is an engineering provenance record, not bespoke legal advice. OFL permits embedding and distribution with software provided the license/copyright notice stays with the fonts; do not sell fonts separately, change reserved font names or distribute modified versions under a different license. No third-party demo binaries were downloaded.

## Selected original releases

| Family | Official publisher and source | Supported selections / justification |
|---|---|---|
| Ortica Linear | Collletttivo, [pinned release tree](https://github.com/collletttivo/ortica/tree/27bf44d3ea5057b7abcd09a8922d43d0b37a4f06) · [license](https://github.com/collletttivo/ortica/blob/27bf44d3ea5057b7abcd09a8922d43d0b37a4f06/LICENSE.txt) | 300/400/700; characterful linear serif. Angular Bold is a separate aesthetic not needed for this release. |
| Ronzino | Collletttivo, [pinned release tree](https://github.com/collletttivo/ronzino/tree/24df8cdde479fef13948de629c3b10849e1dffb5) · [license](https://github.com/collletttivo/ronzino/blob/24df8cdde479fef13948de629c3b10849e1dffb5/LICENSE.txt) | 400/500/700 with matching obliques. The repository README mentions Workhorse, but the exact WOFF2 filenames and font metadata identify Ronzino; use those, not a guessed name. |
| Apfel Grotezk | Collletttivo (Luigi Gorlero), [pinned release tree](https://github.com/collletttivo/apfel-grotezk/tree/f245716309ac7f4e6228fb994102252bd660510d) · [license](https://github.com/collletttivo/apfel-grotezk/blob/f245716309ac7f4e6228fb994102252bd660510d/LICENSE.txt) | Regular 400, Mittel 500, Fett 700, Satt 800. The Brukt style is intentionally deferred. |
| Bricolage Grotesque | Mathieu Triay, [Google Fonts official package](https://github.com/google/fonts/tree/main/ofl/bricolagegrotesque) | Normal variable 400–800 selected, optical size 12–96; expressive studio typography. |
| Italiana | Santiago Orozco, [official package](https://github.com/google/fonts/tree/main/ofl/italiana) | Single normal 400, striking luxury serif; no invented weight or use as default body face. |
| Unbounded | NaN, [official package](https://github.com/google/fonts/tree/main/ofl/unbounded) | Normal variable 400–800 selected, wide futuristic/architectural headlines. |
| Gloock | Duarte Pinto, [official package](https://github.com/google/fonts/tree/main/ofl/gloock) | Single normal 400, high contrast dramatic editorial. |
| Young Serif | Bastien Sozeau, [official package](https://github.com/google/fonts/tree/main/ofl/youngserif) | Single normal 400, warm distinctive display serif. |
| Spectral | Production Type, [official package](https://github.com/google/fonts/tree/main/ofl/spectral) | Curated normal 400/500/600/700 and 400 italic; body editorial reading. |

For foundry files, the shipped WOFF2 bytes were checked against the Git blob SHA at the named revision, and the actual browser-facing family/weight/style metadata was checked using fontconfig. No conversion or subsetting by Fastwebs. The original licenses are included alongside the corresponding family files under public/fonts/curated. For the six Google Fonts additions, each exact OFL.txt and METADATA.pb were read from the official Google Fonts repository; the license copies are retained in public/fonts/curated. The official Google CSS2 WOFF2 subsets are served byte-for-byte without further conversion, preserving original weights and Unicode-range rules. Each selected family resolves its own small faces.css stylesheet; the catalogue and unchanged legacy templates fetch none of these new assets. Exact source URLs and SHA-256 hashes are in typography-v2-google-font-sources.json; pinned Collletttivo blob hashes are in typography-v2-foundry-font-sources.json. Browser fallback is not a claim of native Bengali, Arabic, or other unsupported script coverage.

## Curated pairings

- Botanical Editorial: Ortica Linear + Ronzino (architecture, design).
- Soft Modernism: Apfel Grotezk + Ronzino (contemporary creative).
- Luxury Atelier: Italiana + Manrope (luxury, hospitality).
- Creative Workshop: Bricolage Grotesque + DM Sans (creative studios).
- Future Cinema: Unbounded + Instrument Sans (futuristic/cinematic).
- Dramatic Editorial: Gloock + Manrope (editorial, property).
- Boutique Character: Young Serif + DM Sans (boutique stores, hospitality).
- Editorial Reading: Apfel Grotezk + Spectral (long-form, professional portfolios).

Priority B candidates inspected in official Google Fonts OFL and metadata but not activated: Prata (400; very similar luxury category to Bodoni Moda/Gloock), DM Serif Display (400 normal/italic; overlaps the editorial serif selection), Archivo Black (400; overlaps Anton/Bebas Neue/Unbounded emphasis), Epilogue (variable 100–900 normal/italic; existing Manrope, Instrument Sans and Ronzino give sufficient sans choice). Keep them for specific requests rather than increasing the default library.

## User-originated candidates kept separate

The links below are foundry/creator pages where identifiable, publisher-authorized listings or discovery evidence where clearly marked. None establishes sufficient unrestricted SaaS embedding/redistribution of the exact desired file except the distinct Google Praise family (not selected). Unverified identities remain explicitly unresolved rather than guessed. No new font from this table is bundled.

| Candidate | Creator / identified source and styles | Decision |
|---|---|---|
| SK Modernist | Sean Kane Design, [creator's store](https://seankanedesign.gumroad.com/l/sk-modernist); light, regular, bold, monospaced. | Separate font license terms; free usage/desktop licence not proof of SaaS redistribution; defer. |
| Project Blackbird | Likely Projekt Blackbird by Leonit Gashi / Kulturë Type, [creator release](https://kulture.gumroad.com/l/PqfaR); original grotesque, single-style reports; alternate serif version ambiguity. | No verified SaaS redistribution permission for exact requested edition; defer. |
| Akony | [Creator release page](https://grinfleim.gumroad.com/l/AKONY), uppercase condensed display; conflicting creator attributions across mirrors. | No confirmed exact-file SaaS distribution grant; defer. |
| Simplify | Burhan Adiatma / Pentagonistudio, [publisher listing](https://www.myfonts.com/collections/simplify-font-pentagonistudio); regular display serif. | A restricted personal demo and separate licence product, not an OFL release. |
| Metguy Behon | Closest verified title is Metguy Behope by Heru Utama Putra / Timelesstype Studio, [publisher listing](https://www.myfonts.com/collections/metguy-behope-font-timelesstype-studio). Exact requested identity/style inventory unconfirmed. | Do not substitute without clarification of exact family and licence; defer. |
| Ribery | ErmediaStudio, [official store](https://ermediastudio.com/product/ribery-unique-serif-font/); display serif, regular indicated. | Licensed commercial product; no evidence of SaaS redistribution rights. |
| Mileast | Muhamad Yusron Billah / Sronstudio, [publisher listing](https://www.myfonts.com/collections/mileast-font-sronstudio); display serif, style count not confirmed from official file. | Commercial licensing required; no broad SaaS permission confirmed. |
| Praise | The Google family by Rob Leuschke, [official source](https://github.com/googlefonts/praise-script); one regular script style. Exact identity of user's Praise is unconfirmed; a different commercial Typebae family also exists. | OFL Google alternative is a possible accent-only candidate, not a strong general headline/body choice. |
| America Night | Closest found America Nights personal/demo commercial serif [author listing](https://www.dafont.com/america-nights.font); exact identity/creator and style inventory not established. | Do not assume singular/plural font is the same. |
| Alkon | yaqublekker, [creator's full version listing](https://creativemarket.com/yaqublekker/291161905-Alkon-Modern-Serif-Typeface); regular serif. | Demo personal-use; separate paid licence necessary, no SaaS permission given. |
| Vorlesta | Flawless And Co, [official store](https://flawlessand.co/vorlesta-2/); retro serif, regular listing. | Commercial product with no verified redistribution grant. |
| Zagora | Name collision: CastleType commercial [listing](https://www.myfonts.com/collections/zagora-font-castletype) and ergibi studio's [personal demo](https://www.dafont.com/zagora.font). Exact style/creator not resolved. | Do not download an ambiguous family. |
| Zasline | Heru Utama Putra / Letterena Studios, [official store](https://www.letterena.com/product/zasline); display serif. | Separate commercial license; exact SaaS embedding/redistribution not confirmed. |
| Alikro | ErmediaStudio, [official store](https://ermediastudio.com/product/alikro-modern-minimalist-serif/); display serif. | Restricted demo/full licence; no SaaS redistribution grant found. |
| Faiten | Aqeel Art Studio, [official store](https://aqeelartstudio.com/product/faiten-modern-serif-font/); ligature display serif. | Full licence required; no verified SaaS right. |
| Begies | Sronstudio, [publisher listing](https://www.myfonts.com/collections/begies-font-sronstudio); serif, exact style inventory unconfirmed. | Separate commercial licence, no SaaS redistribution evidence. |
| Cash and Money | No exact trustworthy creator/release established from the supplied name. | Defer; no mirror downloads or speculation. |
| Firglen | Discovery listings attribute a regular 2024 display serif to Arfianto; original creator distribution/licence not established. | Defer; no verified rights. |
| Grise | Oshtru / VectorKiss, [creator specimen](https://www.behance.net/gallery/178991525/Grise-Display-Serif-Variable-Font), [commercial listing](https://creativemarket.com/VectorKiss/42208168-Grise-Variable-Serif-%2818-Fonts%29); variable width/weight. | Trial not a redistribution licence; defer. |
| Qolara Serif | VampStudio, [official store](https://vampfonts.com/shop/qolara/); regular serif with alternates. | Personal demo and separately licensed full product; no broad SaaS rights established. |

### Further discovery
[Collletttivo Necto Mono](https://github.com/collletttivo/necto-mono) (OFL repository, future technical/architectural accent niche); [Velvetyne](https://velvetyne.fr/) (Basteleur/Pilowlava would be very niche editorial/experimental, exact release and terms to inspect if chosen); [Open Foundry Libre Baskerville](https://open-foundry.com/fonts/libre-baskerville) (credible discovery source, readable text serif, overlaps Spectral). Open Foundry itself explicitly defers to original project terms. The current nine additions are sufficient, so none of these further discovery candidates was downloaded. Existing ITF-licensed local Clash/General files and four deferred Fontshare entries are unchanged; no new distribution rights are asserted for them.
