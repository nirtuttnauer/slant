import SwiftUI

/// One training run in detail: its status and when it last reported, where
/// its 96 minutes went, the spend forecast against the budget (drawn hatched,
/// since it is a guess, with ticks at the alert and the stop), loss by step
/// for train and eval, and the trace as nested rows of bars, with the eval
/// that ran out of memory in the danger colour. Each chart is one focus stop
/// that the arrow keys walk; in the trace, Right and Left also open and fold
/// a span. VoiceOver reads the cursor's point or span, and adjusts it by
/// swiping up or down. Drawn by hand with shapes, in the theme's chart colours.
public struct RunDetail: View {
    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            RunHeader()
            PhaseBar()
            BudgetGauge()
            RunSection("Loss by step") { LossChart() }
            RunSection("Trace") { TraceTimeline() }
        }
    }
}

/// The demo's numbers. Fixed data and a fixed clock, so every render is the same.
private enum Run {
    /// A mark's colour: a slot of the chart palette, or a tone.
    enum Paint: Sendable {
        case slot(Int)
        case danger
        case neutral
    }

    struct Phase: Identifiable {
        let id: String
        let label: String
        let minutes: Double
        let paint: Paint
    }

    struct Limit: Identifiable {
        let value: Double
        let label: String
        var id: Double { value }
    }

    struct Series {
        let id: String
        let label: String
        let slot: Int
        let values: [Double]
    }

    struct Span: Sendable {
        let id: String
        let label: String
        let start: Double
        let end: Double
        var paint: Paint = .slot(1)
        var detail: String?
        var children: [Span] = []
    }

    /// A span in the flattened tree, depth first, with its level (1 at the top) and its parent.
    struct Row: Identifiable {
        let span: Span
        let level: Int
        let parent: String?
        var id: String { span.id }
    }

