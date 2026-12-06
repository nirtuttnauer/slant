import SwiftUI

/// Usage at a glance: four headline numbers, requests per day from two
/// sources over 14 days, twelve weeks of daily sessions as a grid of slanted
/// pixels, and tokens by model as a donut. Each chart is one focus stop that
/// the arrow keys walk (in the grid, Up and Down move a day and Left and Right
/// a week); the point under the pointer or the cursor shows its value, and
/// VoiceOver reads it and adjusts it by swiping up or down. Drawn by hand with
/// shapes, in the theme's chart colours.
public struct UsageDashboard: View {
    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            UsageStats()
            UsageSection("Requests") { RequestsLineChart() }
            UsageSection("Daily sessions") { SessionsHeatmap() }
            UsageSection("Tokens by model") { ModelDonut() }
        }
    }
}

/// The demo's numbers. Fixed data, so every render is the same.
private enum Usage {
    struct Stat: Identifiable {
        let label: String
        let value: String
        let delta: Double
        var lowerIsBetter = false
        var id: String { label }
    }

    struct Series {
        let label: String
        let values: [Double]
    }

    struct Model {
        let label: String
        let tokens: Double
    }

    // Requests per day, Oct 17 to Oct 30 (the dips are weekends).
    static let days = (17...30).map { "Oct \($0)" }
    static let series = [
        Series(label: "Interactive", values: [1240, 1180, 1610, 1720, 1690, 1840, 1910, 1320, 1250, 1880, 1960, 2040, 2110, 2230]),
        Series(label: "Batch", values: [620, 580, 940, 1010, 980, 1120, 1170, 700, 660, 1210, 1290, 1340, 1380, 1460]),
    ]
    static let requestTicks: [Double] = [0, 1000, 2000]
    static let requestTop: Double = 2500
    static let totalRequests = series.reduce(0) { $0 + $1.values.reduce(0, +) }

    // Agent sessions per day for 12 weeks: Monday, Aug 10 to Friday, Oct 30.
    static let sessions: [Int] = (0..<82).map { day in
        day % 7 >= 5 ? (day * 3 + day / 7) % 6 : 8 + (day * 37) % 23 + day / 6
    }
    static let peakSessions = sessions.max() ?? 1
    static let levels = 4
    static let calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "UTC") ?? .gmt
        return calendar
    }()
    static let firstDay = calendar.date(from: DateComponents(year: 2026, month: 8, day: 10)) ?? .now
    static let weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    static let months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

    // Tokens by model, in millions.
    static let models = [
        Model(label: "Reasoning", tokens: 41.2),
        Model(label: "General", tokens: 28.7),
        Model(label: "Fast", tokens: 16.4),
        Model(label: "Embeddings", tokens: 7.3),
    ]
    static let totalTokens = models.reduce(0) { $0 + $1.tokens }

    static let stats = [
        Stat(label: "Requests", value: totalRequests.formatted(.number.notation(.compactName).precision(.fractionLength(1)).locale(Locale(identifier: "en"))), delta: 12.6),
        Stat(label: "Tokens", value: "\(totalTokens.formatted(.number.precision(.fractionLength(1)).locale(Locale(identifier: "en"))))M", delta: 8.1),
        Stat(label: "p95 latency", value: "1.8s", delta: -6.2, lowerIsBetter: true),
        Stat(label: "Error rate", value: "0.42%", delta: -12, lowerIsBetter: true),
    ]

    /// A day of the heatmap as words: "Friday, October 30".
    static func dayName(_ index: Int) -> String {
        let date = calendar.date(byAdding: .day, value: index, to: firstDay) ?? firstDay
        let parts = calendar.dateComponents([.month, .day], from: date)
        return "\(weekdays[index % 7]), \(months[(parts.month ?? 1) - 1]) \(parts.day ?? 1)"
    }

    /// The first three letters of the month a heatmap day falls in.
    static func monthShort(_ index: Int) -> String {
        let date = calendar.date(byAdding: .day, value: index, to: firstDay) ?? firstDay
        return String(months[(calendar.component(.month, from: date)) - 1].prefix(3))
    }

    static func isFirstOfMonth(_ index: Int) -> Bool {
        let date = calendar.date(byAdding: .day, value: index, to: firstDay) ?? firstDay
        return calendar.component(.day, from: date) == 1
    }

    /// The colour step of a day: 0 when empty, then 1 to `levels` by share of the peak.
    static func level(_ value: Int) -> Int {
        value <= 0 ? 0 : min(levels, Int((Double(value) / Double(peakSessions) * Double(levels)).rounded(.up)))
    }

    static func number(_ value: Double) -> String {
        value.formatted(.number.precision(.fractionLength(0)).locale(Locale(identifier: "en")))
    }

    static func share(_ tokens: Double) -> String {
        "\(Int((tokens / totalTokens * 100).rounded()))%"
    }
}

