import SwiftUI

/// Sixteen weeks of agent sessions as a grid of slanted pixels, one per day and
/// sized by how busy it was. Week, Month and Quarter roll the totals: sessions
/// in the period, focus hours toward a weekly target, and the average session
/// on a ruler. Tap a day, or move with the arrow keys, to read it; choose a
/// period to go back to its total.
public struct ActivityOverview: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.layoutDirection) private var layoutDirection
    @State private var period: Period = .week
    @State private var selected: Int?

    public init() {}

    enum Period: String, CaseIterable, Identifiable {
        case week = "Week", month = "Month", quarter = "Quarter"
        var id: Self { self }

        /// Days in the period, ending today.
        var days: Int {
            switch self {
            case .week: 7
            case .month: 30
            case .quarter: 91
            }
        }

        /// Focus hours to aim for: thirty a week.
        var target: Double {
            switch self {
            case .week: 30
            case .month: 130
            case .quarter: 390
            }
        }

        var span: String {
            switch self {
            case .week: "Last 7 days"
            case .month: "Last 30 days"
            case .quarter: "Last 13 weeks"
            }
        }
    }

    struct Day {
        let date: Date
        let sessions: Int
        /// The day's average session, in minutes.
        let minutes: Int
    }

    struct Totals {
        let sessions: Int
        let hours: Double
        let average: Int
        /// Change against the period before, in percent.
        let delta: Int
        let hoursDelta: Int
    }

    static let utc: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = .gmt
        return calendar
    }()

    /// Today, fixed so the piece always draws the same days.
    static let end = utc.date(from: DateComponents(year: 2026, month: 10, day: 30)) ?? .now
    /// 26 weeks: the longest period and the one before it.
    static let dayCount = 182
    /// The grid's sixteen weeks, Monday 13 July to Friday 30 October.
    static let weeks = 16
    static let shown = 110
    static let first = dayCount - shown
    static let healthy = 25...40
    static let weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

    /// Sessions per day from the web recipe's seeded generator, so both
    /// platforms draw the same days.
    static let history: [Day] = {
        var random = Mulberry32(seed: 0x51A7)
        return (0..<dayCount).map { index in
            let date = utc.date(byAdding: .day, value: index - (dayCount - 1), to: end) ?? end
            let weekday = utc.component(.weekday, from: date)
            let weekend = weekday == 1 || weekday == 7
            let quiet = random.next(), load = random.next(), pace = random.next()
            let busy = (weekend ? 2.5 : 6.5) * (0.5 + load) + Double(index) / Double(dayCount) * 3
            let sessions = quiet < (weekend ? 0.4 : 0.06) ? 0 : max(1, Int(jsRound(busy)))
            return Day(date: date, sessions: sessions, minutes: Int(jsRound(20 + pace * 24)))
        }
    }()

    static let peak = max(1, history.suffix(shown).map(\.sessions).max() ?? 1)
    static let summary: String = {
        let days = history.suffix(shown)
        let total = days.reduce(0) { $0 + $1.sessions }
        let active = days.filter { $0.sessions > 0 }.count
        return "\(total.formatted()) sessions in total, on \(active) of \(shown) days."
    }()

    static func totals(_ period: Period) -> Totals {
        let current = sum(history.suffix(period.days))
        let previous = sum(history.dropLast(period.days).suffix(period.days))
        return Totals(sessions: current.sessions, hours: current.hours, average: current.average,
                      delta: change(Double(current.sessions), from: Double(previous.sessions)),
                      hoursDelta: change(current.hours, from: previous.hours))
    }

    private static func sum(_ days: ArraySlice<Day>) -> (sessions: Int, hours: Double, average: Int) {
        let sessions = days.reduce(0) { $0 + $1.sessions }
        let minutes = days.reduce(0) { $0 + $1.sessions * $1.minutes }
        let average = sessions == 0 ? 0 : Int(jsRound(Double(minutes) / Double(sessions)))
        return (sessions, jsRound(Double(minutes) / 6) / 10, average)
    }

    private static func change(_ value: Double, from previous: Double) -> Int {
        previous == 0 ? 0 : Int(jsRound((value - previous) / previous * 100))
    }

    static func signed(_ percent: Int) -> String {
        "\(percent > 0 ? "+" : percent < 0 ? "−" : "")\(abs(percent))%"
    }

    static func dayLabel(_ date: Date) -> String {
        date.formatted(Date.FormatStyle(timeZone: .gmt).weekday(.abbreviated).day().month(.abbreviated))
    }

    /// Month names by column, as Slant's DayGrid places them: over the week
    /// that holds the 1st (the first column takes the month it starts in),
    /// dropping a label crowded by the next or with no room before the end.
    static let monthLabels: [Int: String] = {
        var marks: [(column: Int, date: Date)] = []
        for column in 0..<weeks {
            let week = (0..<7).map { first + column * 7 + $0 }.filter { $0 < dayCount }
            if let day = week.first(where: { utc.component(.day, from: history[$0].date) == 1 }) {
                marks.append((column, history[day].date))
            } else if column == 0 {
                marks.append((0, history[first].date))
            }
        }
        var labels: [Int: String] = [:]
        for (index, mark) in marks.enumerated() {
            let room = index + 1 < marks.count ? marks[index + 1].column - mark.column >= 3 : marks.count == 1 || weeks - mark.column >= 2
            if room { labels[mark.column] = mark.date.formatted(Date.FormatStyle(timeZone: .gmt).month(.abbreviated)) }
        }
        return labels
    }()

    public var body: some View {
        let totals = Self.totals(period)
        VStack(alignment: .leading, spacing: 14) {
            periodPicker
            figure(totals)
            dayGrid
            focus(totals)
            pace(totals)
        }
    }

    // Week / Month / Quarter, drawn like Slant's small segmented control.
    private var periodPicker: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return HStack(spacing: 2) {
            ForEach(Period.allCases) { item in
                Button(item.rawValue) { choose(item) }
                    .buttonStyle(.plain)
                    .font(.system(size: 12, weight: .medium, design: .monospaced))
                    .padding(.horizontal, 10)
                    .frame(minHeight: 26)
                    .foregroundStyle(period == item ? theme.text : theme.muted)
                    .background(RoundedRectangle(cornerRadius: max(theme.smallRadius - 2, 2), style: .continuous)
                        .fill(period == item ? theme.surfaceRaised : .clear))
                    .accessibilityAddTraits(period == item ? .isSelected : [])
            }
        }
        .padding(3)
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.line))
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Period")
    }

    // The headline: the period's sessions, or the chosen day's, rolling to each new number.
    private func figure(_ totals: Totals) -> some View {
        let day = selected.map { Self.history[$0] }
        let count = day?.sessions ?? totals.sessions
        return VStack(alignment: .leading, spacing: 4) {
            Text(day.map { Self.dayLabel($0.date) } ?? period.span)
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                Text(count.formatted())
                    .font(.system(size: 30, weight: .semibold, design: .monospaced))
                    .contentTransition(.numericText(value: Double(count)))
                Text(count == 1 ? "session" : "sessions")
                    .font(.system(size: 13))
                    .foregroundStyle(theme.muted)
                if day == nil {
                    TUTNBadge(Self.signed(totals.delta), tone: totals.delta >= 0 ? .success : .danger)
                }
            }
            Text(day.map { "\($0.minutes) min average session" } ?? "Against the \(period.days) days before")
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
        }
        .accessibilityElement(children: .combine)
    }

    // One column per week and one row per weekday, Monday first.
    private var dayGrid: some View {
        VStack(alignment: .leading, spacing: 8) {
            Grid(horizontalSpacing: 3, verticalSpacing: 3) {
                GridRow {
                    Color.clear.gridCellUnsizedAxes([.horizontal, .vertical])
                    ForEach(0..<Self.weeks, id: \.self) { week in
                        Color.clear
                            .frame(height: 12)
                            .overlay(alignment: .leading) {
                                if let month = Self.monthLabels[week] { Text(month).fixedSize() }
                            }
                    }
                }
                ForEach(0..<7, id: \.self) { weekday in
                    GridRow {
                        Text([0, 2, 4].contains(weekday) ? Self.weekdays[weekday] : "")
                            .gridColumnAlignment(.leading)
                        ForEach(0..<Self.weeks, id: \.self) { week in
                            cell(Self.first + week * 7 + weekday)
                        }
                    }
                }
            }
            .font(.system(size: 9, design: .monospaced))
            .foregroundStyle(theme.muted)
            .contentShape(Rectangle())
            .focusable()
            .onKeyPress(keys: [.upArrow, .downArrow, .leftArrow, .rightArrow, .home, .end, .pageUp, .pageDown]) { press in
                move(press.key, toEdge: press.modifiers.contains(.control))
                return .handled
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Agent sessions per day")
            .accessibilityValue(selected.map { Self.dayLabel(Self.history[$0].date) + ": \(Self.history[$0].sessions) sessions" } ?? Self.summary)
            .accessibilityAdjustableAction { direction in
                switch direction {
                case .increment: move(.downArrow)
                case .decrement: move(.upArrow)
                @unknown default: break
                }
            }

            Text(Self.summary)
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
                .accessibilityHidden(true)
        }
    }

    // A day: a slanted pixel sized by the square root of its share of the
    // busiest day, faint when nobody worked; the chosen day takes a ring.
    @ViewBuilder
    private func cell(_ index: Int) -> some View {
        if index < Self.history.count {
            let day = Self.history[index]
            let level = (Double(day.sessions) / Double(Self.peak)).squareRoot()
            ZStack {
                DayDot(scale: day.sessions == 0 ? 0.26 : 0.36 + 0.44 * level)
                    .fill(day.sessions == 0 ? theme.lineStrong : theme.accent)
                if selected == index {
                    DayDot(scale: 1).stroke(theme.text, lineWidth: 1.5)
                }
            }
            .aspectRatio(1, contentMode: .fit)
            .contentShape(Rectangle())
            .onTapGesture { select(index) }
        } else {
            Color.clear.aspectRatio(1, contentMode: .fit)
        }
    }

    // Focus hours with a slim bar toward the target, full in success once it is met.
    private func focus(_ totals: Totals) -> some View {
        let ratio = totals.hours / period.target
        let percent = Int(jsRound(ratio * 100))
        return VStack(alignment: .leading, spacing: 2) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Focus hours")
                    .font(.system(size: 12))
                    .foregroundStyle(theme.muted)
                HStack(alignment: .firstTextBaseline, spacing: 3) {
                    Text(totals.hours, format: .number.precision(.fractionLength(1)))
                        .font(.system(size: 22, weight: .semibold, design: .monospaced))
                        .contentTransition(.numericText(value: totals.hours))
                    Text("h")
                        .font(.system(size: 13, design: .monospaced))
                        .foregroundStyle(theme.muted)
                }
                TUTNBadge(Self.signed(totals.hoursDelta), tone: totals.hoursDelta >= 0 ? .success : .danger)
                    .padding(.top, 4)
            }
            .accessibilityElement(children: .combine)
            GeometryReader { proxy in
                ZStack(alignment: .leading) {
                    Capsule().fill(theme.surfaceRaised)
                    Capsule().fill(ratio >= 1 ? theme.success : theme.accent)
                        .frame(width: proxy.size.width * CGFloat(min(1, ratio)))
                }
            }
            .frame(height: 4)
            .padding(.top, 10)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Focus hours")
            .accessibilityValue("\(percent) percent of \(Int(period.target)) hours")
            Text("\(percent)% of \(Int(period.target)) h")
                .font(.system(size: 11, design: .monospaced))
                .foregroundStyle(theme.muted)
                .contentTransition(.numericText(value: Double(percent)))
                .padding(.top, 4)
                .accessibilityHidden(true)
        }
        .padding(.vertical, 12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .overlay(alignment: .top) { Rectangle().fill(theme.line).frame(height: 1) }
    }

    // The average session on a ruler from 0 to 60 minutes, with the healthy range named.
    private func pace(_ totals: Totals) -> some View {
        let healthy = Self.healthy.contains(totals.average)
        let verdict = healthy ? "Healthy" : totals.average > Self.healthy.upperBound ? "Long" : "Short"
        return VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("Average session")
                    .font(.system(size: 12))
                    .foregroundStyle(theme.muted)
                Spacer(minLength: 8)
                TUTNBadge(verdict, tone: healthy ? .success : .warning)
            }
            RangeRuler(value: Double(totals.average), range: 0...60, ticks: 41,
                       lit: healthy ? theme.accent : theme.warning, rest: theme.lineStrong,
                       rtl: layoutDirection == .rightToLeft)
                .frame(height: 60)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("Average session length")
                .accessibilityValue("\(totals.average) minutes, \(verdict.lowercased())")
            Text("Healthy range: \(Self.healthy.lowerBound)–\(Self.healthy.upperBound) min")
                .font(.system(size: 11, design: .monospaced))
                .foregroundStyle(theme.muted)
        }
        .padding(.top, 12)
        .overlay(alignment: .top) { Rectangle().fill(theme.line).frame(height: 1) }
    }

    private func choose(_ item: Period) {
        withAnimation(reduceMotion ? nil : .easeOut(duration: 0.45)) {
            period = item
            selected = nil
        }
    }

    private func select(_ index: Int) {
        withAnimation(reduceMotion ? nil : .easeOut(duration: 0.3)) { selected = index }
    }

    // ↑ / ↓ a day, ← / → a week (swapped right to left), Home / End the ends of
    // the week, PageUp / PageDown four weeks, Control-Home / End the whole range.
    private func move(_ key: KeyEquivalent, toEdge: Bool = false) {
        let last = Self.history.count - 1
        let from = selected ?? last
        let weekday = (from - Self.first) % 7
        let back = layoutDirection == .rightToLeft ? 7 : -7
        let to: Int
        switch key {
        case .upArrow: to = from - 1
        case .downArrow: to = from + 1
        case .leftArrow: to = from + back
        case .rightArrow: to = from - back
        case .home: to = toEdge ? Self.first : from - weekday
        case .end: to = toEdge ? last : from + 6 - weekday
        case .pageUp: to = from - 28
        default: to = from + 28
        }
        select(min(last, max(Self.first, to)))
    }
}

