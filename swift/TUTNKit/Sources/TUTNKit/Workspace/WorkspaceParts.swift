/// The parts the workspace twins share, the Swift side of `parts.tsx`: the task
/// status model with its transition table, the slanted status mark and the menu
/// built on it, and a tab bar with count chips. The toolkit chrome the pieces
/// have in common (hairline field, selection pill, 32pt button, combo box) sits
/// below, so all six draw on one metrics scale.
import SwiftUI

/// Where a task is in its life. Done and Canceled are final.
enum TaskStatus: String, CaseIterable, Identifiable, Sendable {
    case backlog = "Backlog", ready = "Ready", inProgress = "In progress"
    case inReview = "In review", done = "Done", canceled = "Canceled"

    struct Move: Identifiable, Sendable {
        let label: String
        let to: TaskStatus
        var id: String { label }
    }

    var id: Self { self }
    var label: String { rawValue }

    /// What can happen to a task next, as Aftur offers it.
    var transitions: [Move] {
        switch self {
        case .backlog: [Move(label: "Approve scope", to: .ready), Move(label: "Cancel task", to: .canceled)]
        case .ready: [Move(label: "Start work", to: .inProgress), Move(label: "Cancel task", to: .canceled)]
        case .inProgress: [Move(label: "Send to review", to: .inReview), Move(label: "Release claim", to: .ready)]
        case .inReview: [Move(label: "Accept outcome", to: .done), Move(label: "Return to work", to: .inProgress)]
        case .done, .canceled: []
        }
    }
}

/// A slanted pixel whose fill says how far along the task is. The label always
/// sits beside it, so the mark is hidden from VoiceOver.
struct StatusMark: View {
    @Environment(\.tutnTheme) private var theme
    var status: TaskStatus

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: 2.5, style: .continuous)
        shape.fill(fill)
            .overlay(shape.strokeBorder(stroke, style: StrokeStyle(lineWidth: 1.5, dash: status == .backlog ? [2, 1.5] : [])))
            .frame(width: 9, height: 9)
            .transformEffect(tutnSlant(width: 9))
            .accessibilityHidden(true)
    }

    private var stroke: Color {
        switch status {
        case .backlog: theme.muted
        case .ready, .inProgress: theme.accent
        case .inReview: theme.warning
        case .done: theme.success
        case .canceled: theme.lineStrong
        }
    }

    private var fill: AnyShapeStyle {
        switch status {
        case .backlog, .ready: AnyShapeStyle(Color.clear)
        case .inProgress: AnyShapeStyle(LinearGradient(stops: [.init(color: theme.accent, location: 0.5), .init(color: .clear, location: 0.5)], startPoint: .leading, endPoint: .trailing))
        case .inReview, .done, .canceled: AnyShapeStyle(stroke)
        }
    }
}

/// The status control: a combo-style button that opens the task's next moves in
/// a native `Menu`. A final status has no moves, so it is a plain label.
struct StatusMenu: View {
    @Environment(\.tutnTheme) private var theme
    @State private var hovering = false
    var status: TaskStatus
    var task: String
    var onMove: (_ label: String, _ to: TaskStatus) -> Void

    var body: some View {
        if status.transitions.isEmpty {
            chip(final: true)
                .accessibilityElement(children: .combine)
                .accessibilityLabel("\(task) status: \(status.label)")
        } else {
            Menu {
                ForEach(status.transitions) { move in
                    Button("\(move.label) → \(move.to.label)") { onMove(move.label, move.to) }
                }
            } label: {
                chip(final: false)
            }
            .menuStyle(.button)
            .menuIndicator(.hidden)
            .buttonStyle(.plain)
            .fixedSize()
            .onHover { hovering = $0 }
            .accessibilityLabel("\(task) status: \(status.label)")
            .accessibilityHint("Change status")
        }
    }

