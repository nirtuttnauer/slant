import SwiftUI

/// A filter bar over a task list: search ("/" jumps to it, Escape clears it), a
/// status toggle group, and label chips. Filters combine: a task must match the
/// search, the status and any one of the chosen labels. The active filters
/// repeat as removable chips, and the count follows every change.
public struct FilterBar: View {
    private enum Status: String, CaseIterable, Identifiable {
        case all = "All", open = "Open", inReview = "In review", done = "Done"
        var id: Self { self }
    }

    private enum Area: String, CaseIterable, Identifiable {
        case design = "Design", web = "Web", ios = "iOS", infra = "Infra"
        var id: Self { self }
    }

    private struct Item: Identifiable {
        let id: String
        let title: String
        let status: Status
        let areas: [Area]
    }

    /// One active filter, as a removable chip.
    private struct Active: Identifiable {
        let id: String
        let text: String
        let remove: () -> Void
    }

    private enum Focus: Hashable { case search, status(Status), remove(String) }

    private static let tasks = [
        Item(id: "TASK-31", title: "Redesign the pricing page", status: .open, areas: [.design, .web]),
        Item(id: "TASK-32", title: "Ship the iOS share sheet", status: .inReview, areas: [.ios]),
        Item(id: "TASK-33", title: "Move previews to the edge", status: .done, areas: [.web, .infra]),
        Item(id: "TASK-34", title: "Audit focus rings on Paper", status: .open, areas: [.design]),
        Item(id: "TASK-35", title: "Cache the build on CI", status: .inReview, areas: [.infra]),
        Item(id: "TASK-36", title: "Widget for today’s tasks", status: .open, areas: [.ios, .design]),
        Item(id: "TASK-37", title: "Rotate the deploy keys", status: .done, areas: [.infra]),
        Item(id: "TASK-38", title: "Search across projects", status: .inReview, areas: [.web]),
    ]

    @Environment(\.tutnTheme) private var theme
    @FocusState private var focus: Focus?
    @State private var query = ""
    @State private var status = Status.all
    @State private var areas: Set<Area> = []

    public init() {}

    public var body: some View {
        let rows = visible
        VStack(alignment: .leading, spacing: 12) {
            search
            statusGroup
            ChipFlow(spacing: 6) {
                ForEach(Area.allCases) { area in
                    SelectableChip(text: area.rawValue, selected: areas.contains(area)) {
                        if areas.contains(area) { areas.remove(area) } else { areas.insert(area) }
                    }
                }
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel("Labels")
            if !active.isEmpty { activeFilters }
            VStack(spacing: 0) {
                ForEach(rows) { item in
                    if item.id != rows.first?.id { Rectangle().fill(theme.line).frame(height: 1) }
                    row(item)
                }
                if rows.isEmpty {
                    Text("No tasks match these filters.")
                        .font(.system(size: 13)).foregroundStyle(theme.muted)
                        .frame(maxWidth: .infinity).padding(.vertical, 20)
                        .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(theme.line, style: StrokeStyle(lineWidth: 1, dash: [4, 3])))
                }
            }
            Text("\(rows.count) of \(Self.tasks.count) tasks")
                .font(.system(size: 12)).foregroundStyle(theme.muted)
                .accessibilityAddTraits(.updatesFrequently)
        }
        .onKeyPress("/") {
            if focus == .search { return .ignored }
            focus = .search
            return .handled
        }
    }

