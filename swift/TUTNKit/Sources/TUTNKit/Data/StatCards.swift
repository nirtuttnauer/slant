import SwiftUI

/// Three KPI stats, each with a delta badge and a sparkline. The 7d / 30d
/// toggle swaps the numbers and redraws the lines.
public struct StatCards: View {
    @Environment(\.tutnTheme) private var theme
    @State private var range: Range = .week

    public init() {}

    enum Range: String, CaseIterable, Identifiable {
        case week = "7d", month = "30d"
        var id: Self { self }
    }

    struct Stat: Identifiable {
        let label: String
        let value: String
        let delta: Double
        var lowerIsBetter = false
        let series: [Double]
        var id: String { label }
    }

    static let stats: [Range: [Stat]] = [
        .week: [
            Stat(label: "Checkpoints saved", value: "1,284", delta: 12.4, series: [140, 162, 155, 190, 176, 214, 247]),
            Stat(label: "Tasks shipped", value: "86", delta: 6.1, series: [9, 11, 10, 14, 12, 13, 17]),
            Stat(label: "Avg. handoff", value: "42s", delta: -18, lowerIsBetter: true, series: [58, 55, 51, 49, 47, 44, 42]),
        ],
        .month: [
            Stat(label: "Checkpoints saved", value: "4,907", delta: 31.8, series: [820, 870, 910, 1010, 1080, 1150, 1240]),
            Stat(label: "Tasks shipped", value: "342", delta: 14.2, series: [61, 70, 66, 74, 81, 79, 88]),
            Stat(label: "Avg. handoff", value: "47s", delta: -9.6, lowerIsBetter: true, series: [62, 60, 57, 55, 52, 50, 47]),
        ],
    ]

    public var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            rangePicker
            VStack(spacing: 0) {
                ForEach(Self.stats[range] ?? []) { stat in
                    row(stat)
                }
            }
        }
    }

    private var rangePicker: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return HStack(spacing: 2) {
            ForEach(Range.allCases) { item in
                Button(item.rawValue) { range = item }
                    .buttonStyle(.plain)
                    .font(.system(size: 12, weight: .medium, design: .monospaced))
                    .padding(.horizontal, 10)
                    .frame(minHeight: 26)
                    .foregroundStyle(range == item ? theme.text : theme.muted)
                    .background(RoundedRectangle(cornerRadius: max(theme.smallRadius - 2, 2), style: .continuous)
                        .fill(range == item ? theme.surfaceRaised : .clear))
                    .accessibilityAddTraits(range == item ? .isSelected : [])
            }
        }
        .padding(3)
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.line))
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Range")
    }

    private func row(_ stat: Stat) -> some View {
        let good = stat.lowerIsBetter ? stat.delta < 0 : stat.delta > 0
        let sign = stat.delta > 0 ? "+" : "−"
        return HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(stat.label)
                    .font(.system(size: 12))
                    .foregroundStyle(theme.muted)
                Text(stat.value)
                    .font(.system(size: 22, weight: .semibold, design: .monospaced))
                    .contentTransition(.numericText())
                TUTNBadge("\(sign)\(abs(stat.delta).formatted())%", tone: good ? .success : .danger)
                    .padding(.top, 4)
            }
            Spacer(minLength: 0)
            // A new identity per range replays the draw-in animation.
            DrawnSparkline(series: stat.series, color: theme.accent)
                .frame(width: 96, height: 32)
                .id("\(stat.id)-\(range.rawValue)")
                .accessibilityHidden(true)
        }
        .padding(.vertical, 12)
        .overlay(alignment: .top) { Rectangle().fill(theme.line).frame(height: 1) }
        .accessibilityElement(children: .combine)
    }
}

/// A sparkline that draws itself in when it appears.
private struct DrawnSparkline: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let series: [Double]
    let color: Color
    @State private var drawn: CGFloat = 0

    var body: some View {
        Sparkline(series: series)
            .trim(from: 0, to: drawn)
            .stroke(color, style: StrokeStyle(lineWidth: 1.6, lineCap: .round, lineJoin: .round))
            .onAppear {
                if reduceMotion { drawn = 1 } else { withAnimation(.easeOut(duration: 0.7)) { drawn = 1 } }
            }
    }
}

/// A polyline through a series, scaled to fill its frame with a little room
/// at the top and bottom.
private struct Sparkline: Shape {
    let series: [Double]

    func path(in rect: CGRect) -> Path {
        guard let low = series.min(), let high = series.max(), series.count > 1 else { return Path() }
        let span = high - low == 0 ? 1 : high - low
        var path = Path()
        for (index, value) in series.enumerated() {
            let point = CGPoint(
                x: rect.minX + rect.width * CGFloat(index) / CGFloat(series.count - 1),
                y: rect.maxY - 2 - (rect.height - 4) * CGFloat((value - low) / span))
            if index == 0 { path.move(to: point) } else { path.addLine(to: point) }
        }
        return path
    }
}

#Preview {
    TUTNCard("Stat cards") { StatCards() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
