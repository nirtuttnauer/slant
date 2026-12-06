import SwiftUI

/// Button variants, a button with a loading state, and badges.
public struct ButtonsAndBadges: View {
    private enum SaveState { case idle, saving, saved }

    @Environment(\.tutnTheme) private var theme
    @State private var state: SaveState = .idle

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 8) {
                Button("Deploy") {}.buttonStyle(.tutnPrimary)
                Button("Secondary") {}.buttonStyle(.tutnSecondary)
                Button("Ghost") {}.buttonStyle(.tutnGhost)
            }

            Button { state = .saving } label: {
                HStack(spacing: 6) {
                    switch state {
                    case .idle:
                        Text("Save checkpoint")
                    case .saving:
                        LoadingDots(color: theme.accentText)
                        Text("Saving…")
                    case .saved:
                        SlantIcon.check.font(.system(size: 11, weight: .semibold))
                        Text("Checkpoint saved")
                    }
                }
                .frame(minWidth: 150)
            }
            .buttonStyle(.tutnPrimary)
            .disabled(state != .idle)
            // Saving takes a moment, then the confirmation clears itself.
            .task(id: state) {
                do {
                    switch state {
                    case .saving:
                        try await Task.sleep(for: .milliseconds(1200))
                        state = .saved
                    case .saved:
                        try await Task.sleep(for: .milliseconds(1600))
                        state = .idle
                    case .idle:
                        break
                    }
                } catch {}
            }

            FlowLayout(spacing: 8) {
                TUTNBadge("New", tone: .accent)
                TUTNBadge("Shipped", tone: .success)
                TUTNBadge("Beta", tone: .warning)
                TUTNBadge("Failed", tone: .danger)
                TUTNBadge("Draft")
            }
        }
    }
}

/// Three slanted pixels that pulse in turn.
private struct LoadingDots: View {
    var color: Color
    @State private var pulsing = false

    var body: some View {
        HStack(spacing: 3) {
            ForEach(0..<3, id: \.self) { index in
                SlantedPixel(size: 5, color: color)
                    .opacity(pulsing ? 1 : 0.3)
                    .offset(y: pulsing ? -2 : 0)
                    .animation(.easeInOut(duration: 0.5).repeatForever().delay(Double(index) * 0.15), value: pulsing)
            }
        }
        .onAppear { pulsing = true }
        .accessibilityHidden(true)
    }
}

/// Lays children out left to right, wrapping onto new rows as needed.
private struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let maxWidth = proposal.width ?? .infinity
        var x: CGFloat = 0, y: CGFloat = 0, rowHeight: CGFloat = 0, width: CGFloat = 0
        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if x > 0, x + size.width > maxWidth {
                x = 0
                y += rowHeight + spacing
                rowHeight = 0
            }
            width = max(width, x + size.width)
            x += size.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
        return CGSize(width: width, height: y + rowHeight)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX, y = bounds.minY, rowHeight: CGFloat = 0
        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if x > bounds.minX, x + size.width > bounds.maxX {
                x = bounds.minX
                y += rowHeight + spacing
                rowHeight = 0
            }
            subview.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(size))
            x += size.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
    }
}

#Preview {
    TUTNCard("Buttons & badges") { ButtonsAndBadges() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