/// A mono label over a chart, marked as a heading for VoiceOver.
private struct UsageSection<Content: View>: View {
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

/// The headline numbers, two or four to a row as the width allows.
private struct UsageStats: View {
    @Environment(\.tutnTheme) private var theme

    var body: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 120), spacing: 14, alignment: .topLeading)], alignment: .leading, spacing: 4) {
            ForEach(Usage.stats) { stat in
                let good = stat.lowerIsBetter ? stat.delta < 0 : stat.delta > 0
                let sign = stat.delta > 0 ? "+" : "−"
                VStack(alignment: .leading, spacing: 2) {
                    Text(stat.label)
                        .font(.system(size: 12))
                        .foregroundStyle(theme.muted)
                    Text(stat.value)
                        .font(.system(size: 20, weight: .semibold, design: .monospaced))
                        .foregroundStyle(theme.text)
                    TUTNBadge("\(sign)\(abs(stat.delta).formatted())%", tone: good ? .success : .danger)
                        .padding(.top, 4)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.vertical, 10)
                .overlay(alignment: .top) { Rectangle().fill(theme.line).frame(height: 1) }
                .accessibilityElement(children: .combine)
            }
        }
    }
}

/// Where the line chart's points sit in a frame: value labels in a column at
/// the left, the x positions inset so the end dots fit, and room at the top
/// for the highest dot.
private struct LinePlot {
    static let axisWidth: CGFloat = 26
    static let inset: CGFloat = 6
    let rect: CGRect
    let count: Int

    init(size: CGSize, count: Int) {
        rect = CGRect(x: Self.axisWidth, y: 6, width: max(1, size.width - Self.axisWidth), height: max(1, size.height - 6))
        self.count = count
    }

    func x(_ index: Int) -> CGFloat {
        rect.minX + Self.inset + (rect.width - Self.inset * 2) * CGFloat(index) / CGFloat(max(1, count - 1))
    }

    func y(_ value: Double) -> CGFloat {
        rect.maxY - rect.height * CGFloat(value / Usage.requestTop)
    }

    func index(at x: CGFloat) -> Int {
        let fraction = (x - rect.minX - Self.inset) / max(1, rect.width - Self.inset * 2)
        return min(count - 1, max(0, Int((fraction * CGFloat(count - 1)).rounded())))
    }
}

/// One series as a polyline through its days.
private struct SeriesLine: Shape {
    let values: [Double]

    func path(in rect: CGRect) -> Path {
        let plot = LinePlot(size: rect.size, count: values.count)
        var path = Path()
        for (index, value) in values.enumerated() {
            let point = CGPoint(x: rect.minX + plot.x(index), y: rect.minY + plot.y(value))
            if index == 0 { path.move(to: point) } else { path.addLine(to: point) }
        }
        return path
    }
}