    // The run last reported at 14:24 UTC on Oct 30, and the clock stands two
    // minutes later. It reads as stale once it has been quiet for 15 minutes.
    static let calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "UTC") ?? .gmt
        return calendar
    }()
    static let reportedAt = calendar.date(from: DateComponents(year: 2026, month: 10, day: 30, hour: 14, minute: 24)) ?? .now
    static let clock = reportedAt.addingTimeInterval(2 * 60)
    static let staleAfter: TimeInterval = 15 * 60
    static var stale: Bool { clock.timeIntervalSince(reportedAt) > staleAfter }

    /// "2 minutes ago", against the demo's clock.
    static var updated: String {
        let formatter = RelativeDateTimeFormatter()
        formatter.locale = Locale(identifier: "en")
        formatter.unitsStyle = .full
        return formatter.localizedString(for: reportedAt, relativeTo: clock)
    }

    // Where the run's 96 minutes went. Each phase keeps its colour in the trace.
    static let phases = [
        Phase(id: "queue", label: "Queued", minutes: 4, paint: .slot(4)),
        Phase(id: "data", label: "Data prep", minutes: 14, paint: .slot(2)),
        Phase(id: "train", label: "Training", minutes: 62, paint: .slot(1)),
        Phase(id: "eval", label: "Evaluation", minutes: 10, paint: .slot(3)),
        Phase(id: "failed", label: "Failed eval", minutes: 6, paint: .danger),
    ]
    static let totalMinutes = phases.reduce(0) { $0 + $1.minutes }

    // The spend forecast against a $400 budget: an alert goes out at $300,
    // and the run stops itself at $360.
    static let spent: Double = 268
    static let forecast: Double = 342
    static let budget: Double = 400
    static let limits = [Limit(value: 300, label: "$300 (alert)"), Limit(value: 360, label: "$360 (stop)")]

    // Loss as logged: often early on, then every 200 steps (800 steps an epoch).
    static let steps: [Double] = [0, 50, 100, 200, 300, 400, 600, 800, 1000, 1200, 1400, 1600, 1800, 1900]
    static let loss = [
        Series(id: "train", label: "Train", slot: 1, values: [2.31, 1.86, 1.52, 1.21, 1.04, 0.93, 0.81, 0.72, 0.66, 0.61, 0.57, 0.53, 0.49, 0.48]),
        Series(id: "eval", label: "Eval", slot: 3, values: [2.34, 1.94, 1.63, 1.33, 1.17, 1.06, 0.95, 0.86, 0.83, 0.80, 0.78, 0.77, 0.76, 0.76]),
    ]
    static let lastStep: Double = 1900
    static let stepTicks: [Double] = [0, 500, 1000, 1500]
    static let lossTop: Double = 2.5
    static let lossTicks: [Double] = [0, 1, 2]

    // The trace, in minutes from the start. The second eval ran out of memory
    // and was retried with a smaller batch; the third epoch is still going.
    static let trace = [
        Span(id: "run", label: "Run", start: 0, end: 96, paint: .neutral, detail: "Still running", children: [
            Span(id: "queue", label: "Queue", start: 0, end: 4, paint: .slot(4), detail: "Waiting for a GPU node"),
            Span(id: "data", label: "Prepare data", start: 4, end: 18, paint: .slot(2), children: [
                Span(id: "download", label: "Download", start: 4, end: 9, paint: .slot(2), detail: "24 shards"),
                Span(id: "tokenize", label: "Tokenize", start: 9, end: 18, paint: .slot(2)),
            ]),
            Span(id: "train", label: "Train", start: 18, end: 96, paint: .slot(1), children: [
                Span(id: "epoch-1", label: "Epoch 1", start: 18, end: 44, paint: .slot(1)),
                Span(id: "eval-1", label: "Eval 1", start: 44, end: 49, paint: .slot(3)),
                Span(id: "epoch-2", label: "Epoch 2", start: 49, end: 75, paint: .slot(1)),
                Span(id: "eval-2", label: "Eval 2", start: 75, end: 81, paint: .danger, detail: "Out of memory, exit 137"),
                Span(id: "retry", label: "Retry", start: 81, end: 86, paint: .slot(3), detail: "Eval 2 again, batch size halved"),
                Span(id: "epoch-3", label: "Epoch 3", start: 86, end: 96, paint: .slot(1), detail: "Running"),
            ]),
        ]),
    ]
    static let traceEnd: Double = 96
    static let traceTicks: [Double] = [0, 30, 60, 90]
    static let rows = flatten(trace, level: 1, parent: nil)
    static let firstOpen: Set<String> = ["run", "train"]

    static func flatten(_ spans: [Span], level: Int, parent: String?) -> [Row] {
        spans.flatMap { span in
            [Row(span: span, level: level, parent: parent)] + flatten(span.children, level: level + 1, parent: span.id)
        }
    }

    static func parent(of id: String) -> String? {
        rows.first { $0.id == id }?.parent
    }

    /// The rows shown: every span whose ancestors are all open.
    static func visible(open: Set<String>) -> [Row] {
        rows.filter { row in
            var ancestor = row.parent
            while let id = ancestor {
                if !open.contains(id) { return false }
                ancestor = parent(of: id)
            }
            return true
        }
    }

    static func isInside(_ id: String, _ ancestor: String) -> Bool {
        var at = parent(of: id)
        while let current = at {
            if current == ancestor { return true }
            at = parent(of: current)
        }
        return false
    }

    static func minutes(_ value: Double) -> String {
        "\(value.formatted(.number.precision(.fractionLength(0...1)).locale(Locale(identifier: "en")))) min"
    }

    static func stepText(_ value: Double) -> String {
        value.formatted(.number.precision(.fractionLength(0)).locale(Locale(identifier: "en")))
    }

    static func lossText(_ value: Double) -> String {
        value.formatted(.number.precision(.fractionLength(2)).locale(Locale(identifier: "en")))
    }

    static func share(_ minutes: Double) -> String {
        "\(Int((minutes / totalMinutes * 100).rounded()))%"
    }

    /// What VoiceOver reads for a span, as the web announces it: its name,
    /// range and duration, its level and fold, then its detail.
    static func describe(_ row: Row, open: Set<String>) -> String {
        let span = row.span
        var parts = [span.label, "\(minutes(span.start)) to \(minutes(span.end))", minutes(span.end - span.start), "level \(row.level)"]
        if !span.children.isEmpty { parts.append("\(span.children.count) inside, \(open.contains(span.id) ? "expanded" : "collapsed")") }
        if let detail = span.detail { parts.append(detail) }
        return parts.joined(separator: ", ")
    }
}

