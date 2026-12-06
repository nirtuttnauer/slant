import SwiftUI

/// Agent session states; each chip advances to the next state when pressed.
public struct AgentStatusList: View {
    private enum AgentState: CaseIterable {
        case working, waiting, stalled, done

        var label: String {
            switch self {
            case .working: "Working"
            case .waiting: "Waiting on you"
            case .stalled: "Stalled"
            case .done: "Done"
            }
        }

        var next: AgentState {
            let all = Self.allCases
            return all[(all.firstIndex(of: self)! + 1) % all.count]
        }
    }

    private struct Agent: Identifiable {
        let id = UUID()
        let name: String
        let task: String
        var state: AgentState
    }

    @Environment(\.tutnTheme) private var theme
    @State private var agents = [
        Agent(name: "Aftur", task: "TASK-24 · Persist checkpoints", state: .working),
        Agent(name: "Review bot", task: "PR #218 · UI refresh", state: .waiting),
        Agent(name: "Docs agent", task: "Schema guide", state: .stalled),
    ]

    public init() {}

    public var body: some View {
        VStack(spacing: 0) {
            ForEach($agents) { $agent in
                if agent.id != agents.first?.id {
                    Rectangle().fill(theme.line).frame(height: 1)
                }
                HStack(spacing: 12) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(agent.name).font(.system(size: 14, weight: .medium))
                        Text(agent.task)
                            .font(.system(size: 12, design: .monospaced))
                            .foregroundStyle(theme.muted)
                    }
                    Spacer(minLength: 8)
                    Button {
                        withAnimation(.snappy(duration: 0.2)) { agent.state = agent.state.next }
                    } label: {
                        chip(for: agent.state)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("\(agent.name): \(agent.state.label)")
                    .accessibilityHint("Changes the state")
                }
                .padding(.vertical, 10)
            }
        }
    }

    private func chip(for state: AgentState) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return HStack(spacing: 7) {
            switch state {
            case .working: LoadingDots(color: color(for: state))
            case .waiting: PulsingPixel(color: color(for: state))
            case .stalled: SlantedPixel(size: 7, color: color(for: state))
            case .done: SlantIcon.check.font(.system(size: 10, weight: .bold))
            }
            Text(state.label)
        }
        .font(.system(size: 12, weight: .medium))
        .foregroundStyle(color(for: state))
        .padding(.horizontal, 10)
        .frame(minHeight: 28)
        .background(shape.fill(theme.background))
        .overlay(shape.strokeBorder(theme.lineStrong))
        .contentShape(shape)
    }

    private func color(for state: AgentState) -> Color {
        switch state {
        case .working: theme.accent
        case .waiting: theme.warning
        case .stalled: theme.danger
        case .done: theme.success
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
    }
}

/// A slanted pixel that fades in and out, for states waiting on someone.
private struct PulsingPixel: View {
    var color: Color
    @State private var dim = false

    var body: some View {
        SlantedPixel(size: 7, color: color)
            .opacity(dim ? 0.35 : 1)
            .animation(.easeInOut(duration: 0.8).repeatForever(), value: dim)
            .onAppear { dim = true }
    }
}

#Preview {
    TUTNCard("Agent status") { AgentStatusList() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
