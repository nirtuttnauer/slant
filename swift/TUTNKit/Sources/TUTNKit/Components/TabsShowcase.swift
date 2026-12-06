import SwiftUI

/// Tabs (Overview / Activity / Files) with an indicator that slides under the
/// selected tab. With the tab bar focused, the arrow keys switch tabs.
public struct TabsShowcase: View {
    enum Tab: String, CaseIterable, Identifiable {
        case overview = "Overview", activity = "Activity", files = "Files"
        var id: Self { self }
    }

    @Environment(\.tutnTheme) private var theme
    @Namespace private var indicator
    @State private var selection: Tab = .overview

    private let activity = [("Checkpoint saved", "2m"), ("Review requested", "1h"), ("Task created", "3h")]
    private let files = [("handoff.md", "4 KB"), ("schema.json", "18 KB"), ("notes.txt", "2 KB")]

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            tabBar
            panel
                .id(selection)
                .transition(.opacity.combined(with: .offset(y: 3)))
        }
        .animation(.spring(duration: 0.3, bounce: 0.1), value: selection)
    }

    private var tabBar: some View {
        HStack(spacing: 2) {
            ForEach(Tab.allCases) { tab in
                Button { selection = tab } label: {
                    Text(tab.rawValue)
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(selection == tab ? theme.text : theme.muted)
                        .padding(.horizontal, 12)
                        .frame(minHeight: 36)
                        .contentShape(Rectangle())
                        .overlay(alignment: .bottom) {
                            if selection == tab {
                                Capsule().fill(theme.accent).frame(height: 2)
                                    .matchedGeometryEffect(id: "indicator", in: indicator)
                            }
                        }
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(selection == tab ? .isSelected : [])
            }
        }
        .background(alignment: .bottom) { Rectangle().fill(theme.line).frame(height: 1) }
        .focusable()
        .onKeyPress(.leftArrow) { move(by: -1) }
        .onKeyPress(.rightArrow) { move(by: 1) }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Task details")
    }

    @ViewBuilder private var panel: some View {
        switch selection {
        case .overview:
            VStack(spacing: 10) {
                fact("Task", "TASK-24 · Persist checkpoints")
                fact("Agent", "Aftur")
                HStack {
                    Text("Status").foregroundStyle(theme.muted)
                    Spacer()
                    TUTNBadge("In review", tone: .accent)
                }
            }
            .font(.system(size: 13))
        case .activity:
            lines(activity, monospaced: false)
        case .files:
            lines(files, monospaced: true)
        }
    }

    private func fact(_ term: String, _ value: String) -> some View {
        HStack {
            Text(term).foregroundStyle(theme.muted)
            Spacer()
            Text(value)
        }
    }

    private func lines(_ items: [(String, String)], monospaced: Bool) -> some View {
        VStack(spacing: 0) {
            ForEach(Array(items.enumerated()), id: \.offset) { index, item in
                if index > 0 { Rectangle().fill(theme.line).frame(height: 1) }
                HStack {
                    Text(item.0).font(monospaced ? .system(size: 12, design: .monospaced) : .system(size: 13))
                    Spacer()
                    Text(item.1).font(.system(size: 13)).foregroundStyle(theme.muted)
                }
                .frame(minHeight: 34)
            }
        }
    }

    private func move(by step: Int) -> KeyPress.Result {
        let tabs = Tab.allCases
        guard let index = tabs.firstIndex(of: selection) else { return .ignored }
        selection = tabs[(index + step + tabs.count) % tabs.count]
        return .handled
    }
}

#Preview {
    TUTNCard("Tabs") { TabsShowcase() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
