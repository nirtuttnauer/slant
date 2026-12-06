import SwiftUI

/// A table sorted by any column. The header buttons say which column and
/// direction are in use.
public struct SortableTable: View {
    struct Row: Identifiable {
        enum State: String, Comparable {
            case alpha = "Alpha", beta = "Beta", stable = "Stable"
            static func < (a: State, b: State) -> Bool { a.rank < b.rank }
            var rank: Int { self == .alpha ? 0 : self == .beta ? 1 : 2 }
        }
        let component: String
        let state: State
        let adds: Int
        var id: String { component }
    }

    enum Column: String, CaseIterable, Identifiable {
        case component = "Component", state = "State", adds = "Adds"
        var id: Self { self }
    }

    @Environment(\.tutnTheme) private var theme
    @State private var column: Column = .adds
    @State private var ascending = false

    private let rows = [
        Row(component: "Button", state: .stable, adds: 12_400),
        Row(component: "Command bar", state: .stable, adds: 9_100),
        Row(component: "Code input", state: .beta, adds: 4_800),
        Row(component: "Timeline", state: .stable, adds: 3_600),
        Row(component: "Calendar", state: .alpha, adds: 1_200),
    ]

    public init() {}

    public var body: some View {
        Grid(alignment: .leading, horizontalSpacing: 12, verticalSpacing: 0) {
            GridRow {
                ForEach(Column.allCases) { header($0) }
            }
            .padding(.bottom, 8)
            divider
            ForEach(sortedRows) { row in
                GridRow {
                    Text(row.component).font(.system(size: 13))
                    TUTNBadge(row.state.rawValue, tone: row.state == .stable ? .success : row.state == .beta ? .warning : .neutral)
                    Text(row.adds.formatted(.number.notation(.compactName)))
                        .font(.system(size: 12, design: .monospaced))
                        .gridColumnAlignment(.trailing)
                }
                .frame(minHeight: 36)
                if row.id != sortedRows.last?.id { divider }
            }
        }
        .animation(.easeInOut(duration: 0.25), value: column)
        .animation(.easeInOut(duration: 0.25), value: ascending)
    }

    private var divider: some View {
        Rectangle().fill(theme.line).frame(height: 1).gridCellUnsizedAxes(.horizontal)
    }

    private var sortedRows: [Row] {
        rows.sorted { a, b in
            let inOrder: Bool
            switch column {
            case .component: inOrder = a.component.localizedCompare(b.component) == .orderedAscending
            case .state: inOrder = a.state < b.state
            case .adds: inOrder = a.adds < b.adds
            }
            return ascending ? inOrder : !inOrder
        }
    }

    private func header(_ item: Column) -> some View {
        let active = column == item
        return Button {
            if active { ascending.toggle() } else { column = item; ascending = item != .adds }
        } label: {
            HStack(spacing: 5) {
                Text(item.rawValue.uppercased()).tracking(0.9)
                (active ? (ascending ? SlantIcon.arrowUp : .arrowDown) : .arrowUpDown)
                    .foregroundStyle(active ? theme.accent : theme.muted.opacity(0.6))
            }
            .font(.system(size: 11, weight: .medium, design: .monospaced))
            .foregroundStyle(active ? theme.text : theme.muted)
        }
        .buttonStyle(.plain)
        .gridColumnAlignment(item == .adds ? .trailing : .leading)
        .accessibilityLabel("Sort by \(item.rawValue)")
        .accessibilityValue(active ? (ascending ? "ascending" : "descending") : "not sorted")
    }
}

#Preview {
    TUTNCard("Sortable table") { SortableTable() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
