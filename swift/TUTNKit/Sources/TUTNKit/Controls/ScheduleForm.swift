import SwiftUI

/// A "Schedule a review" form, twin of the web `Schedule` recipe (Slant's
/// `DatePicker`, `TimeField` and `Select` in Fields): the date opens a
/// graphical `DatePicker` from today on, the start is a compact `DatePicker`
/// for the hour and minute, and Pickers choose the duration and the repeat.
/// Schedule checks the date and the time: each one missing shows its error,
/// focus moves to the first, and the status line counts them. Once booked, the
/// status line reads the review back, and Change returns to the form with
/// everything kept.
public struct ScheduleForm: View {
    private enum Focus: Hashable { case date, start, change }

    private enum Recurrence: String, CaseIterable, Identifiable {
        case never = "Never", daily = "Daily", weekdays = "Weekdays", weekly = "Weekly"
        var id: Self { self }

        /// How it reads at the end of the sentence; Never adds nothing.
        var every: String? {
            switch self {
            case .never: nil
            case .daily: "every day"
            case .weekdays: "every weekday"
            case .weekly: "every week"
            }
        }
    }

    private static let durations = [15, 30, 45, 60]

    @Environment(\.tutnTheme) private var theme
    @FocusState private var focus: Focus?
    @State private var date: Date?
    @State private var start: Date?
    @State private var duration = 30
    @State private var recurrence = Recurrence.never
    @State private var showCalendar = false
    @State private var checked = false
    @State private var scheduled = false

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            if let booking {
                summary(booking)
            } else {
                fields
            }
            VStack(alignment: .leading, spacing: 8) {
                if booking == nil {
                    Button(action: submit) { Text("Schedule").frame(maxWidth: .infinity) }
                        .buttonStyle(.tutnPrimary)
                } else {
                    Button("Change", action: edit)
                        .buttonStyle(.tutnSecondary)
                        .focused($focus, equals: .change)
                }
                if !status.isEmpty {
                    Text(status)
                        .font(.system(size: 12))
                        .foregroundStyle(theme.muted)
                        .accessibilityAddTraits(.updatesFrequently)
                }
            }
        }
    }

    @ViewBuilder private var fields: some View {
        let errors = self.errors
        field("Date", required: true, description: "Today or later.", error: errors[.date]) {
            Button { showCalendar = true } label: {
                HStack(spacing: 8) {
                    Text(date.map { $0.formatted(.dateTime.weekday(.abbreviated).month(.abbreviated).day()) } ?? "Choose a date")
                        .foregroundStyle(date == nil ? theme.muted : theme.text)
                    Spacer(minLength: 8)
                    SlantIcon.calendar.font(.system(size: 12)).foregroundStyle(theme.muted)
                }
                .font(.system(size: 14))
                .modifier(ScheduleFieldChrome(focused: focus == .date || showCalendar, invalid: errors[.date] != nil))
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .focused($focus, equals: .date)
            .accessibilityLabel("Date")
            .accessibilityValue(date.map { $0.formatted(date: .complete, time: .omitted) } ?? "None")
            .accessibilityHint(hint(errors[.date], "Today or later."))
            .popover(isPresented: $showCalendar, arrowEdge: .bottom) { calendar }
        }
        field("Start", required: true, error: errors[.start]) {
            if start == nil {
                // A blank time starts at the next quarter hour, as the web
                // field's arrows start at the current time.
                Button {
                    start = Self.nextQuarterHour()
                    focus = .start
                } label: {
                    HStack(spacing: 8) {
                        Text("Set a time").foregroundStyle(theme.muted)
                        Spacer(minLength: 8)
                        SlantIcon.clock.font(.system(size: 12)).foregroundStyle(theme.muted)
                    }
                    .font(.system(size: 14))
                    .modifier(ScheduleFieldChrome(focused: focus == .start, invalid: errors[.start] != nil))
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .focused($focus, equals: .start)
                .accessibilityLabel("Start")
                .accessibilityValue("None")
                .accessibilityHint(errors[.start] ?? "")
            } else {
                HStack(spacing: 4) {
                    DatePicker("Start", selection: Binding(get: { start ?? .now }, set: { start = $0 }), displayedComponents: .hourAndMinute)
                        .labelsHidden()
                        .datePickerStyle(.compact)
                        .tint(theme.accent)
                        .focused($focus, equals: .start)
                    Spacer(minLength: 4)
                    Button {
                        start = nil
                        focus = .start
                    } label: {
                        SlantIcon.x.upright.font(.system(size: 11, weight: .semibold)).foregroundStyle(theme.muted)
                            .frame(width: 22, height: 22).contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Clear start time")
                }
                .modifier(ScheduleFieldChrome(focused: focus == .start, invalid: errors[.start] != nil, trailing: 6))
            }
        }
        HStack(alignment: .top, spacing: 14) {
            field("Duration") {
                choice("Duration", value: "\(duration) minutes") {
                    Picker("Duration", selection: $duration) {
                        ForEach(Self.durations, id: \.self) { Text("\($0) minutes").tag($0) }
                    }
                    .pickerStyle(.inline)
                }
            }
            field("Repeat") {
                choice("Repeat", value: recurrence.rawValue) {
                    Picker("Repeat", selection: $recurrence) {
                        ForEach(Recurrence.allCases) { Text($0.rawValue).tag($0) }
                    }
                    .pickerStyle(.inline)
                }
            }
        }
    }

    /// The calendar under the date: days before today can't be picked, and a
    /// pick sets the date and closes it.
    private var calendar: some View {
        DatePicker("Date", selection: Binding(get: { date ?? today }, set: { date = $0; showCalendar = false }),
                   in: today..., displayedComponents: .date)
            .datePickerStyle(.graphical)
            .labelsHidden()
            .tint(theme.accent)
            .padding(12)
            .frame(width: 300)
            .presentationCompactAdaptation(.popover)
    }

    /// A Picker in a menu, drawn as the field: the choice and a chevron.
    private func choice(_ label: String, value: String, @ViewBuilder picker: () -> some View) -> some View {
        Menu { picker() } label: {
            HStack(spacing: 8) {
                Text(value).foregroundStyle(theme.text).lineLimit(1)
                Spacer(minLength: 8)
                SlantIcon.chevronDown.font(.system(size: 10, weight: .semibold)).foregroundStyle(theme.muted)
            }
            .font(.system(size: 14))
            .modifier(ScheduleFieldChrome(focused: false, invalid: false))
            .contentShape(Rectangle())
        }
        .menuStyle(.button)
        .menuIndicator(.hidden)
        .buttonStyle(.plain)
        .accessibilityLabel(label)
        .accessibilityValue(value)
    }

    /// What VoiceOver reads after a field's name: its error first, then its description.
    private func hint(_ error: String?, _ description: String) -> String {
        error.map { "\($0) \(description)" } ?? description
    }

    /// A label over its control, then the description and, while it fails, the
    /// error. Both are hidden from VoiceOver, which reads them as the control's hint.
    private func field(_ label: String, required: Bool = false, description: String? = nil, error: String? = nil,
                       @ViewBuilder control: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 3) {
                Text(label)
                if required { Text("*").foregroundStyle(theme.danger) }
            }
            .font(.system(size: 13, weight: .medium))
            .accessibilityHidden(true)
            control()
            if let description {
                Text(description).font(.system(size: 12)).foregroundStyle(theme.muted).accessibilityHidden(true)
            }
            if let error { ScheduleErrorLine(text: error).accessibilityHidden(true) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func summary(_ booking: Date) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let end = booking.addingTimeInterval(TimeInterval(duration * 60))
        return VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 12) {
                Text(day(booking)).font(.system(size: 15, weight: .semibold))
                Spacer(minLength: 8)
                HStack(spacing: 6) {
                    SlantedPixel(size: 7, color: theme.success)
                    Text("Scheduled")
                }
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(theme.success)
            }
            Text((booking..<end).formatted(.interval.hour().minute()))
                .font(.system(size: 12, design: .monospaced)).foregroundStyle(theme.muted)
            Text("\(duration) minutes · \(recurrence.every ?? "does not repeat")")
                .font(.system(size: 12)).foregroundStyle(theme.muted)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.line))
        .accessibilityElement(children: .combine)
    }

    private var today: Date { Calendar.current.startOfDay(for: .now) }

    /// The weekday, month and day, with the year when it isn't this one.
    private func day(_ date: Date) -> String {
        let style = Date.FormatStyle.dateTime.weekday(.wide).month(.wide).day()
        return date.formatted(Calendar.current.isDate(date, equalTo: .now, toGranularity: .year) ? style : style.year())
    }

    /// The date with the start's hour and minute on it, once Schedule has booked it.
    private var booking: Date? {
        guard scheduled, let date, let start else { return nil }
        let calendar = Calendar.current
        let time = calendar.dateComponents([.hour, .minute], from: start)
        return calendar.date(bySettingHour: time.hour ?? 0, minute: time.minute ?? 0, second: 0, of: date)
    }

    /// What fails, by control. Empty until the first Schedule, so a fresh form
    /// shows no errors; after that it follows every edit.
    private var errors: [Focus: String] {
        guard checked else { return [:] }
        var found: [Focus: String] = [:]
        if let date {
            if date < today { found[.date] = "Choose today or a later date." }
        } else {
            found[.date] = "Choose a date."
        }
        if start == nil { found[.start] = "Choose a start time." }
        return found
    }

    private var status: String {
        if let booking {
            let tail = recurrence.every.map { ", \($0)" } ?? ""
            return "Review scheduled for \(day(booking)) at \(booking.formatted(date: .omitted, time: .shortened)) for \(duration) minutes\(tail)."
        }
        let count = errors.count
        return count == 0 ? "" : count == 1 ? "1 field needs attention." : "\(count) fields need attention."
    }

    private func submit() {
        checked = true
        let failing = errors
        if let first = [Focus.date, .start].first(where: { failing[$0] != nil }) {
            focus = first
        } else {
            scheduled = true
            focus = .change
        }
    }

    private func edit() {
        scheduled = false
        focus = .date
    }

    /// The quarter hour after now: 2:30 PM at 2:20.
    private static func nextQuarterHour() -> Date {
        let calendar = Calendar.current
        let now = Date.now
        let minute = calendar.component(.minute, from: now)
        let hour = calendar.date(bySettingHour: calendar.component(.hour, from: now), minute: 0, second: 0, of: now) ?? now
        return hour.addingTimeInterval(TimeInterval((minute / 15 + 1) * 15 * 60))
    }
}

/// The hairline field of `.sl-input`: an accent border while focused, a danger
/// border while invalid.
private struct ScheduleFieldChrome: ViewModifier {
    @Environment(\.tutnTheme) private var theme
    var focused: Bool
    var invalid: Bool
    var trailing: CGFloat = 12

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        content
            .focusEffectDisabled()
            .padding(.leading, 12)
            .padding(.trailing, trailing)
            .frame(minHeight: 34)
            .background(theme.background, in: shape)
            .overlay(shape.strokeBorder(invalid ? theme.danger : focused ? theme.accent : theme.lineStrong))
    }
}

/// A field's error: a slanted danger pixel and the message.
private struct ScheduleErrorLine: View {
    @Environment(\.tutnTheme) private var theme
    var text: String

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 6) {
            SlantedPixel(size: 6, color: theme.danger).alignmentGuide(.firstTextBaseline) { $0[.bottom] }
            Text(text)
        }
        .font(.system(size: 12))
        .foregroundStyle(theme.danger)
    }
}

#Preview {
    TUTNCard("Schedule") { ScheduleForm() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