/// Requests per day, two series. The chosen day gets a crosshair and a dot
/// on each line; the last day always has its dots.
private struct RequestsLineChart: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var selected = Usage.days.count - 1
    @State private var drawn: CGFloat = 0

    private var last: Int { Usage.days.count - 1 }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 12) {
                legend
                Spacer(minLength: 8)
                readout
            }
            plot.frame(height: 128)
            HStack {
                Text(Usage.days[0])
                Spacer(minLength: 0)
                Text(Usage.days[last])
            }
            .font(.system(size: 10, design: .monospaced))
            .foregroundStyle(theme.muted)
            .padding(.leading, LinePlot.axisWidth)
            .accessibilityHidden(true)
        }
        .onAppear {
            if reduceMotion { drawn = 1 } else { withAnimation(.easeOut(duration: 0.8)) { drawn = 1 } }
        }
    }

    private func color(_ index: Int) -> Color {
        index < theme.chart.count ? theme.chart[index] : theme.lineStrong
    }

    private var legend: some View {
        HStack(spacing: 10) {
            ForEach(Usage.series.indices, id: \.self) { index in
                HStack(spacing: 5) {
                    Capsule().fill(color(index)).frame(width: 12, height: 3)
                    Text(Usage.series[index].label)
                }
            }
        }
        .font(.system(size: 11))
        .foregroundStyle(theme.muted)
        .accessibilityHidden(true)
    }

    private var readout: some View {
        HStack(spacing: 6) {
            Text(Usage.days[selected]).foregroundStyle(theme.muted)
            ForEach(Usage.series.indices, id: \.self) { index in
                Text(Usage.number(Usage.series[index].values[selected])).foregroundStyle(theme.text)
            }
        }
        .font(.system(size: 11, weight: .medium, design: .monospaced))
        .padding(.horizontal, 7)
        .padding(.vertical, 3)
        .background(theme.background, in: RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(theme.lineStrong))
        .accessibilityHidden(true)
    }

    private var plot: some View {
        GeometryReader { proxy in
            let geometry = LinePlot(size: proxy.size, count: Usage.days.count)
            ZStack(alignment: .topLeading) {
                ForEach(Usage.requestTicks, id: \.self) { tick in
                    Path { path in
                        path.move(to: CGPoint(x: geometry.rect.minX, y: geometry.y(tick)))
                        path.addLine(to: CGPoint(x: geometry.rect.maxX, y: geometry.y(tick)))
                    }
                    .stroke(theme.line, lineWidth: 1)
                    Text(tick == 0 ? "0" : "\(Int(tick / 1000))K")
                        .font(.system(size: 10, design: .monospaced))
                        .foregroundStyle(theme.muted)
                        .frame(width: LinePlot.axisWidth - 6, alignment: .trailing)
                        .position(x: (LinePlot.axisWidth - 6) / 2, y: geometry.y(tick))
                }
                Path { path in
                    path.move(to: CGPoint(x: geometry.x(selected), y: geometry.rect.minY))
                    path.addLine(to: CGPoint(x: geometry.x(selected), y: geometry.rect.maxY))
                }
                .stroke(theme.lineStrong, lineWidth: 1)
                ForEach(Usage.series.indices, id: \.self) { index in
                    SeriesLine(values: Usage.series[index].values)
                        .trim(from: 0, to: drawn)
                        .stroke(color(index), style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                }
                ForEach(Usage.series.indices, id: \.self) { index in
                    ForEach(Array(Set([selected, last])).sorted(), id: \.self) { day in
                        Circle()
                            .fill(color(index))
                            .frame(width: day == selected ? 9 : 6, height: day == selected ? 9 : 6)
                            .overlay(Circle().stroke(theme.surface, lineWidth: 2))
                            .position(x: geometry.x(day), y: geometry.y(Usage.series[index].values[day]))
                            .opacity(drawn)
                    }
                }
            }
            .contentShape(Rectangle())
            .onContinuousHover { phase in
                if case .active(let location) = phase { selected = geometry.index(at: location.x) }
            }
            .onTapGesture { location in selected = geometry.index(at: location.x) }
        }
        .focusable()
        .onKeyPress(keys: [.leftArrow, .rightArrow, .home, .end]) { press in
            switch press.key {
            case .leftArrow: selected = max(0, selected - 1)
            case .rightArrow: selected = min(last, selected + 1)
            case .home: selected = 0
            default: selected = last
            }
            return .handled
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Requests per day, last 14 days")
        .accessibilityValue(spokenValue)
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: selected = min(last, selected + 1)
            case .decrement: selected = max(0, selected - 1)
            @unknown default: break
            }
        }
    }

    private var spokenValue: String {
        let values = Usage.series.map { "\($0.label) \(Usage.number($0.values[selected])) requests" }
        return "\(Usage.days[selected]): \(values.joined(separator: ", "))"
    }
}