private extension TUTNTheme {
    func runColor(_ paint: Run.Paint) -> Color {
        switch paint {
        case .slot(let slot): slot >= 1 && slot <= chart.count ? chart[slot - 1] : lineStrong
        case .danger: danger
        case .neutral: muted
        }
    }
}

/// A mono label over a chart, marked as a heading for VoiceOver.
private struct RunSection<Content: View>: View {
    @Environment(\.tutnTheme) private var theme
    let title: String
    let content: Content

    init(_ title: String, @ViewBuilder content: () -> Content) {
        self.title = title
        self.content = content()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title.uppercased())
                .font(.system(size: 10, weight: .medium, design: .monospaced))
                .tracking(1.2)
                .foregroundStyle(theme.muted)
                .accessibilityAddTraits(.isHeader)
            content
        }
    }
}

/// The run's name with its mono id, its status, its step and when it last
/// reported, in the warning colour once that is longer ago than `staleAfter`.
private struct RunHeader: View {
    @Environment(\.tutnTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text("run-0412")
                        .font(.system(size: 12, design: .monospaced))
                        .foregroundStyle(theme.muted)
                    Text("Fine-tune ranker-v3")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(theme.text)
                }
                .accessibilityElement(children: .combine)
                .accessibilityAddTraits(.isHeader)
                Spacer(minLength: 8)
                TUTNBadge("Running", tone: .accent)
            }
            HStack(spacing: 4) {
                Text("Step 1,900 of 2,400 ·")
                    .foregroundStyle(theme.muted)
                Text("Updated \(Run.updated)")
                    .foregroundStyle(Run.stale ? theme.warning : theme.muted)
            }
            .font(.system(size: 12))
            .accessibilityElement(children: .combine)
        }
    }
}

/// Time by phase: one bar split in proportion, with a legend of minutes and
/// shares. Pointing at a segment or its legend row lights both.
private struct PhaseBar: View {
    @Environment(\.tutnTheme) private var theme
    @State private var hovered: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .firstTextBaseline) {
                Text("Time by phase")
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(theme.text)
                Spacer(minLength: 8)
                Text("Total").foregroundStyle(theme.muted)
                Text(Run.minutes(Run.totalMinutes))
                    .font(.system(size: 12, design: .monospaced))
                    .foregroundStyle(theme.text)
            }
            .font(.system(size: 12))
            .accessibilityElement(children: .combine)
            bar
            legend
        }
    }

    private func lit(_ id: String) -> Bool { hovered == nil || hovered == id }

    private func hover(_ id: String, _ inside: Bool) {
        if inside { hovered = id } else if hovered == id { hovered = nil }
    }

    private var bar: some View {
        GeometryReader { proxy in
            let room = proxy.size.width - CGFloat(Run.phases.count - 1) * 2
            HStack(spacing: 2) {
                ForEach(Run.phases) { phase in
                    Rectangle()
                        .fill(theme.runColor(phase.paint))
                        .frame(width: max(0, room * CGFloat(phase.minutes / Run.totalMinutes)))
                        .opacity(lit(phase.id) ? 1 : 0.4)
                        .onHover { hover(phase.id, $0) }
                }
            }
        }
        .frame(height: 10)
        .clipShape(Capsule())
        .accessibilityHidden(true)
    }

    private var legend: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 136), spacing: 12, alignment: .leading)], alignment: .leading, spacing: 6) {
            ForEach(Run.phases) { phase in
                HStack(spacing: 6) {
                    SlantedPixel(size: 8, color: theme.runColor(phase.paint))
                    Text(phase.label)
                        .foregroundStyle(hovered == phase.id ? theme.text : theme.muted)
                    Text(Run.minutes(phase.minutes))
                        .font(.system(size: 11, design: .monospaced))
                        .foregroundStyle(theme.text)
                    Text(Run.share(phase.minutes))
                        .font(.system(size: 11, design: .monospaced))
                        .foregroundStyle(theme.muted)
                }
                .font(.system(size: 12))
                .contentShape(Rectangle())
                .onHover { hover(phase.id, $0) }
                .accessibilityElement(children: .combine)
            }
        }
    }
}

