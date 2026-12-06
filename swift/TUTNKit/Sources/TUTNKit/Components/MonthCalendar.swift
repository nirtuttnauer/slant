import SwiftUI

/// A month date picker. Click a start date, then an end date. With the grid
/// focused, arrow keys move by day or week and Return picks the focused day.
public struct MonthCalendar: View {
    @Environment(\.tutnTheme) private var theme
    @State private var month: Date
    @State private var focusedDay: Date
    @State private var rangeStart: Date
    @State private var rangeEnd: Date?
    @FocusState private var gridFocused: Bool

    private let calendar: Calendar
    private let today: Date
    private let weekdays = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]

    public init() {
        var calendar = Calendar(identifier: .gregorian)
        calendar.firstWeekday = 2
        let today = calendar.startOfDay(for: .now)
        self.calendar = calendar
        self.today = today
        _month = State(initialValue: calendar.dateInterval(of: .month, for: today)?.start ?? today)
        _focusedDay = State(initialValue: today)
        _rangeStart = State(initialValue: calendar.date(byAdding: .day, value: 2, to: today) ?? today)
        _rangeEnd = State(initialValue: calendar.date(byAdding: .day, value: 6, to: today))
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Button { shiftMonth(by: -1) } label: { SlantIcon.chevronLeft }
                    .buttonStyle(.tutnGhost)
                    .accessibilityLabel("Previous month")
                Spacer()
                Text(month.formatted(.dateTime.month(.wide).year()))
                    .font(.system(size: 14, weight: .semibold))
                Spacer()
                Button { shiftMonth(by: 1) } label: { SlantIcon.chevronRight }
                    .buttonStyle(.tutnGhost)
                    .accessibilityLabel("Next month")
            }
            Grid(horizontalSpacing: 2, verticalSpacing: 2) {
                GridRow {
                    ForEach(weekdays, id: \.self) { day in
                        Text(day)
                            .font(.system(size: 11, weight: .medium, design: .monospaced))
                            .foregroundStyle(theme.muted)
                            .frame(maxWidth: .infinity)
                    }
                }
                ForEach(0..<6, id: \.self) { week in
                    GridRow {
                        ForEach(days[(week * 7)..<(week * 7 + 7)], id: \.self) { day in
                            dayButton(day)
                        }
                    }
                }
            }
            .focusable()
            .focused($gridFocused)
            .onKeyPress(.leftArrow) { moveFocus(by: -1) }
            .onKeyPress(.rightArrow) { moveFocus(by: 1) }
            .onKeyPress(.upArrow) { moveFocus(by: -7) }
            .onKeyPress(.downArrow) { moveFocus(by: 7) }
            .onKeyPress(.return) { pick(focusedDay); return .handled }
            HStack(spacing: 8) {
                SlantedPixel(size: 7)
                Text(summary).font(.system(size: 13)).foregroundStyle(theme.muted)
            }
            .padding(.top, 2)
        }
    }

    /// The 42 days shown for the month, starting on Monday.
    private var days: [Date] {
        let offset = (calendar.component(.weekday, from: month) - calendar.firstWeekday + 7) % 7
        let first = calendar.date(byAdding: .day, value: -offset, to: month) ?? month
        return (0..<42).compactMap { calendar.date(byAdding: .day, value: $0, to: first) }
    }

    private func dayButton(_ day: Date) -> some View {
        let isEdge = day == rangeStart || day == rangeEnd
        let isBetween = rangeEnd.map { day > rangeStart && day < $0 } ?? false
        let outside = !calendar.isDate(day, equalTo: month, toGranularity: .month)
        let shape = RoundedRectangle(cornerRadius: isBetween ? 0 : theme.smallRadius, style: .continuous)
        return Button { pick(day) } label: {
            Text("\(calendar.component(.day, from: day))")
                .font(.system(size: 13, design: .monospaced))
                .foregroundStyle(isEdge ? theme.accentText : theme.text)
                .opacity(outside ? 0.45 : 1)
                .frame(maxWidth: .infinity, minHeight: 32)
                .background(shape.fill(isEdge ? theme.accent : isBetween ? theme.accentSoft : .clear))
                .overlay(shape.strokeBorder(day == today ? theme.lineStrong : .clear))
                .overlay(shape.strokeBorder(gridFocused && day == focusedDay ? theme.accent : .clear, lineWidth: 2))
                .contentShape(shape)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(day.formatted(.dateTime.weekday(.wide).month(.wide).day()))
        .accessibilityAddTraits(isEdge || isBetween ? .isSelected : [])
    }

    private var summary: String {
        let start = rangeStart.formatted(.dateTime.month(.abbreviated).day())
        guard let end = rangeEnd else { return "\(start) · pick an end date" }
        let count = (calendar.dateComponents([.day], from: rangeStart, to: end).day ?? 0) + 1
        return "\(start) – \(end.formatted(.dateTime.month(.abbreviated).day())) · \(count) days"
    }

    private func pick(_ day: Date) {
        focusedDay = day
        if rangeEnd != nil || day < rangeStart {
            rangeStart = day
            rangeEnd = nil
        } else {
            rangeEnd = day
        }
    }

    private func shiftMonth(by step: Int) {
        month = calendar.date(byAdding: .month, value: step, to: month) ?? month
    }

    private func moveFocus(by step: Int) -> KeyPress.Result {
        guard let next = calendar.date(byAdding: .day, value: step, to: focusedDay) else { return .ignored }
        focusedDay = next
        if !calendar.isDate(next, equalTo: month, toGranularity: .month) {
            month = calendar.dateInterval(of: .month, for: next)?.start ?? month
        }
        return .handled
    }
}

#Preview {
    TUTNCard("Date range") { MonthCalendar() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