/// Twelve weeks of sessions: a column per week, a row per weekday, each day
/// a slanted pixel tinted from the surface towards the accent.
private struct SessionsHeatmap: View {
    @Environment(\.tutnTheme) private var theme
    @State private var selected = Usage.sessions.count - 1

    private let cell: CGFloat = 12
    private let gap: CGFloat = 3
    private let labelWidth: CGFloat = 26
    private var count: Int { Usage.sessions.count }
    private var weeks: Int { (count + 6) / 7 }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            months
            HStack(alignment: .top, spacing: 0) {
                weekdays
                grid
            }
            HStack(spacing: 8) {
                Text("\(Usage.dayName(selected)) · \(Usage.sessions[selected]) sessions")
                    .foregroundStyle(theme.muted)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
                Spacer(minLength: 8)
                key
            }
            .font(.system(size: 11))
            .accessibilityHidden(true)
        }
    }

    private var months: some View {
        ZStack(alignment: .topLeading) {
            ForEach(0..<weeks, id: \.self) { week in
                let days = (week * 7)..<min(count, week * 7 + 7)
                if week == 0 || days.contains(where: Usage.isFirstOfMonth) {
                    Text(Usage.monthShort(days.first(where: Usage.isFirstOfMonth) ?? week * 7))
                        .offset(x: CGFloat(week) * (cell + gap))
                }
            }
        }
        .font(.system(size: 10, design: .monospaced))
        .foregroundStyle(theme.muted)
        .padding(.leading, labelWidth)
        .accessibilityHidden(true)
    }

    private var weekdays: some View {
        VStack(alignment: .leading, spacing: gap) {
            ForEach(0..<7, id: \.self) { row in
                Text(row % 2 == 0 ? String(Usage.weekdays[row].prefix(3)) : "")
                    .frame(height: cell)
            }
        }
        .font(.system(size: 10, design: .monospaced))
        .foregroundStyle(theme.muted)
        .frame(width: labelWidth, alignment: .leading)
        .accessibilityHidden(true)
    }

    private var grid: some View {
        HStack(spacing: gap) {
            ForEach(0..<weeks, id: \.self) { week in
                VStack(spacing: gap) {
                    ForEach(0..<7, id: \.self) { row in
                        let day = week * 7 + row
                        if day < count {
                            pixel(level: Usage.level(Usage.sessions[day]), chosen: day == selected)
                                .onHover { inside in if inside { selected = day } }
                                .onTapGesture { selected = day }
                        } else {
                            Color.clear.frame(width: cell, height: cell)
                        }
                    }
                }
            }
        }
        .focusable()
        .onKeyPress(keys: [.upArrow, .downArrow, .leftArrow, .rightArrow, .home, .end]) { press in
            // Up and Down move a day within the week, Left and Right a week.
            // Nothing wraps, and the days past the end are skipped.
            switch press.key {
            case .upArrow: if selected % 7 > 0 { selected -= 1 }
            case .downArrow: if selected % 7 < 6, selected + 1 < count { selected += 1 }
            case .leftArrow: if selected >= 7 { selected -= 7 }
            case .rightArrow: if selected + 7 < count { selected += 7 }
            case .home: selected = 0
            default: selected = count - 1
            }
            return .handled
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Agent sessions per day, last 12 weeks")
        .accessibilityValue("\(Usage.dayName(selected)), \(Usage.sessions[selected]) sessions")
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: selected = min(count - 1, selected + 1)
            case .decrement: selected = max(0, selected - 1)
            @unknown default: break
            }
        }
    }

    // Level 0 is the raised surface; each step lays more of the accent over
    // it, so lightness moves one way in every theme.
    private func pixel(level: Int, chosen: Bool) -> some View {
        let shape = RoundedRectangle(cornerRadius: 2.5, style: .continuous)
        return shape.fill(theme.surfaceRaised)
            .overlay(shape.fill(theme.accent.opacity(Double(level) / Double(Usage.levels))))
            .overlay { if chosen { shape.strokeBorder(theme.text, lineWidth: 1.5) } }
            .frame(width: cell, height: cell)
            .transformEffect(tutnSlant(width: cell))
    }

    private var key: some View {
        HStack(spacing: 4) {
            Text("Less").foregroundStyle(theme.muted)
            ForEach(0...Usage.levels, id: \.self) { level in
                pixel(level: level, chosen: false).scaleEffect(0.8)
            }
            Text("More").foregroundStyle(theme.muted)
        }
    }
}