/// The slanted pixel as a shape: a rounded square `scale` of its frame,
/// centred, leaning back 9°.
private struct DayDot: Shape {
    var scale: CGFloat

    var animatableData: CGFloat {
        get { scale }
        set { scale = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let side = min(rect.width, rect.height) * scale
        let square = CGRect(x: rect.midX - side / 2, y: rect.midY - side / 2, width: side, height: side)
        let shear = CGFloat(tan(9 * Double.pi / 180))
        let lean = CGAffineTransform(a: 1, b: 0, c: shear, d: 1, tx: -rect.midY * shear, ty: 0)
        return Path(roundedRect: square, cornerRadius: side * 0.26, style: .continuous).applying(lean)
    }
}

/// A ruler of thin ticks leaning back 9° that rise in a smooth hump around the
/// value; ticks up to the value are lit, and the number sits over the peak.
private struct RangeRuler: View {
    var value: Double
    var range: ClosedRange<Double>
    var ticks: Int
    var lit: Color
    var rest: Color
    var rtl: Bool

    var body: some View {
        let span = range.upperBound - range.lowerBound
        let fraction = (min(range.upperBound, max(range.lowerBound, value)) - range.lowerBound) / span
        GeometryReader { proxy in
            let x = proxy.size.width * CGFloat(rtl ? 1 - fraction : fraction)
            ZStack(alignment: .topLeading) {
                Group {
                    RulerTicks(peak: fraction, ticks: ticks, lit: true, rtl: rtl).stroke(lit, style: StrokeStyle(lineWidth: 1.5, lineCap: .round))
                    RulerTicks(peak: fraction, ticks: ticks, lit: false, rtl: rtl).stroke(rest, style: StrokeStyle(lineWidth: 1.5, lineCap: .round))
                }
                .padding(.top, 20)
                .padding(.horizontal, 3)
                Text("\(Int(value)) min")
                    .font(.system(size: 12, weight: .semibold, design: .monospaced))
                    .contentTransition(.numericText(value: value))
                    .fixedSize()
                    .position(x: min(max(x, 26), max(26, proxy.size.width - 26)), y: 7)
            }
        }
    }
}

/// The ruler's ticks: either the lit ones (up to the peak) or the rest.
private struct RulerTicks: Shape {
    var peak: Double
    let ticks: Int
    let lit: Bool
    let rtl: Bool