/// Diagonal stripes across a rect, for a value that is a forecast.
private struct Hatching: Shape {
    var spacing: CGFloat = 4

    func path(in rect: CGRect) -> Path {
        var path = Path()
        var x = rect.minX - rect.height
        while x < rect.maxX {
            path.move(to: CGPoint(x: x, y: rect.maxY))
            path.addLine(to: CGPoint(x: x + rect.height, y: rect.minY))
            x += spacing
        }
        return path
    }
}

/// The spend forecast as a thin meter, hatched because it is a guess, with a
/// tick at each limit. Past the alert, the fill takes the warning colour; past
/// the stop, the danger colour.
private struct BudgetGauge: View {
    @Environment(\.tutnTheme) private var theme

    private var tone: Color {
        if Run.forecast >= Run.limits[1].value { return theme.danger }
        if Run.forecast >= Run.limits[0].value { return theme.warning }
        return theme.accent
    }

    private var amount: String {
        "$\(Run.stepText(Run.forecast)) of $\(Run.stepText(Run.budget))"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("Budget").font(.system(size: 13))
                Spacer(minLength: 8)
                Text("\(amount), forecast")
                    .font(.system(size: 12, design: .monospaced))
                    .foregroundStyle(theme.muted)
            }
            .accessibilityHidden(true)
            GeometryReader { proxy in
                let width = proxy.size.width
                ZStack(alignment: .leading) {
                    Capsule().fill(theme.surfaceRaised).frame(height: 4)
                    ZStack {
                        Rectangle().fill(tone.opacity(0.3))
                        Hatching().stroke(tone, lineWidth: 1.5)
                    }
                    .frame(width: width * CGFloat(Run.forecast / Run.budget), height: 4)
                    .clipShape(Capsule())
                    ForEach(Run.limits) { limit in
                        Rectangle()
                            .fill(theme.lineStrong)
                            .frame(width: 1.5, height: 10)
                            .offset(x: width * CGFloat(limit.value / Run.budget) - 0.75)
                    }
                }
                .frame(width: width, height: proxy.size.height)
            }
            .frame(height: 10)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Budget forecast")
            .accessibilityValue("\(amount), estimated")
            .accessibilityHint("Thresholds at \(Run.limits[0].label) and \(Run.limits[1].label)")
            Text("$\(Run.stepText(Run.spent)) spent so far. An alert goes out at $300, and the run stops itself at $360.")
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}

/// Where the loss chart's points sit in a frame: value labels in a column at
/// the left, the steps on a linear axis inset so the end dots fit, and a band
/// under the plot for the step labels.
private struct LossPlot {
    static let axisWidth: CGFloat = 34
    static let inset: CGFloat = 6
    static let stepBand: CGFloat = 18
    let rect: CGRect

    init(size: CGSize) {
        rect = CGRect(x: Self.axisWidth, y: 6, width: max(1, size.width - Self.axisWidth), height: max(1, size.height - 6 - Self.stepBand))
    }

    func x(_ step: Double) -> CGFloat {
        rect.minX + Self.inset + (rect.width - Self.inset * 2) * CGFloat(step / Run.lastStep)
    }

    func y(_ loss: Double) -> CGFloat {
        rect.maxY - rect.height * CGFloat(loss / Run.lossTop)
    }