    private func chip(final: Bool) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return HStack(spacing: 7) {
            StatusMark(status: status)
            Text(status.label)
            if !final { SlantIcon.chevronDown.font(.system(size: 9, weight: .semibold)).foregroundStyle(theme.muted) }
        }
        .font(.system(size: 12, weight: .medium))
        .foregroundStyle(final ? theme.muted : theme.text)
        .padding(.horizontal, 8)
        .frame(minHeight: 28)
        .background(shape.fill(hovering ? theme.surfaceRaised : .clear))
        .overlay(shape.strokeBorder(hovering ? theme.lineStrong : .clear))
        .contentShape(shape)
    }
}

/// A tab bar over a `CaseIterable` enum: the selected tab carries a 2pt accent
/// bar on the hairline, and the arrow keys, Home and End move between tabs.
struct WorkspaceTabs<Value: Hashable & CaseIterable & RawRepresentable>: View where Value.RawValue == String {
    @Environment(\.tutnTheme) private var theme
    var label: String
    @Binding var selection: Value
    var counts: [Value: Int]?

    var body: some View {
        ScrollView(.horizontal) {
            HStack(spacing: 2) {
                ForEach(Array(Value.allCases), id: \.self) { tab in
                    let selected = tab == selection
                    Button { selection = tab } label: {
                        HStack(spacing: 7) {
                            Text(tab.rawValue)
                            if let counts { WorkspaceCount(counts[tab] ?? 0) }
                        }
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(selected ? theme.text : theme.muted)
                        .padding(.horizontal, 10)
                        .frame(minHeight: 36)
                        .contentShape(Rectangle())
                        .overlay(alignment: .bottom) { Rectangle().fill(selected ? theme.accent : .clear).frame(height: 2) }
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(selected ? .isSelected : [])
                }
            }
        }
        .scrollIndicators(.hidden)
        .background(alignment: .bottom) { WorkspaceRule() }
        .focusable()
        .onKeyPress(keys: [.leftArrow, .rightArrow, .home, .end]) { press in
            let all = Array(Value.allCases)
            guard let index = all.firstIndex(of: selection) else { return .ignored }
            switch press.key {
            case .leftArrow: selection = all[(index - 1 + all.count) % all.count]
            case .rightArrow: selection = all[(index + 1) % all.count]
            case .home: selection = all[0]
            default: selection = all[all.count - 1]
            }
            return .handled
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }
}

// MARK: - Toolkit chrome

/// A small count in a mono chip.
struct WorkspaceCount: View {
    @Environment(\.tutnTheme) private var theme
    var text: String

    init(_ text: String) { self.text = text }
    init(_ value: Int) { self.text = String(value) }

    var body: some View {
        Text(text)
            .font(.system(size: 11, weight: .medium, design: .monospaced))
            .foregroundStyle(theme.muted)
            .padding(.horizontal, 6)
            .padding(.vertical, 3)
            .background(theme.surfaceRaised, in: RoundedRectangle(cornerRadius: 4, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 4, style: .continuous).strokeBorder(theme.line))
    }
}

/// A 1pt hairline, horizontal by default.
struct WorkspaceRule: View {
    @Environment(\.tutnTheme) private var theme
    var vertical = false

    var body: some View {
        Rectangle().fill(theme.line).frame(width: vertical ? 1 : nil, height: vertical ? nil : 1)
    }
}

/// The 3 x 16 pill that marks the selected item; it grows from the middle.
struct SelectionPill: View {
    @Environment(\.tutnTheme) private var theme
    var shown: Bool

    var body: some View {
        RoundedRectangle(cornerRadius: 2, style: .continuous).fill(theme.accent)
            .frame(width: 3, height: 16)
            .scaleEffect(y: shown ? 1 : 0)
            .animation(.snappy(duration: 0.2), value: shown)
            .accessibilityHidden(true)
    }
}

/// A list item: a short radius, a tint on hover, and an accent tint plus pill when selected.
struct WorkspaceRowChrome: ViewModifier {
    @Environment(\.tutnTheme) private var theme
    @State private var hovering = false
    var selected: Bool
    var trailing: CGFloat = 10

    func body(content: Content) -> some View {
        content
            .padding(.leading, 14)
            .padding(.trailing, trailing)
            .background(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).fill(selected ? theme.accentSoft : hovering ? theme.surfaceRaised : .clear))
            .overlay(alignment: .leading) { SelectionPill(shown: selected).padding(.leading, 4) }
            .onHover { hovering = $0 }
    }
}

/// A LineEdit: a hairline box whose focus is an accent edge underneath.
struct WorkspaceFieldChrome: ViewModifier {
    @Environment(\.tutnTheme) private var theme
    var focused: Bool
    var minHeight: CGFloat = 32
    var vertical: CGFloat = 0

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        content
            .focusEffectDisabled()
            .padding(.horizontal, 10)
            .padding(.vertical, vertical)
            .frame(minHeight: minHeight)
            .background(theme.background, in: shape)
            .overlay(alignment: .bottom) { Rectangle().fill(theme.accent).frame(height: focused ? 2 : 0) }
            .clipShape(shape)
            .overlay(shape.strokeBorder(theme.lineStrong))
    }
}