    private var search: some View {
        HStack(spacing: 8) {
            SlantIcon.search.font(.system(size: 12)).foregroundStyle(theme.muted).accessibilityHidden(true)
            TextField("Search tasks…", text: $query)
                .textFieldStyle(.plain)
                .font(.system(size: 14))
                .focused($focus, equals: .search)
                .onKeyPress(.escape) {
                    if query.isEmpty { return .ignored }
                    query = ""
                    return .handled
                }
                .accessibilityLabel("Search tasks")
            if query.isEmpty {
                Text("/")
                    .font(.system(size: 11, design: .monospaced)).foregroundStyle(theme.muted)
                    .padding(.horizontal, 6).padding(.vertical, 1)
                    .overlay(RoundedRectangle(cornerRadius: 4, style: .continuous).strokeBorder(theme.lineStrong))
                    .accessibilityHidden(true)
            } else {
                Button {
                    query = ""
                    focus = .search
                } label: {
                    SlantIcon.x.upright.font(.system(size: 11, weight: .semibold)).foregroundStyle(theme.muted)
                        .frame(width: 22, height: 22).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Clear search")
            }
        }
        .focusEffectDisabled()
        .padding(.leading, 12)
        .padding(.trailing, 6)
        .frame(minHeight: 34)
        .background(theme.background, in: RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(focus == .search ? theme.accent : theme.lineStrong))
    }

    /// Joined toggle buttons, one pressed at a time. ← and → move between them;
    /// pressing the pressed status goes back to All.
    private var statusGroup: some View {
        let all = Status.allCases
        return HStack(spacing: -1) {
            ForEach(Array(all.enumerated()), id: \.element) { index, item in
                let pressed = item == status
                let radius = theme.smallRadius
                let first = index == 0, last = index == all.count - 1
                let shape = UnevenRoundedRectangle(topLeadingRadius: first ? radius : 0, bottomLeadingRadius: first ? radius : 0,
                                                   bottomTrailingRadius: last ? radius : 0, topTrailingRadius: last ? radius : 0, style: .continuous)
                Button {
                    withAnimation(.snappy(duration: 0.2)) { status = pressed ? .all : item }
                } label: {
                    Text(item.rawValue)
                        .font(.system(size: 12, weight: .medium))
                        .foregroundStyle(pressed ? theme.text : theme.muted)
                        .frame(maxWidth: .infinity, minHeight: 28)
                        .background(shape.fill(pressed ? theme.surfaceRaised : theme.background))
                        .overlay(shape.strokeBorder(theme.lineStrong))
                        .contentShape(shape)
                }
                .buttonStyle(.plain)
                .focused($focus, equals: .status(item))
                .zIndex(pressed ? 1 : 0)
                .accessibilityAddTraits(.isToggle)
                .accessibilityValue(pressed ? "on" : "off")
            }
        }
        .onKeyPress(keys: [.leftArrow, .rightArrow]) { press in
            guard case .status(let current) = focus, let index = all.firstIndex(of: current) else { return .ignored }
            let step = press.key == .rightArrow ? 1 : -1
            focus = .status(all[(index + step + all.count) % all.count])
            return .handled
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Status")
    }

    private var activeFilters: some View {
        ChipFlow(spacing: 6) {
            ForEach(active) { removableChip($0) }
            Button(action: clearAll) {
                Text("Clear all")
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(theme.text)
                    .padding(.horizontal, 8)
                    .frame(minHeight: 26)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Active filters")
    }

    /// An active filter: its text and a small × named "Remove" and the text.
    /// Delete or Backspace on the × removes it too.
    private func removableChip(_ filter: Active) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return HStack(spacing: 4) {
            Text(filter.text).font(.system(size: 12, weight: .medium))
            Button { remove(filter) } label: {
                SlantIcon.x.upright.font(.system(size: 9, weight: .bold)).foregroundStyle(theme.muted)
                    .frame(width: 18, height: 18).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .focused($focus, equals: .remove(filter.id))
            .onKeyPress(keys: [.delete, .deleteForward]) { _ in
                remove(filter)
                return .handled
            }
            .accessibilityLabel("Remove \(filter.text)")
        }
        .padding(.leading, 10)
        .padding(.trailing, 4)
        .frame(minHeight: 26)
        .foregroundStyle(theme.text)
        .background(shape.fill(theme.surfaceRaised))
        .overlay(shape.strokeBorder(theme.lineStrong))
        .accessibilityElement(children: .contain)
    }

    private func row(_ item: Item) -> some View {
        HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 2) {
                Text(item.title).font(.system(size: 13, weight: .medium)).lineLimit(1)
                Text("\(item.id) · \(item.areas.map(\.rawValue).joined(separator: ", "))")
                    .font(.system(size: 11, design: .monospaced)).foregroundStyle(theme.muted)
            }
            Spacer(minLength: 8)
            HStack(spacing: 6) {
                SlantedPixel(size: 7, color: color(for: item.status))
                Text(item.status.rawValue)
            }
            .font(.system(size: 12, weight: .medium))
            .foregroundStyle(color(for: item.status))
        }
        .padding(.vertical, 8)
        .accessibilityElement(children: .combine)
    }

    private var visible: [Item] {
        let needle = query.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        return Self.tasks.filter { item in
            (status == .all || item.status == status)
                && (areas.isEmpty || item.areas.contains { areas.contains($0) })
                && (needle.isEmpty || "\(item.id) \(item.title)".lowercased().contains(needle))
        }
    }

    private var active: [Active] {
        let needle = query.trimmingCharacters(in: .whitespacesAndNewlines)
        var list: [Active] = []
        if !needle.isEmpty { list.append(Active(id: "search", text: "Search: \(needle)") { query = "" }) }
        if status != .all { list.append(Active(id: "status", text: "Status: \(status.rawValue)") { status = .all }) }
        for area in Area.allCases where areas.contains(area) {
            list.append(Active(id: area.rawValue, text: area.rawValue) { _ = areas.remove(area) })
        }
        return list
    }

    /// Removes one filter and keeps focus in the row: on the chip that took its
    /// place, the one before it, or the search when none are left.
    private func remove(_ filter: Active) {
        let before = active
        let index = before.firstIndex { $0.id == filter.id } ?? 0
        withAnimation(.snappy(duration: 0.2)) { filter.remove() }
        let after = before.filter { $0.id != filter.id }
        focus = after.isEmpty ? .search : .remove(after[min(index, after.count - 1)].id)
    }

    private func clearAll() {
        withAnimation(.snappy(duration: 0.2)) {
            query = ""
            status = .all
            areas = []
        }
        focus = .search
    }

    private func color(for status: Status) -> Color {
        switch status {
        case .all, .open: theme.accent
        case .inReview: theme.warning
        case .done: theme.success
        }
    }
}

/// A label chip that toggles: accent tint, border and a check while selected.
private struct SelectableChip: View {
    @Environment(\.tutnTheme) private var theme
    var text: String
    var selected: Bool
    var action: () -> Void

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        Button(action: action) {
            HStack(spacing: 5) {
                if selected { SlantIcon.check.upright.font(.system(size: 10, weight: .bold)).foregroundStyle(theme.accent) }
                Text(text)
            }
            .font(.system(size: 12, weight: .medium))
            .foregroundStyle(selected ? theme.text : theme.muted)
            .padding(.horizontal, 10)
            .frame(minHeight: 26)
            .background(shape.fill(selected ? theme.accentSoft : theme.background))
            .overlay(shape.strokeBorder(selected ? theme.accent : theme.lineStrong))
            .contentShape(shape)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(.isToggle)
        .accessibilityValue(selected ? "on" : "off")
    }
}

/// Lays chips out left to right, wrapping onto new rows as needed.
private struct ChipFlow: Layout {
    var spacing: CGFloat = 6

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let maxWidth = proposal.width ?? .infinity
        var x: CGFloat = 0, y: CGFloat = 0, rowHeight: CGFloat = 0, width: CGFloat = 0
        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if x > 0, x + size.width > maxWidth {
                x = 0
                y += rowHeight + spacing
                rowHeight = 0
            }
            width = max(width, x + size.width)
            x += size.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
        return CGSize(width: width, height: y + rowHeight)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX, y = bounds.minY, rowHeight: CGFloat = 0
        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if x > bounds.minX, x + size.width > bounds.maxX {
                x = bounds.minX
                y += rowHeight + spacing
                rowHeight = 0
            }
            subview.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(size))
            x += size.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
    }
}

#Preview {
    TUTNCard("Filter bar") { FilterBar() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