    /// The logged step nearest an x, however unevenly the steps fall.
    func index(at location: CGFloat) -> Int {
        Run.steps.indices.min { abs(x(Run.steps[$0]) - location) < abs(x(Run.steps[$1]) - location) } ?? 0
    }
}

/// One series as a polyline through its steps.
private struct LossLine: Shape {
    let values: [Double]

    func path(in rect: CGRect) -> Path {
        let plot = LossPlot(size: rect.size)
        var path = Path()
        for (index, value) in values.enumerated() {
            let point = CGPoint(x: rect.minX + plot.x(Run.steps[index]), y: rect.minY + plot.y(value))
            if index == 0 { path.move(to: point) } else { path.addLine(to: point) }
        }
        return path
    }
}

/// Loss by step, train and eval, on a numeric x. The legend's names show and
/// hide each line (the last one showing stays). The chosen step gets a
/// crosshair with readouts on both axes: the step at the bottom, the chosen
/// line's loss at the left.
private struct LossChart: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var step = Run.steps.count - 1
    @State private var series = 0
    @State private var hidden: Set<String> = []
    @State private var drawn: CGFloat = 0

    private var last: Int { Run.steps.count - 1 }
    private var shown: [Int] { Run.loss.indices.filter { !hidden.contains(Run.loss[$0].id) } }
    /// The line the crosshair follows: the cursor's, or the first still shown.
    private var current: Int { shown.contains(series) ? series : shown.first ?? 0 }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            legend
            Text("Loss")
                .font(.system(size: 10, design: .monospaced))
                .foregroundStyle(theme.muted)
                .accessibilityHidden(true)
            plot.frame(height: 146)
            Text("Step")
                .font(.system(size: 10, design: .monospaced))
                .foregroundStyle(theme.muted)
                .frame(maxWidth: .infinity)
                .padding(.leading, LossPlot.axisWidth)
                .accessibilityHidden(true)
        }
        .onAppear {
            if reduceMotion { drawn = 1 } else { withAnimation(.easeOut(duration: 0.8)) { drawn = 1 } }
        }
    }

    private func color(_ index: Int) -> Color {
        theme.runColor(.slot(Run.loss[index].slot))
    }

    private func toggle(_ id: String) {
        if hidden.contains(id) { hidden.remove(id) } else if shown.count > 1 { hidden.insert(id) }
    }

    private func moveSeries(_ delta: Int) {
        guard let at = shown.firstIndex(of: current) else { return }
        series = shown[min(shown.count - 1, max(0, at + delta))]
    }

    private var legend: some View {
        HStack(spacing: 4) {
            ForEach(Run.loss.indices, id: \.self) { index in
                legendButton(index)
            }
        }
    }

    private func legendButton(_ index: Int) -> some View {
        let entry = Run.loss[index]
        let isShown = !hidden.contains(entry.id)
        return Button {
            toggle(entry.id)
        } label: {
            HStack(spacing: 5) {
                Capsule()
                    .fill(isShown ? color(index) : .clear)
                    .overlay(Capsule().strokeBorder(color(index), lineWidth: 1.5))
                    .frame(width: 12, height: 5)
                Text(entry.label).strikethrough(!isShown)
            }
            .font(.system(size: 11))
            .foregroundStyle(isShown ? theme.text : theme.muted)
            .padding(.horizontal, 6)
            .padding(.vertical, 3)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(isShown && shown.count == 1)
        .accessibilityAddTraits(isShown ? [.isToggle, .isSelected] : .isToggle)
    }

    /// A readout on an axis, in the tooltip's surface.
    private func pill(_ text: String) -> some View {
        Text(text)
            .font(.system(size: 10, weight: .medium, design: .monospaced))
            .foregroundStyle(theme.text)
            .fixedSize()
            .padding(.horizontal, 4)
            .padding(.vertical, 2)
            .background(theme.background, in: RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(theme.lineStrong))
    }

    private var plot: some View {
        GeometryReader { proxy in
            let geometry = LossPlot(size: proxy.size)
            let x = geometry.x(Run.steps[step])
            let value = Run.loss[current].values[step]
            let stepY = geometry.rect.maxY + LossPlot.stepBand / 2 + 2
            ZStack(alignment: .topLeading) {
                ForEach(Run.lossTicks, id: \.self) { tick in
                    Path { path in
                        path.move(to: CGPoint(x: geometry.rect.minX, y: geometry.y(tick)))
                        path.addLine(to: CGPoint(x: geometry.rect.maxX, y: geometry.y(tick)))
                    }
                    .stroke(theme.line, lineWidth: 1)
                    Text(tick.formatted(.number.precision(.fractionLength(1))))
                        .font(.system(size: 10, design: .monospaced))
                        .foregroundStyle(theme.muted)
                        .frame(width: LossPlot.axisWidth - 6, alignment: .trailing)
                        .position(x: (LossPlot.axisWidth - 6) / 2, y: geometry.y(tick))
                }
                ForEach(Run.stepTicks, id: \.self) { tick in
                    Text(Run.stepText(tick))
                        .font(.system(size: 10, design: .monospaced))
                        .foregroundStyle(theme.muted)
                        .fixedSize()
                        .position(x: geometry.x(tick), y: stepY)
                }
                Path { path in
                    path.move(to: CGPoint(x: x, y: geometry.rect.minY))
                    path.addLine(to: CGPoint(x: x, y: geometry.rect.maxY))
                    path.move(to: CGPoint(x: geometry.rect.minX, y: geometry.y(value)))
                    path.addLine(to: CGPoint(x: geometry.rect.maxX, y: geometry.y(value)))
                }
                .stroke(theme.lineStrong, lineWidth: 1)
                ForEach(shown, id: \.self) { index in
                    LossLine(values: Run.loss[index].values)
                        .trim(from: 0, to: drawn)
                        .stroke(color(index), style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                }
                ForEach(shown, id: \.self) { index in
                    ForEach(Array(Set([step, last])).sorted(), id: \.self) { at in
                        let chosen = at == step && index == current
                        Circle()
                            .fill(color(index))
                            .frame(width: chosen ? 9 : 6, height: chosen ? 9 : 6)
                            .overlay(Circle().stroke(theme.surface, lineWidth: 2))
                            .position(x: geometry.x(Run.steps[at]), y: geometry.y(Run.loss[index].values[at]))
                            .opacity(drawn)
                    }
                }
                pill(Run.stepText(Run.steps[step]))
                    .position(x: min(max(x, geometry.rect.minX + 20), geometry.rect.maxX - 20), y: stepY)
                pill(Run.lossText(value))
                    .position(x: (LossPlot.axisWidth - 2) / 2, y: geometry.y(value))
            }
            .contentShape(Rectangle())
            .onContinuousHover { phase in
                if case .active(let location) = phase { step = geometry.index(at: location.x) }
            }
            .onTapGesture { location in step = geometry.index(at: location.x) }
        }
        .focusable()
        .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .home, .end]) { press in
            switch press.key {
            case .leftArrow: step = max(0, step - 1)
            case .rightArrow: step = min(last, step + 1)
            case .upArrow: moveSeries(-1)
            case .downArrow: moveSeries(1)
            case .home: step = 0
            default: step = last
            }
            return .handled
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Loss by step")
        .accessibilityValue("\(Run.loss[current].label), Step \(Run.stepText(Run.steps[step])), Loss \(Run.lossText(Run.loss[current].values[step]))")
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: step = min(last, step + 1)
            case .decrement: step = max(0, step - 1)
            @unknown default: break
            }
        }
        .accessibilityAction(named: "Next line") { moveSeries(1) }
        .accessibilityAction(named: "Previous line") { moveSeries(-1) }
    }
}

