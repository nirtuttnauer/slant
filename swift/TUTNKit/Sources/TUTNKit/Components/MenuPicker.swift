import SwiftUI

/// A dropdown menu with a single-choice sort group and a "Show archived"
/// toggle; the task list below follows it. SwiftUI's native `Menu` supplies
/// keyboard navigation and accessibility.
public struct MenuPicker: View {
    enum SortOrder: String, CaseIterable, Identifiable {
        case recent = "Recent", priority = "Priority", due = "Due date", owner = "Owner"
        var id: Self { self }
    }

    struct Task: Identifiable {
        let title: String
        let priority: Int
        let due: String
        let dueOrder: Int
        let owner: String
        let updated: Int
        var archived = false
        var id: String { title }
    }

    @Environment(\.tutnTheme) private var theme
    @State private var sort: SortOrder = .recent
    @State private var showArchived = false

    private let tasks = [
        Task(title: "Persist checkpoints", priority: 1, due: "Oct 31", dueOrder: 3, owner: "Aftur", updated: 4),
        Task(title: "Review UI refresh", priority: 2, due: "Oct 29", dueOrder: 1, owner: "Review bot", updated: 3),
        Task(title: "Schema guide", priority: 3, due: "Nov 4", dueOrder: 4, owner: "Docs agent", updated: 1),
        Task(title: "Release 2.4", priority: 1, due: "Oct 30", dueOrder: 2, owner: "Aftur", updated: 2),
        Task(title: "Old import notes", priority: 3, due: "Sep 12", dueOrder: 0, owner: "Docs agent", updated: 0, archived: true),
    ]

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Menu {
                Picker("Sort by", selection: $sort) {
                    ForEach(SortOrder.allCases) { Text($0.rawValue).tag($0) }
                }
                .pickerStyle(.inline)
                Divider()
                Toggle("Show archived", isOn: $showArchived)
            } label: {
                HStack(spacing: 6) {
                    Text("Sort:").foregroundStyle(theme.muted)
                    Text(sort.rawValue)
                    SlantIcon.chevronDown.font(.system(size: 11, weight: .semibold))
                }
            }
            .menuStyle(.button)
            .menuIndicator(.hidden)
            .buttonStyle(.tutnSecondary)
            .fixedSize()

            VStack(spacing: 0) {
                ForEach(Array(visibleTasks.enumerated()), id: \.element.id) { index, task in
                    if index > 0 { Rectangle().fill(theme.line).frame(height: 1) }
                    HStack {
                        Text(task.title)
                            .strikethrough(task.archived)
                            .foregroundStyle(task.archived ? theme.muted : theme.text)
                        Spacer()
                        Text(detail(for: task))
                            .font(.system(size: 12, design: .monospaced))
                            .foregroundStyle(theme.muted)
                    }
                    .font(.system(size: 13))
                    .frame(minHeight: 34)
                }
            }
            .animation(.easeInOut(duration: 0.25), value: sort)
            .animation(.easeInOut(duration: 0.25), value: showArchived)
            .accessibilityLabel("Tasks, sorted by \(sort.rawValue.lowercased())")
        }
    }

    private var visibleTasks: [Task] {
        tasks.filter { showArchived || !$0.archived }.sorted { a, b in
            switch sort {
            case .recent: a.updated > b.updated
            case .priority: a.priority != b.priority ? a.priority < b.priority : a.updated > b.updated
            case .due: a.dueOrder < b.dueOrder
            case .owner: a.owner != b.owner ? a.owner < b.owner : a.priority < b.priority
            }
        }
    }

    private func detail(for task: Task) -> String {
        switch sort {
        case .owner: task.owner
        case .priority: "P\(task.priority)"
        case .recent, .due: task.due
        }
    }
}

#Preview {
    TUTNCard("Menu") { MenuPicker() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