extension View {
    func workspaceField(focused: Bool = false, minHeight: CGFloat = 32, vertical: CGFloat = 0) -> some View {
        modifier(WorkspaceFieldChrome(focused: focused, minHeight: minHeight, vertical: vertical))
    }
}

/// A compact button: 32pt by default, with a `quiet` kind for small hairline actions
/// and a filled `danger` kind for destructive ones.
struct WorkspaceButtonStyle: ButtonStyle {
    enum Kind { case primary, secondary, ghost, quiet, danger }
    @Environment(\.tutnTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    var kind: Kind
    var height: CGFloat
    var size: CGFloat

    init(_ kind: Kind = .secondary, height: CGFloat = 32, size: CGFloat = 13) {
        self.kind = kind
        self.height = height
        self.size = size
    }

    func makeBody(configuration: Configuration) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let filled = kind == .primary || kind == .danger
        let fill = kind == .danger ? theme.danger : theme.accent
        return configuration.label
            .font(.system(size: size, weight: .medium))
            .padding(.horizontal, kind == .quiet ? 8 : 14)
            .frame(minHeight: height)
            .foregroundStyle(kind == .danger ? theme.background : filled ? theme.accentText : kind == .quiet ? theme.muted : theme.text)
            .background(shape.fill(filled ? fill : kind == .secondary ? theme.surfaceRaised : .clear))
            .overlay(shape.strokeBorder(filled ? fill : kind == .secondary ? theme.lineStrong : kind == .quiet ? theme.line : .clear))
            .contentShape(shape)
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .opacity(isEnabled ? 1 : 0.6)
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

/// A ComboBox: a hairline drop-down over a native `Menu` with a single-choice group.
struct WorkspaceCombo<Value: Hashable & RawRepresentable>: View where Value.RawValue == String {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    var label: String
    var options: [Value]
    @Binding var selection: Value
    var height: CGFloat = 32
    var size: CGFloat = 13

    var body: some View {
        Menu {
            Picker(label, selection: $selection) {
                ForEach(options, id: \.self) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.inline)
        } label: {
            HStack(spacing: 16) {
                Text(selection.rawValue)
                SlantIcon.chevronDown.font(.system(size: 10, weight: .semibold)).foregroundStyle(theme.muted)
            }
            .font(.system(size: size))
            .foregroundStyle(theme.text)
            .workspaceField(minHeight: height)
            .opacity(isEnabled ? 1 : 0.6)
        }
        .menuStyle(.button)
        .menuIndicator(.hidden)
        .buttonStyle(.plain)
        .fixedSize()
        .accessibilityLabel(label)
        .accessibilityValue(selection.rawValue)
    }
}
