/// Aftur's navigation in two columns under a window titlebar: a rail of projects
/// (one selected at a time) beside the project's tools. A pill marks the selection in both. With a
/// column focused, Up, Down, Home and End move within it; New project adds up
/// to four.
import SwiftUI

public struct WorkspaceNav: View {
    private struct Project: Identifiable {
        let name: String
        let short: String
        var tasks = 0
        var review = 0
        var repositories: [String] = []
        var id: String { name }
    }

    private struct Tool: Identifiable {
        let label: String
        let icon: SlantIcon
        var id: String { label }
    }

    @Environment(\.tutnTheme) private var theme
    @State private var projects = [
        Project(name: "Aftur", short: "AF", tasks: 6, review: 1, repositories: ["aftur-app", "agent-kit"]),
        Project(name: "Demo Studio", short: "DS", tasks: 1),
    ]
    @State private var project = 0
    @State private var tool = 0

    private let tools = [
        Tool(label: "Tasks", icon: .checkCheck),
        Tool(label: "PRDs & plans", icon: .folder),
        Tool(label: "GitHub activity", icon: .gitBranch),
        Tool(label: "Project memory", icon: .layers),
    ]

    public init() {}

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.radius, style: .continuous)
        VStack(spacing: 0) {
            titlebar
            HStack(spacing: 0) {
                rail
                side
            }
            WorkspaceRule()
            foot
        }
        .background(theme.background)
        .clipShape(shape)
        .overlay(shape.strokeBorder(theme.lineStrong))
    }

    private var current: Project { projects[project] }

    private var titlebar: some View {
        HStack(spacing: 12) {
            HStack(spacing: 5) { ForEach(0..<3, id: \.self) { _ in SlantedPixel(size: 8, color: theme.lineStrong) } }
            Text(current.name).font(.system(size: 11, design: .monospaced)).foregroundStyle(theme.muted)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 12)
        .frame(height: 30)
        .background(theme.surface)
        .overlay(alignment: .bottom) { WorkspaceRule() }
        .accessibilityHidden(true)
    }

    private var rail: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return VStack(spacing: 10) {
            SlantedPixel(size: 8)
                .frame(width: 30, height: 30)
                .background(shape.fill(theme.accentSoft))
                .accessibilityHidden(true)
            VStack(spacing: 8) {
                ForEach(Array(projects.enumerated()), id: \.element.id) { index, item in
                    let selected = project == index
                    Button { select(project: index) } label: {
                        Text(item.short)
                            .font(.system(size: 11, weight: .semibold, design: .monospaced))
                            .foregroundStyle(selected ? theme.accent : theme.muted)
                            .frame(width: 34, height: 34)
                            .background(shape.fill(selected ? theme.accentSoft : theme.surfaceRaised))
                            .overlay(shape.strokeBorder(selected ? .clear : theme.line))
                            .overlay(alignment: .leading) { SelectionPill(shown: selected).offset(x: -9) }
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(item.name)
                    .accessibilityAddTraits(selected ? .isSelected : [])
                }
            }
            .focusable()
            .onKeyPress(keys: [.upArrow, .downArrow, .home, .end]) { roving($0, count: projects.count, current: project) { select(project: $0) } }
            .accessibilityElement(children: .contain)
            .accessibilityLabel("Projects")
            Button {
                projects.append(Project(name: "Project \(projects.count + 1)", short: "P\(projects.count + 1)"))
                select(project: projects.count - 1)
            } label: {
                SlantIcon.plus.font(.system(size: 13, weight: .medium))
                    .foregroundStyle(theme.muted)
                    .frame(width: 34, height: 34)
                    .overlay(shape.strokeBorder(theme.lineStrong, style: StrokeStyle(lineWidth: 1, dash: [3, 2.5])))
                    .contentShape(shape)
            }
            .buttonStyle(.plain)
            .disabled(projects.count >= 4)
            .opacity(projects.count >= 4 ? 0.4 : 1)
            .accessibilityLabel("New project")
            Spacer(minLength: 0)
        }
        .padding(.vertical, 12)
        .frame(width: 52)
        .frame(maxHeight: .infinity)
        .background(theme.surface)
        .overlay(alignment: .trailing) { WorkspaceRule(vertical: true) }
    }

    private var side: some View {
        let repositories = current.repositories
        return VStack(alignment: .leading, spacing: 0) {
            Text(current.name).font(.system(size: 15, weight: .semibold)).tracking(-0.15)
            Text("Local workspace · \(repositories.count) \(repositories.count == 1 ? "repository" : "repositories")")
                .font(.system(size: 12)).foregroundStyle(theme.muted)
            VStack(spacing: 2) {
                ForEach(Array(tools.enumerated()), id: \.element.id) { index, item in
                    let selected = tool == index
                    Button { tool = index } label: {
                        HStack(spacing: 10) {
                            item.icon.font(.system(size: 13)).frame(width: 16)
                            Text(item.label)
                            Spacer(minLength: 0)
                            if index == 0 { WorkspaceCount(current.tasks) }
                        }
                        .font(.system(size: 13))
                        .foregroundStyle(selected ? theme.text : theme.muted)
                        .frame(minHeight: 32)
                        .modifier(WorkspaceRowChrome(selected: selected))
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(selected ? .isSelected : [])
                }
            }
            .padding(.top, 12)
            .padding(.bottom, 16)
            .focusable()
            .onKeyPress(keys: [.upArrow, .downArrow, .home, .end]) { roving($0, count: tools.count, current: tool) { tool = $0 } }
            .accessibilityElement(children: .contain)
            .accessibilityLabel("Project tools")
            Text("REPOSITORIES")
                .font(.system(size: 11, weight: .medium, design: .monospaced)).tracking(1.1)
                .foregroundStyle(theme.muted).padding(.leading, 4).padding(.bottom, 6)
            if repositories.isEmpty {
                Text("None connected yet.").font(.system(size: 12)).foregroundStyle(theme.muted)
            } else {
                VStack(alignment: .leading, spacing: 4) {
                    ForEach(repositories, id: \.self) { name in
                        Label { Text(name) } icon: { SlantIcon.folder }.font(.system(size: 12, design: .monospaced)).foregroundStyle(theme.muted)
                    }
                }
                .padding(.leading, 4)
            }
        }
        .padding(.vertical, 14)
        .padding(.horizontal, 10)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var foot: some View {
        HStack(spacing: 8) {
            Text("\(current.name) / \(tools[tool].label)")
            Spacer(minLength: 0)
            if current.review > 0 { TUTNBadge("\(current.review) to review", tone: .warning) }
        }
        .font(.system(size: 12, design: .monospaced))
        .foregroundStyle(theme.muted)
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .accessibilityElement(children: .combine)
    }

    private func select(project index: Int) {
        project = index
        tool = 0
    }

    private func roving(_ press: KeyPress, count: Int, current: Int, select: (Int) -> Void) -> KeyPress.Result {
        switch press.key {
        case .downArrow: select((current + 1) % count)
        case .upArrow: select((current - 1 + count) % count)
        case .home: select(0)
        default: select(count - 1)
        }
        return .handled
    }
}

#Preview {
    TUTNCard("Workspace nav") { WorkspaceNav() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
