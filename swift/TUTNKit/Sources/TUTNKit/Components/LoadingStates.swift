import SwiftUI

/// A review queue in its three states: skeleton rows under a shimmering
/// "Thinking…" line while it loads, an empty state with a way out, and the
/// tasks once they arrive. Refresh shows a spinner of slanted pixels while it
/// works, then lands on the list. Each change is announced to VoiceOver, and
/// under reduced motion the skeleton, the shimmer and the spinner hold still.
public struct LoadingStates: View {
    enum Phase: String, CaseIterable, Identifiable {
        case loading = "Loading", empty = "Empty", loaded = "Loaded"
        var id: Self { self }
    }

    struct Item: Identifiable {
        let id: String
        let title: String
        let agent: String
        let status: String
        let tone: TUTNBadge.Tone
    }

    static let items = [
        Item(id: "TASK-24", title: "Persist checkpoints", agent: "Aftur", status: "In review", tone: .accent),
        Item(id: "TASK-31", title: "Retry failed uploads", agent: "Review bot", status: "Needs changes", tone: .warning),
        Item(id: "TASK-37", title: "Theme the settings sheet", agent: "Aftur", status: "Approved", tone: .success),
    ]

    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var phase: Phase = .loading
    // Bumped by every refresh and every pick, so a refresh that finishes
    // after another choice leaves that choice alone.
    @State private var generation = 0

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 8) {
                picker
                Spacer(minLength: 8)
                refreshButton
            }
            panel
                .frame(maxWidth: .infinity, minHeight: 176, alignment: .top)
                .animation(reduceMotion ? nil : .easeOut(duration: 0.2), value: phase)
        }
        .onChange(of: phase) { _, phase in
            AccessibilityNotification.Announcement(Self.status(phase)).post()
        }
    }

    static func status(_ phase: Phase) -> String {
        switch phase {
        case .loading: "Loading tasks"
        case .empty: "No tasks waiting"
        case .loaded: "\(items.count) tasks"
        }
    }

    private func choose(_ next: Phase) {
        generation += 1
        phase = next
    }

    private func refresh() {
        guard phase != .loading else { return }
        choose(.loading)
        let ticket = generation
        Task {
            try? await Task.sleep(for: .seconds(1.6))
            if generation == ticket { phase = .loaded }
        }
    }

    private var picker: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return HStack(spacing: 2) {
            ForEach(Phase.allCases) { item in
                Button(item.rawValue) { choose(item) }
                    .buttonStyle(.plain)
                    .font(.system(size: 12, weight: .medium, design: .monospaced))
                    .padding(.horizontal, 9)
                    .frame(minHeight: 26)
                    .foregroundStyle(phase == item ? theme.text : theme.muted)
                    .background(RoundedRectangle(cornerRadius: max(theme.smallRadius - 2, 2), style: .continuous)
                        .fill(phase == item ? theme.surfaceRaised : .clear))
                    .accessibilityAddTraits(phase == item ? .isSelected : [])
            }
        }
        .padding(3)
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.line))
        .accessibilityElement(children: .contain)
        .accessibilityLabel("State")
    }

    // While loading, the spinner takes the icon's place and presses do nothing.
    private var refreshButton: some View {
        Button(action: refresh) {
            HStack(spacing: 6) {
                if phase == .loading {
                    PixelSpinner()
                } else {
                    SlantIcon.refresh.font(.system(size: 11)).accessibilityHidden(true)
                }
                Text("Refresh")
            }
        }
        .buttonStyle(.tutnSecondary)
        .accessibilityValue(phase == .loading ? "Loading" : "")
    }

    @ViewBuilder private var panel: some View {
        switch phase {
        case .loading:
            VStack(alignment: .leading, spacing: 8) {
                ShimmerText(text: "Thinking…")
                    .font(.system(size: 13))
                SkeletonRows()
            }
            .transition(.opacity)
        case .empty:
            empty.transition(.opacity)
        case .loaded:
            list.transition(.opacity)
        }
    }

    private var empty: some View {
        VStack(spacing: 6) {
            PixelCluster()
                .padding(.bottom, 6)
            Text("Nothing waiting on you")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(theme.text)
                .accessibilityAddTraits(.isHeader)
            Text("When an agent asks for a review, it lands here.")
                .font(.system(size: 13))
                .foregroundStyle(theme.muted)
                .multilineTextAlignment(.center)
            Button("Show all tasks") { choose(.loaded) }
                .buttonStyle(.tutnPrimary)
                .padding(.top, 8)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 18)
    }

    private var list: some View {
        VStack(spacing: 0) {
            ForEach(Self.items) { item in
                HStack(spacing: 10) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(item.title)
                            .font(.system(size: 14, weight: .medium))
                            .foregroundStyle(theme.text)
                        Text("\(item.id) · \(item.agent)")
                            .font(.system(size: 11, design: .monospaced))
                            .foregroundStyle(theme.muted)
                    }
                    Spacer(minLength: 8)
                    TUTNBadge(item.status, tone: item.tone)
                }
                .padding(.vertical, 10)
                .overlay(alignment: .top) { Rectangle().fill(theme.line).frame(height: 1) }
                .accessibilityElement(children: .combine)
            }
        }
    }
}