/// An annular slice of the donut, from 12 o'clock clockwise, with a gap of
/// even width on both sides. `lift` pushes the outer edge out.
private struct DonutSlice: Shape {
    let start: Double
    let end: Double
    let thickness: CGFloat
    var lift: CGFloat
    let gap: CGFloat = 2

    var animatableData: CGFloat {
        get { lift }
        set { lift = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let center = CGPoint(x: rect.midX, y: rect.midY)
        let base = min(rect.width, rect.height) / 2 - 3
        let outer = base + lift
        let inner = base - thickness
        let from = -Double.pi / 2 + start * 2 * .pi
        let to = -Double.pi / 2 + end * 2 * .pi
        let outerPad = Double(gap / 2 / outer)
        let innerPad = Double(gap / 2 / inner)
        var path = Path()
        path.addArc(center: center, radius: outer, startAngle: .radians(from + outerPad), endAngle: .radians(to - outerPad), clockwise: false)
        path.addArc(center: center, radius: inner, startAngle: .radians(to - innerPad), endAngle: .radians(from + innerPad), clockwise: true)
        path.closeSubpath()
        return path
    }
}

/// Tokens by model. The total sits in the middle; pointing at a slice, or
/// walking them with the arrow keys, lifts it and shows its share instead.
private struct ModelDonut: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @FocusState private var focused: Bool
    @State private var cursor = 0
    @State private var hovered: Int?
    @State private var appeared = false

    private let size: CGFloat = 124
    private let thickness: CGFloat = 18
    private var shown: Int? { hovered ?? (focused ? cursor : nil) }
    private var last: Int { Usage.models.count - 1 }

    // Where each slice starts and ends, as fractions of the turn.
    private var bounds: [(start: Double, end: Double)] {
        var start = 0.0
        return Usage.models.map { model in
            let end = start + model.tokens / Usage.totalTokens
            defer { start = end }
            return (start, end)
        }
    }

    var body: some View {
        HStack(spacing: 18) {
            donut
            legend
        }
    }

    private func color(_ index: Int) -> Color {
        index < theme.chart.count ? theme.chart[index] : theme.lineStrong
    }

