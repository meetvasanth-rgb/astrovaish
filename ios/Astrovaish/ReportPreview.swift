import PDFKit
import SwiftUI

struct AstrovaishReport: Identifiable {
    let url: URL
    var id: URL { url }
}

struct ReportPreview: View {
    let report: AstrovaishReport
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            PDFCanvas(url: report.url)
                .navigationTitle("Astrovaish report")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Done") { dismiss() }
                    }
                    ToolbarItem(placement: .primaryAction) {
                        ShareLink(item: report.url)
                            .accessibilityLabel("Share or save PDF")
                    }
                }
        }
    }
}

private struct PDFCanvas: UIViewRepresentable {
    let url: URL

    func makeUIView(context: Context) -> PDFView {
        let view = PDFView()
        view.displayMode = .singlePageContinuous
        view.autoScales = true
        view.document = PDFDocument(url: url)
        return view
    }

    func updateUIView(_ view: PDFView, context: Context) {}
}
