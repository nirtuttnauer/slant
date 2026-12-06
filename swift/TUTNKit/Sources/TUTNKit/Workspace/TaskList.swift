/// Aftur's task list: scope tabs with counts, search, grouping by status, and a
/// status menu on every row. Up and Down walk the rows; "/" jumps to search and
/// Escape clears it.
import SwiftUI

public struct TaskList: View {
    private enum Scope: String, CaseIterable {
        case all = "All tasks", review = "Needs review", ready = "Ready"

        func includes(_ item: Item) -> Bool {
            self == .all || item.status == (self == .ready ? .ready : .inReview)
        }
    }

    private struct Item: Identifiable {
        let id: String
        let title: String
        var status: TaskStatus
    }

    private struct Bucket: Identifiable {
        let status: TaskStatus?
        let rows: [Item]
        var id: String { status?.rawValue ?? "all" }
    }

    private enum Focus: Hashable { case search, row(String) }

    private static let groupOrder: [TaskStatus] = [.inProgress, .inReview, .ready, .backlog, .done, .canceled]

    @Environment(\.tutnTheme) private var theme
    @FocusState private var focus: Focus?
    @State private var tasks = [
        Item(id: "TASK-24", title: "Persist agent checkpoints", status: .inReview),
        Item(id: "TASK-25", title: "Refresh repository context", status: .ready),
        Item(id: "TASK-26", title: "Create a clear task handoff", status: .ready),
        Item(id: "TASK-27", title: "Review the mobile layout", status: .inProgress),
        Item(id: "TASK-28", title: "Polish empty states", status: .ready),
        Item(id: "TASK-29", title: "Prepare release notes", status: .backlog),
    ]
    @State private var scope = Scope.all
    @State private var query = ""
    @State private var grouped = true
    @State private var byName = false
    @State private var collapsed: Set<TaskStatus> = []
    @State private var selected: String? = "TASK-24"
    @State private var note = ""

    public init() {}

