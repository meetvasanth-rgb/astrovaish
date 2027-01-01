# Shared Astrovaish typography

DM Sans, the existing action-button face, is now used for Latin text across headings, body copy, forms, report cards, navigation, public policy pages and generated PDFs. The Deepam wordmark artwork remains the brand mark.

The website self-hosts its fonts. Native scripts use the same tested companions as the PDFs: Noto Sans Tamil, Noto Sans Devanagari, Manjari for Malayalam, and Hind Guntur for Telugu. Each font's open-source licence is included in assets/fonts. These companions are necessary because DM Sans does not contain those scripts.

PDFKit report renderers share registered regular, bold and italic faces. PDF-lib additions embed DM Sans too, including page numbers and sample labels. Legacy Times/Helvetica report text is replaced. All forty complete fictional samples and their preview images were rebuilt from saved sources without new provider requests or PDF-credit usage. Page counts in the manifest reflect the rebuilt files.

The footer uses the shared font and wraps labels at word boundaries. The report upgrade block measures its title, price and explanatory text together, so font reflow cannot strand a price notice on another page.

Validation covers the five interface languages, mobile widths, sample PDF font dictionaries, regenerated PDF pages, complete sample packaging and the existing report/checkout tests. Previously downloaded PDF files remain static; the template change applies when a PDF is rendered.