    var animatableData: Double {
        get { peak }
        set { peak = newValue }
    }

    func path(in rect: CGRect) -> Path {
        var path = Path()
        let lean = CGFloat(tan(9 * Double.pi / 180))
        for index in 0..<ticks {
            let position = Double(index) / Double(max(1, ticks - 1))
            guard (position <= peak + 0.0001) == lit else { continue }
            // Slant's RangeMeter curve: at least 24% tall, a Gaussian hump of width 0.085.
            let distance = (position - peak) / 0.085
            let height = rect.height * CGFloat(0.24 + 0.76 * exp(-distance * distance / 2))
            let x = rect.minX + rect.width * CGFloat(rtl ? 1 - position : position)
            path.move(to: CGPoint(x: x + height * lean / 2, y: rect.maxY))
            path.addLine(to: CGPoint(x: x - height * lean / 2, y: rect.maxY - height))
        }
        return path
    }
}

/// mulberry32, the web recipe's seeded generator.
private struct Mulberry32 {
    var state: UInt32

    init(seed: UInt32) { state = seed }

    mutating func next() -> Double {
        state = state &+ 0x6D2B_79F5
        var mixed = state
        mixed = (mixed ^ (mixed >> 15)) &* (mixed | 1)
        mixed ^= mixed &+ ((mixed ^ (mixed >> 7)) &* (mixed | 61))
        return Double(mixed ^ (mixed >> 14)) / 4_294_967_296
    }
}

/// JavaScript's Math.round (halves round up), so the totals match the web recipe's.
private func jsRound(_ value: Double) -> Double { (value + 0.5).rounded(.down) }

#Preview {
    TUTNCard("Activity") { ActivityOverview() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