    public var body: some View {
        let rows = visible
        VStack(alignment: .leading, spacing: 0) {
            WorkspaceTabs(label: "Task scope", selection: $scope, counts: counts)
            toolbar.padding(.top, 12).padding(.bottom, 8)
            VStack(alignment: .leading, spacing: 2) {
                ForEach(buckets(for: rows)) { bucket in
                    if let status = bucket.status { groupTitle(status, count: bucket.rows.count) }
                    if isOpen(bucket) {
                        ForEach(bucket.rows) { row($0) }
                    }
                }
                if rows.isEmpty {
                    Text("No tasks match.")
                        .font(.system(size: 13)).foregroundStyle(theme.muted)
                        .frame(maxWidth: .infinity).padding(.vertical, 20)
                        .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(theme.line, style: StrokeStyle(lineWidth: 1, dash: [4, 3])))
                }
            }
            Text("\(rows.count) of \(tasks.count) tasks" + (note.isEmpty ? "" : " · \(note)"))
                .font(.system(size: 12)).foregroundStyle(theme.muted)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.top, 10)
                .overlay(alignment: .top) { WorkspaceRule() }
                .padding(.top, 10)
        }
        .onKeyPress("/") {
            if focus == .search { return .ignored }
            focus = .search
            return .handled
        }
        .onKeyPress(keys: [.upArrow, .downArrow]) { press in
            guard case .row(let id) = focus else { return .ignored }
            let ids = buckets(for: rows).filter(isOpen).flatMap(\.rows).map(\.id)
            guard let index = ids.firstIndex(of: id) else { return .ignored }
            focus = .row(ids[max(0, min(ids.count - 1, index + (press.key == .downArrow ? 1 : -1)))])
            return .handled
        }
    }

    private var toolbar: some View {
        HStack(spacing: 6) {
            HStack(spacing: 8) {
                SlantIcon.search.font(.system(size: 12)).foregroundStyle(theme.muted)
                TextField("Search tasks…", text: $query)
                    .textFieldStyle(.plain)
                    .font(.system(size: 13))
                    .focused($focus, equals: .search)
                    .onKeyPress(.escape) {
                        if query.isEmpty { return .ignored }
                        query = ""
                        return .handled
                    }
                    .accessibilityLabel("Search tasks")
                Text("/")
                    .font(.system(size: 11, design: .monospaced)).foregroundStyle(theme.muted)
                    .padding(.horizontal, 6).padding(.vertical, 1)
                    .overlay(RoundedRectangle(cornerRadius: 4, style: .continuous).strokeBorder(theme.lineStrong))
                    .accessibilityHidden(true)
            }
            .workspaceField(focused: focus == .search)
            HStack(spacing: -1) {
                IconToggle(icon: .layers, label: "Group by status", leading: true, isOn: $grouped.animation(.snappy(duration: 0.2)))
                    .zIndex(grouped ? 1 : 0)
                IconToggle(icon: .sortAZ, label: "Sort by name", leading: false, isOn: $byName.animation(.snappy(duration: 0.2)))
                    .zIndex(byName ? 1 : 0)
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel("List options")
        }
    }

    private func groupTitle(_ status: TaskStatus, count: Int) -> some View {
        let isCollapsed = collapsed.contains(status)
        return Button {
            withAnimation(.snappy(duration: 0.2)) {
                if isCollapsed { collapsed.remove(status) } else { collapsed.insert(status) }
            }
        } label: {
            HStack(spacing: 8) {
                SlantIcon.chevronDown.font(.system(size: 9, weight: .semibold)).rotationEffect(.degrees(isCollapsed ? -90 : 0))
                Text(status.label.uppercased()).tracking(1.1)
                Spacer(minLength: 0)
                WorkspaceCount(count)
            }
            .font(.system(size: 11, weight: .medium, design: .monospaced))
            .foregroundStyle(theme.muted)
            .padding(.horizontal, 6)
            .frame(minHeight: 30)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(status.label), \(count) \(count == 1 ? "task" : "tasks")")
        .accessibilityValue(isCollapsed ? "collapsed" : "expanded")
        .accessibilityAddTraits(.isHeader)
    }

    private func row(_ item: Item) -> some View {
        let isSelected = selected == item.id
        return HStack(spacing: 10) {
            Button { selected = item.id } label: {
                VStack(alignment: .leading, spacing: 2) {
                    Text(item.title).font(.system(size: 13, weight: .medium)).foregroundStyle(theme.text).lineLimit(1)
                    Text(item.id).font(.system(size: 12, design: .monospaced)).foregroundStyle(theme.muted)
                }
                .frame(maxWidth: .infinity, minHeight: 48, alignment: .leading)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .focused($focus, equals: .row(item.id))
            .accessibilityAddTraits(isSelected ? .isSelected : [])
            StatusMenu(status: item.status, task: item.id) { label, to in move(item, label, to) }
        }
        .modifier(WorkspaceRowChrome(selected: isSelected, trailing: 4))
    }

    private var visible: [Item] {
        let needle = query.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let hits = tasks.enumerated().filter { _, item in
            scope.includes(item) && (needle.isEmpty || "\(item.id) \(item.title)".lowercased().contains(needle))
        }
        let order = { (status: TaskStatus) in Self.groupOrder.firstIndex(of: status) ?? 0 }
        return hits.sorted { a, b in
            if grouped, order(a.element.status) != order(b.element.status) { return order(a.element.status) < order(b.element.status) }
            if byName, a.element.title != b.element.title { return a.element.title.localizedCompare(b.element.title) == .orderedAscending }
            return a.offset < b.offset
        }.map(\.element)
    }

    private var counts: [Scope: Int] {
        Dictionary(uniqueKeysWithValues: Scope.allCases.map { name in (name, tasks.filter { name.includes($0) }.count) })
    }

    private func isOpen(_ bucket: Bucket) -> Bool {
        bucket.status.map { !collapsed.contains($0) } ?? true
    }

    private func buckets(for rows: [Item]) -> [Bucket] {
        guard grouped else { return [Bucket(status: nil, rows: rows)] }
        return Self.groupOrder.map { status in Bucket(status: status, rows: rows.filter { $0.status == status }) }.filter { !$0.rows.isEmpty }
    }

    private func move(_ item: Item, _ label: String, _ to: TaskStatus) {
        guard let index = tasks.firstIndex(where: { $0.id == item.id }) else { return }
        withAnimation(.snappy(duration: 0.2)) { tasks[index].status = to }
        note = "\(item.id): \(label). Now \(to.label.lowercased())."
    }
}

/// An icon-only toggle, 32pt square, that joins its neighbour into one group:
/// only the outer corners are round, and pressed means an accent border and tint.
private struct IconToggle: View {
    @Environment(\.tutnTheme) private var theme
    var icon: SlantIcon
    var label: String
    var leading: Bool
    @Binding var isOn: Bool

    var body: some View {
        let radius = theme.smallRadius
        let shape = UnevenRoundedRectangle(topLeadingRadius: leading ? radius : 0, bottomLeadingRadius: leading ? radius : 0,
                                           bottomTrailingRadius: leading ? 0 : radius, topTrailingRadius: leading ? 0 : radius, style: .continuous)
        Button { isOn.toggle() } label: {
            icon
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(isOn ? theme.accent : theme.muted)
                .frame(minWidth: 32, minHeight: 32)
                .background(shape.fill(isOn ? theme.accentSoft : .clear))
                .overlay(shape.strokeBorder(isOn ? theme.accent : theme.lineStrong))
                .contentShape(shape)
        }
        .buttonStyle(.plain)
        .help(label)
        .accessibilityLabel(label)
        .accessibilityAddTraits(.isToggle)
        .accessibilityValue(isOn ? "on" : "off")
    }
}

#Preview {
    TUTNCard("Task list") { TaskList() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