/// Rows shaped like the tasks to come, breathing in a wave from the top.
/// They are hidden from VoiceOver; the announcement says what is happening.
private struct SkeletonRows: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(paused: reduceMotion)) { context in
            let time = context.date.timeIntervalSinceReferenceDate
            VStack(spacing: 0) {
                ForEach(0..<3, id: \.self) { index in
                    HStack(spacing: 10) {
                        VStack(alignment: .leading, spacing: 7) {
                            bar(width: 156 - CGFloat(index) * 22, height: 10)
                            bar(width: 92, height: 8)
                        }
                        Spacer(minLength: 8)
                        bar(width: 62, height: 20)
                    }
                    .padding(.vertical, 11)
                    .overlay(alignment: .top) { Rectangle().fill(theme.line).frame(height: 1) }
                    .opacity(reduceMotion ? 0.8 : 0.55 + 0.45 * (0.5 + 0.5 * sin(time * 3.6 - Double(index) * 0.8)))
                }
            }
        }
        .accessibilityHidden(true)
    }

    private func bar(width: CGFloat, height: CGFloat) -> some View {
        RoundedRectangle(cornerRadius: min(theme.smallRadius, height / 2), style: .continuous)
            .fill(theme.surfaceRaised)
            .frame(width: width, height: height)
    }
}

/// Muted text with a lighter band sweeping across it. The text stays real
/// text; with reduced motion it is plain.
private struct ShimmerText: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let text: String

    var body: some View {
        Text(text)
            .foregroundStyle(theme.muted)
            .overlay {
                if !reduceMotion {
                    TimelineView(.animation) { context in
                        let phase = context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 2) / 2
                        GeometryReader { proxy in
                            LinearGradient(colors: [theme.text.opacity(0), theme.text, theme.text.opacity(0)], startPoint: .leading, endPoint: .trailing)
                                .frame(width: proxy.size.width * 0.6)
                                .offset(x: (phase * 1.6 - 0.6) * proxy.size.width)
                        }
                    }
                    .mask(Text(text))
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
                }
            }
    }
}

/// Four slanted pixels in a square, lit in turn around it once a second, in
/// the label's colour. At rest they all sit at half strength, still "busy".
private struct PixelSpinner: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(paused: reduceMotion)) { context in
            let step = Int(context.date.timeIntervalSinceReferenceDate * 4) % 4
            VStack(spacing: 2) {
                HStack(spacing: 2) { pixel(0, step); pixel(1, step) }
                HStack(spacing: 2) { pixel(3, step); pixel(2, step) }
            }
        }
        .frame(width: 12, height: 12)
        .accessibilityHidden(true)
    }

    private func pixel(_ order: Int, _ step: Int) -> some View {
        let lit = reduceMotion ? 0.6 : order == step ? 1 : order == (step + 3) % 4 ? 0.55 : 0.25
        return RoundedRectangle(cornerRadius: 1.3, style: .continuous)
            .fill(.foreground)
            .frame(width: 5, height: 5)
            .transformEffect(tutnSlant(width: 5))
            .opacity(lit)
    }
}

/// The empty state's mark: a few slanted pixels, one in the accent.
private struct PixelCluster: View {
    @Environment(\.tutnTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 3) {
                SlantedPixel(size: 9, color: theme.lineStrong)
                SlantedPixel(size: 9, color: theme.accent)
            }
            HStack(spacing: 3) {
                SlantedPixel(size: 9, color: theme.lineStrong.opacity(0.6))
                SlantedPixel(size: 9, color: theme.lineStrong)
            }
        }
        .accessibilityHidden(true)
    }
}

#Preview {
    TUTNCard("Loading and empty states") { LoadingStates() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