    private var donut: some View {
        ZStack {
            ForEach(Usage.models.indices, id: \.self) { index in
                DonutSlice(start: bounds[index].start, end: bounds[index].end, thickness: thickness, lift: shown == index ? 3 : 0)
                    .fill(color(index))
                    .opacity(shown == nil || shown == index ? 1 : 0.4)
            }
            center
        }
        .frame(width: size, height: size)
        .scaleEffect(appeared ? 1 : 0.92)
        .opacity(appeared ? 1 : 0)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.15), value: shown)
        .contentShape(Circle())
        .onContinuousHover { phase in
            if case .active(let location) = phase { hovered = slice(at: location) } else { hovered = nil }
        }
        .onTapGesture { location in
            if let index = slice(at: location) { cursor = index }
        }
        .focusable()
        .focused($focused)
        .onKeyPress(keys: [.leftArrow, .rightArrow, .home, .end, .escape]) { press in
            switch press.key {
            case .leftArrow: cursor = max(0, cursor - 1)
            case .rightArrow: cursor = min(last, cursor + 1)
            case .home: cursor = 0
            case .end: cursor = last
            default: focused = false
            }
            return .handled
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Tokens by model")
        .accessibilityValue(describe(cursor))
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: cursor = min(last, cursor + 1)
            case .decrement: cursor = max(0, cursor - 1)
            @unknown default: break
            }
        }
        .onAppear {
            if reduceMotion { appeared = true } else { withAnimation(.easeOut(duration: 0.5)) { appeared = true } }
        }
    }

    private var center: some View {
        VStack(spacing: 1) {
            if let index = shown {
                Text(Usage.models[index].tokens.formatted(.number.precision(.fractionLength(1))))
                    .font(.system(size: 18, weight: .semibold, design: .monospaced))
                    .foregroundStyle(theme.text)
                Text("\(Usage.models[index].label) · \(Usage.share(Usage.models[index].tokens))")
                    .font(.system(size: 10))
                    .foregroundStyle(theme.muted)
            } else {
                Text(Usage.totalTokens.formatted(.number.precision(.fractionLength(1))))
                    .font(.system(size: 18, weight: .semibold, design: .monospaced))
                    .foregroundStyle(theme.text)
                Text("M tokens")
                    .font(.system(size: 10))
                    .foregroundStyle(theme.muted)
            }
        }
        .frame(width: size - thickness * 2 - 12)
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .accessibilityHidden(true)
    }

    private var legend: some View {
        VStack(alignment: .leading, spacing: 7) {
            ForEach(Usage.models.indices, id: \.self) { index in
                HStack(spacing: 8) {
                    SlantedPixel(size: 8, color: color(index))
                    Text(Usage.models[index].label)
                        .foregroundStyle(shown == index ? theme.text : theme.muted)
                    Spacer(minLength: 6)
                    Text(Usage.share(Usage.models[index].tokens))
                        .font(.system(size: 11, design: .monospaced))
                        .foregroundStyle(theme.muted)
                }
                .font(.system(size: 12))
                .contentShape(Rectangle())
                .onHover { inside in hovered = inside ? index : nil }
            }
        }
        .frame(maxWidth: .infinity)
        .accessibilityHidden(true)
    }

    // The slice under a point in the donut's frame, by its angle from 12
    // o'clock, or nil off the ring.
    private func slice(at location: CGPoint) -> Int? {
        let dx = location.x - size / 2, dy = location.y - size / 2
        let distance = (dx * dx + dy * dy).squareRoot()
        let outer = size / 2
        guard distance <= outer, distance >= outer - thickness - 9 else { return nil }
        var angle = atan2(Double(dx), Double(-dy))
        if angle < 0 { angle += 2 * .pi }
        let turn = angle / (2 * .pi)
        return bounds.firstIndex { turn >= $0.start && turn < $0.end } ?? last
    }

    private func describe(_ index: Int) -> String {
        let model = Usage.models[index]
        return "\(model.label), \(model.tokens.formatted(.number.precision(.fractionLength(1)))) million tokens, \(Usage.share(model.tokens))"
    }
}

#Preview {
    TUTNCard("Usage dashboard") { UsageDashboard() }
        .padding()
        .frame(width: 360)
        .background(TUTNTheme.sage.background)
}
