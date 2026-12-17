import SwiftUI

@main
struct AstrovaishApp: App {
    var body: some Scene {
        WindowGroup {
            AstrovaishScreen()
                .preferredColorScheme(.light)
        }
    }
}

enum AstrovaishTab: String, CaseIterable {
    case home = "/"
    case reports = "/reports"
    case chat = "/chat"
    case predictions = "/predictions"
    case profile = "/profile"

    var title: String {
        switch self {
        case .home: "Home"
        case .reports: "Birth Reports"
        case .chat: "Chat"
        case .predictions: "Predictions"
        case .profile: "Profile"
        }
    }

    var badge: String {
        switch self {
        case .home: "FooterHome"
        case .reports: "FooterReports"
        case .chat: "FooterMeera"
        case .predictions: "FooterPredictions"
        case .profile: "FooterProfile"
        }
    }

    var footerTitle: String {
        self == .reports ? "Birth\nReports" : title
    }
}

struct AstrovaishScreen: View {
    @StateObject private var browser = AstrovaishBrowser()
    @Environment(\.scenePhase) private var scenePhase
    @ScaledMetric(relativeTo: .caption) private var footerLabelSize = 12.0

    var body: some View {
        AstrovaishWebView(browser: browser)
            .background(.white)
            .overlay {
                if let error = browser.pageError {
                    VStack(spacing: 14) {
                        Image(systemName: "wifi.exclamationmark")
                            .font(.largeTitle)
                        Text("Astrovaish couldn’t load")
                            .font(.title3.bold())
                        Text(error)
                            .multilineTextAlignment(.center)
                            .foregroundStyle(.secondary)
                        Button("Try again", action: browser.retry)
                            .buttonStyle(.borderedProminent)
                            .tint(.accentColor)
                    }
                    .padding(28)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(.white)
                } else if browser.isLoading {
                    ProgressView("Loading Astrovaish")
                        .padding(20)
                        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 16))
                        .allowsHitTesting(false)
                }
            }
            .safeAreaInset(edge: .bottom, spacing: 0) {
                if browser.showsNavigation {
                    navigation
                } else if browser.showsOnboardingBack {
                    Button("Back to setup", systemImage: "chevron.left", action: browser.retrySetup)
                        .font(.callout.weight(.semibold))
                        .padding(12)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(.white)
                        .foregroundStyle(Color.accentColor)
                }
            }
            .background(.white)
            .onChange(of: scenePhase) { _, phase in
                if phase == .background { browser.endCallIfNeeded() }
            }
            .onDisappear { browser.endCallIfNeeded() }
            .sheet(item: $browser.report, onDismiss: browser.removePreviewFiles) { report in
                ReportPreview(report: report)
            }
            .alert("Report unavailable", isPresented: $browser.showsDownloadError) {
                Button("OK", role: .cancel) {}
            } message: {
                Text("The PDF didn’t open. Please try downloading it again.")
            }
    }

    private var navigation: some View {
        VStack(spacing: 0) {
            Rectangle()
                .fill(Color("FooterDivider"))
                .frame(height: 1)
            HStack(spacing: 0) {
                ForEach(AstrovaishTab.allCases, id: \.self) { tab in
                    let selected = tab == browser.selectedTab
                    Button {
                        browser.open(tab)
                    } label: {
                        VStack(spacing: 2) {
                            footerBadge(for: tab)
                            Text(tab.footerTitle)
                                .font(.system(size: footerLabelSize, weight: .medium))
                                .multilineTextAlignment(.center)
                                .lineLimit(2)
                                .minimumScaleFactor(0.75)
                        }
                        .frame(maxWidth: .infinity, minHeight: 60)
                        .padding(.vertical, 2)
                        .contentShape(Rectangle())
                        .background(selected ? Color("FooterSelection") : .clear,
                                    in: RoundedRectangle(cornerRadius: 12))
                    }
                    .foregroundStyle(Color.accentColor)
                    .buttonStyle(.plain)
                    .accessibilityLabel(tab.title)
                    .accessibilityAddTraits(selected ? .isSelected : [])
                    .accessibilityIdentifier("astrovaish-tab-\(tab.rawValue)")
                }
            }
            .padding(.horizontal, 5)
            .padding(.vertical, 4)
        }
        .background(.white)
    }

    @ViewBuilder
    private func footerBadge(for tab: AstrovaishTab) -> some View {
        let size: CGFloat = tab == .chat ? 44 : 22
        let image = Image(tab.badge)
            .resizable()
            .scaledToFit()
            .frame(width: size, height: size)
            .accessibilityHidden(true)

        switch tab {
        case .chat:
            image.clipShape(Circle())
        case .predictions:
            image
                .frame(width: 38, height: 30)
                .background(Color("PredictionsBadge"), in: RoundedRectangle(cornerRadius: 12))
        default:
            image
        }
    }
}