/// Where the trace's rows and bars sit: a label column at the left, up to 40%
/// of the width, then the bars on a time axis from the start to the end of
/// the run, under a band for the tick labels.
private struct TracePlot {
    static let axisBand: CGFloat = 20
    static let rowHeight: CGFloat = 24
    static let barHeight: CGFloat = 12
    static let indent: CGFloat = 12
    static let chevron: CGFloat = 14
    let labelWidth: CGFloat
    let x0: CGFloat
    let x1: CGFloat

    init(width: CGFloat) {
        labelWidth = min(136, max(72, width * 0.4))
        x0 = labelWidth + 8
        x1 = max(x0 + 1, width - 8)
    }

    func x(_ minute: Double) -> CGFloat {
        x0 + (x1 - x0) * CGFloat(minute / Run.traceEnd)
    }
}

/// The run's trace as nested rows of bars: a chevron folds a span with
/// children, and the line under it reads the span under the pointer or the
/// cursor. Up and Down move between the rows shown; Right opens a span (or
/// steps to its first child) and Left folds it (or steps to its parent).
private struct TraceTimeline: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @FocusState private var focused: Bool
    @State private var open = Run.firstOpen
    @State private var cursor = "eval-2"
    @State private var hovered: String?

    private var rows: [Run.Row] { Run.visible(open: open) }
    private var cursorRow: Run.Row { rows.first { $0.id == cursor } ?? rows[0] }
    private var shownRow: Run.Row { rows.first { $0.id == hovered } ?? cursorRow }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            plot
            readout
        }
    }

    private func toggle(_ row: Run.Row) {
        if open.contains(row.id) {
            open.remove(row.id)
            if Run.isInside(cursor, row.id) { cursor = row.id }
        } else {
            open.insert(row.id)
        }
    }

    private func move(_ press: KeyPress) {
        let index = rows.firstIndex { $0.id == cursorRow.id } ?? 0
        let row = rows[index]
        let nested = !row.span.children.isEmpty
        switch press.key {
        case .upArrow: cursor = rows[max(0, index - 1)].id
        case .downArrow: cursor = rows[min(rows.count - 1, index + 1)].id
        case .rightArrow:
            if nested && open.contains(row.id) { cursor = row.span.children[0].id } else if nested { open.insert(row.id) }
        case .leftArrow:
            if nested && open.contains(row.id) { open.remove(row.id) } else if let parent = row.parent { cursor = parent }
        case .home: cursor = rows[0].id
        default: cursor = rows[rows.count - 1].id
        }
    }

    private var plot: some View {
        GeometryReader { proxy in
            let geometry = TracePlot(width: proxy.size.width)
            ZStack(alignment: .topLeading) {
                ForEach(Run.traceTicks, id: \.self) { tick in
                    Path { path in
                        path.move(to: CGPoint(x: geometry.x(tick), y: TracePlot.axisBand - 4))
                        path.addLine(to: CGPoint(x: geometry.x(tick), y: proxy.size.height))
                    }
                    .stroke(theme.line, lineWidth: 1)
                    Text(Run.minutes(tick))
                        .font(.system(size: 10, design: .monospaced))
                        .foregroundStyle(theme.muted)
                        .fixedSize()
                        .position(x: geometry.x(tick), y: TracePlot.axisBand / 2 - 2)
                }
                ForEach(Array(rows.enumerated()), id: \.element.id) { index, row in
                    rowView(row, geometry: geometry)
                        .frame(width: proxy.size.width, height: TracePlot.rowHeight, alignment: .topLeading)
                        .offset(y: TracePlot.axisBand + CGFloat(index) * TracePlot.rowHeight)
                }
            }
        }
        .frame(height: TracePlot.axisBand + CGFloat(rows.count) * TracePlot.rowHeight)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.15), value: open)
        .focusable()
        .focused($focused)
        .onKeyPress(keys: [.upArrow, .downArrow, .leftArrow, .rightArrow, .home, .end]) { press in
            move(press)
            return .handled
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Run trace")
        .accessibilityValue(Run.describe(cursorRow, open: open))
        .accessibilityAdjustableAction { direction in
            let index = rows.firstIndex { $0.id == cursorRow.id } ?? 0
            switch direction {
            case .increment: cursor = rows[min(rows.count - 1, index + 1)].id
            case .decrement: cursor = rows[max(0, index - 1)].id
            @unknown default: break
            }
        }
        .accessibilityActions {
            if !cursorRow.span.children.isEmpty {
                Button(open.contains(cursorRow.id) ? "Collapse" : "Expand") { toggle(cursorRow) }
            }
        }
    }

    private func rowView(_ row: Run.Row, geometry: TracePlot) -> some View {
        let span = row.span
        let isCursor = row.id == cursorRow.id
        let left = geometry.x(span.start)
        let right = max(geometry.x(span.end), left + 2)
        return ZStack(alignment: .topLeading) {
            if (isCursor && focused) || row.id == hovered {
                Rectangle().fill(theme.surfaceRaised)
            }
            HStack(spacing: 2) {
                if span.children.isEmpty {
                    Color.clear.frame(width: TracePlot.chevron, height: 1)
                } else {
                    SlantIcon.chevronDown
                        .font(.system(size: 9, weight: .semibold))
                        .rotationEffect(.degrees(open.contains(span.id) ? 0 : -90))
                        .frame(width: TracePlot.chevron, height: TracePlot.rowHeight)
                        .contentShape(Rectangle())
                        .onTapGesture { toggle(row) }
                }
                Text(span.label)
                    .lineLimit(1)
                    .truncationMode(.tail)
            }
            .font(.system(size: 11, design: .monospaced))
            .foregroundStyle(isCursor ? theme.text : theme.muted)
            .padding(.leading, 6 + CGFloat(row.level - 1) * TracePlot.indent)
            .frame(width: geometry.labelWidth, height: TracePlot.rowHeight, alignment: .leading)
            bar(span, isCursor: isCursor)
                .frame(width: right - left, height: TracePlot.barHeight)
                .frame(height: TracePlot.rowHeight)
                .offset(x: left)
            if geometry.x1 - right >= 40 {
                Text(Run.minutes(span.end - span.start))
                    .font(.system(size: 10, design: .monospaced))
                    .foregroundStyle(theme.muted)
                    .fixedSize()
                    .frame(height: TracePlot.rowHeight)
                    .offset(x: right + 4)
            }
        }
        .contentShape(Rectangle())
        .onHover { inside in
            if inside { hovered = row.id } else if hovered == row.id { hovered = nil }
        }
        .onTapGesture { cursor = row.id }
    }

    // A span's bar, ringed while it is the cursor and the trace has focus.
    private func bar(_ span: Run.Span, isCursor: Bool) -> some View {
        let shape = RoundedRectangle(cornerRadius: 3, style: .continuous)
        return shape
            .fill(theme.runColor(span.paint))
            .overlay { if isCursor && focused { shape.strokeBorder(theme.text, lineWidth: 1.5) } }
    }

    private var readout: some View {
        let span = shownRow.span
        return VStack(alignment: .leading, spacing: 2) {
            HStack(spacing: 6) {
                Text(span.label).foregroundStyle(theme.text)
                Text("\(Run.minutes(span.start)) to \(Run.minutes(span.end)) · \(Run.minutes(span.end - span.start))")
                    .foregroundStyle(theme.muted)
            }
            .lineLimit(1)
            .minimumScaleFactor(0.8)
            if let detail = span.detail {
                Text(detail).foregroundStyle(span.paint.isDanger ? theme.danger : theme.muted)
            }
        }
        .font(.system(size: 11))
        .accessibilityHidden(true)
    }
}

private extension Run.Paint {
    var isDanger: Bool {
        if case .danger = self { return true }
        return false
    }
}

#Preview {
    TUTNCard("Run detail") { RunDetail() }
        .padding()
        .frame(width: 360)
        .background(TUTNTheme.sage.background)
}
