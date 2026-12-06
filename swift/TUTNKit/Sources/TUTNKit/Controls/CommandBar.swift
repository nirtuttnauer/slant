import SwiftUI

/// A command palette: type to filter, ↑ and ↓ to move, Return to run.
public struct CommandBar: View {
    private struct Command: Identifiable {
        var id: String { name }
        let name: String
        let key: String
    }

    @Environment(\.tutnTheme) private var theme
    @State private var query = ""
    @State private var active = 0
    @State private var ran: String?
    @FocusState private var searching: Bool

    private let commands = [
        Command(name: "New task", key: "T"),
        Command(name: "Save checkpoint", key: "S"),
        Command(name: "Hand off to agent", key: "H"),
        Command(name: "Open project memory", key: "M"),
        Command(name: "Review changes", key: "R"),
        Command(name: "Switch workspace", key: "W"),
    ]

    public init() {}

    private var matches: [Command] {
        let text = query.trimmingCharacters(in: .whitespaces)
        return text.isEmpty ? commands : commands.filter { $0.name.localizedCaseInsensitiveContains(text) }
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        VStack(spacing: 0) {
            HStack(spacing: 10) {
                SlantIcon.search.foregroundStyle(theme.muted)
                TextField("Search commands…", text: $query)
                    .textFieldStyle(.plain)
                    .font(.system(size: 14))
                    .focused($searching)
                    .onSubmit { if matches.indices.contains(active) { run(matches[active]) } }
                    .onKeyPress(.downArrow) { move(by: 1) }
                    .onKeyPress(.upArrow) { move(by: -1) }
                    .accessibilityLabel("Search commands")
                KeyCap(text: "⌘K")
            }
            .padding(.horizontal, 14)
            .frame(height: 48)

            Rectangle().fill(theme.line).frame(height: 1)

            VStack(spacing: 2) {
                ForEach(Array(matches.enumerated()), id: \.element.id) { index, command in
                    Button { run(command) } label: {
                        HStack(spacing: 10) {
                            if index == active { SlantedPixel(size: 6) }
                            Text(command.name).font(.system(size: 14))
                            Spacer()
                            KeyCap(text: command.key)
                        }
                        .padding(.horizontal, 10)
                        .frame(minHeight: 36)
                        .background(index == active ? theme.surfaceRaised : .clear, in: shape)
                        .contentShape(shape)
                    }
                    .buttonStyle(.plain)
                    .onHover { inside in if inside { active = index } }
                    .accessibilityAddTraits(index == active ? .isSelected : [])
                }
                if matches.isEmpty {
                    Text("No commands match “\(query)”")
                        .font(.system(size: 14))
                        .foregroundStyle(theme.muted)
                        .frame(maxWidth: .infinity, minHeight: 36, alignment: .leading)
                        .padding(.horizontal, 10)
                }
            }
            .padding(6)

            Rectangle().fill(theme.line).frame(height: 1)

            Group {
                if let ran {
                    Text("Ran ") + Text(ran).foregroundColor(theme.text).fontWeight(.medium)
                } else {
                    Text("↑ ↓ to move · Return to run")
                }
            }
            .font(.system(size: 12))
            .foregroundStyle(theme.muted)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .accessibilityAddTraits(.updatesFrequently)
        }
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.line))
        .onChange(of: query) { active = 0 }
    }

    private func move(by step: Int) -> KeyPress.Result {
        guard !matches.isEmpty else { return .handled }
        active = (active + step + matches.count) % matches.count
        return .handled
    }

    private func run(_ command: Command) {
        ran = command.name
        query = ""
    }
}

/// A keyboard shortcut hint.
private struct KeyCap: View {
    @Environment(\.tutnTheme) private var theme
    var text: String

    var body: some View {
        Text(text)
            .font(.system(size: 11, design: .monospaced))
            .foregroundStyle(theme.muted)
            .padding(.horizontal, 6)
            .padding(.vertical, 1)
            .overlay(RoundedRectangle(cornerRadius: 4).strokeBorder(theme.lineStrong))
            .accessibilityHidden(true)
    }
}

#Preview {
    TUTNCard("Command bar") { CommandBar() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
