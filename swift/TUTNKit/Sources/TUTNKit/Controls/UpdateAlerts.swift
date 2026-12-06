import SwiftUI

/// Alerts: an update flow (install → progress → done) and a dismissible warning.
public struct UpdateAlerts: View {
    @Environment(\.tutnTheme) private var theme
    @State private var progress: Int?
    @State private var dismissed = false

    public init() {}

    private var done: Bool { progress == 100 }

    public var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            alert {
                SlantedPixel(size: 8).padding(.top, 5)
                VStack(alignment: .leading, spacing: 2) {
                    Text(done ? "You’re up to date" : "Update available")
                        .font(.system(size: 14, weight: .semibold))
                    Text(subtitle)
                        .font(.system(size: 13))
                        .foregroundStyle(theme.muted)
                    if let progress, !done {
                        ProgressBar(value: Double(progress) / 100).padding(.top, 8)
                    }
                }
                Spacer(minLength: 0)
                if progress == nil {
                    Button("Update") { progress = 0 }.buttonStyle(.tutnPrimary)
                }
            }
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(.updatesFrequently)
            // Installing counts up in steps until it reaches 100%.
            .task(id: progress == nil) {
                while let value = progress, value < 100 {
                    do { try await Task.sleep(for: .milliseconds(90)) } catch { return }
                    progress = min(100, value + 8)
                }
            }

            if dismissed {
                Button("Show the warning again") {
                    withAnimation(.snappy) { dismissed = false }
                }
                .buttonStyle(.tutnGhost)
            } else {
                alert {
                    SlantedPixel(size: 8, color: theme.warning).padding(.top, 5)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Checkpoint is 3 days old").font(.system(size: 14, weight: .semibold))
                        Text("Save progress before handing off.")
                            .font(.system(size: 13))
                            .foregroundStyle(theme.muted)
                    }
                    Spacer(minLength: 0)
                    Button {
                        withAnimation(.snappy) { dismissed = true }
                    } label: {
                        SlantIcon.x.font(.system(size: 12, weight: .medium))
                    }
                    .buttonStyle(.tutnGhost)
                    .accessibilityLabel("Dismiss warning")
                }
                .transition(.opacity)
            }
        }
    }

    private var subtitle: String {
        switch progress {
        case nil: "A newer version is ready to install."
        case 100: "Version 2.4 is installed."
        case let value?: "Installing… \(value)%"
        }
    }

    private func alert<Content: View>(@ViewBuilder content: () -> Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return HStack(alignment: .top, spacing: 12, content: content)
            .padding(12)
            .background(shape.fill(theme.background))
            .overlay(shape.strokeBorder(theme.line))
    }
}

/// A thin progress bar in the accent color.
private struct ProgressBar: View {
    @Environment(\.tutnTheme) private var theme
    var value: Double

    var body: some View {
        GeometryReader { geometry in
            ZStack(alignment: .leading) {
                Capsule().fill(theme.line)
                Capsule().fill(theme.accent).frame(width: geometry.size.width * value)
            }
        }
        .frame(height: 3)
        .animation(.linear(duration: 0.09), value: value)
    }
}

#Preview {
    TUTNCard("Alerts") { UpdateAlerts() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
