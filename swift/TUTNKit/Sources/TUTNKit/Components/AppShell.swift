import SwiftUI

/// An app's frame over a small workspace: a sidebar of documents with their
/// entry counts, tabs for the open ones, the open document's path, save state
/// and actions over its entries beside the one picked, and the keys that work
/// along the bottom. The sidebar button in the tab strip cycles the column
/// open, icons only, hidden; "?" opens every shortcut in a sheet with a search.
/// Every change works on an in-memory copy and is announced to VoiceOver.
public struct AppShell: View {
    enum Mode {
        case open, icons, hidden

        var next: Mode {
            switch self {
            case .open: .icons
            case .icons: .hidden
            case .hidden: .open
            }
        }

        /// What the sidebar button does from here.
        var action: String {
            switch self {
            case .open: "Show the sidebar as icons"
            case .icons: "Hide the sidebar"
            case .hidden: "Show the sidebar"
            }
        }

        var note: String {
            switch self {
            case .open: "Sidebar open."
            case .icons: "Sidebar shows icons only."
            case .hidden: "Sidebar hidden."
            }
        }
    }

    enum Saving {
        case saved, saving, unsaved

        var text: String {
            switch self {
            case .saved: "Saved"
            case .saving: "Saving…"
            case .unsaved: "Unsaved changes"
            }
        }
    }

    struct Entry: Identifiable, Equatable {
        let id: String
        var title: String
        var meta: String
        var notes: String
    }

    struct Document: Identifiable, Equatable {
        let id: String
        var title: String
        var section: String
        var icon: SlantIcon
        var state: Saving
        var entries: [Entry]
    }

    enum Tier { case primary, secondary }

    /// One shortcut, as data: the bar along the bottom and the sheet both read it.
    struct Shortcut: Identifiable {
        let id: String
        /// The caps to draw; "/" splits alternatives.
        let caps: [String]
        /// The keys as VoiceOver reads them.
        let spoken: String
        let label: String
        var detail: String?
        let group: String
        /// Where the bar shows it; nil keeps it to the sheet.
        var tier: Tier?

        func matches(_ query: String) -> Bool {
            [label, detail ?? "", group, spoken, caps.joined()].joined(separator: "\n").lowercased().contains(query.lowercased())
        }
    }

    static let hint = "Press ? for keyboard shortcuts."
    static let groups = ["Entries", "Documents", "View", "General"]

    @Environment(\.tutnTheme) private var theme
    @Environment(\.layoutDirection) private var direction
    @State private var documents = AppShell.seed
    @State private var tabs = ["releases", "inbox", "launch"]
    @State private var active: String? = "releases"
    @State private var picks: [String: String] = [:]
    @State private var mode = Mode.icons
    @State private var share: CGFloat = 0.4
    @State private var dragStart: CGFloat?
    @State private var hovered: String?
    @State private var showingSheet = false
    @State private var query = ""
    @State private var note = AppShell.hint
    @State private var madeDocuments = 0
    @State private var madeEntries = 0
    @FocusState private var editing: Bool
    @FocusState private var searching: Bool

    public init() {}

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 0) {
                if mode != .hidden { sidebar }
                VStack(spacing: 0) {
                    strip
                    rule
                    if let doc = current { page(doc) } else { empty }
                    rule
                    hints
                }
                .frame(maxWidth: .infinity)
            }
            .frame(height: 440)
            .background(theme.background)
            .clipShape(shape)
            .overlay(shape.strokeBorder(theme.line))
            // The frame's own keys, once nothing inside has taken them: a
            // field keeps what's typed into it, and ⌘S is the Save button's.
            .focusable()
            .focusEffectDisabled()
            .onKeyPress(phases: .down) { press in key(press) }
            Text(note)
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
                .lineLimit(2)
        }
        .sheet(isPresented: $showingSheet, onDismiss: { query = "" }) { sheet }
    }

    // MARK: The sidebar

    private var sidebar: some View {
        let rail = mode == .icons
        return VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 8) {
                SlantedPixel(size: 10)
                if !rail { Text("Studio").font(.system(size: 13, weight: .semibold)) }
            }
            .frame(maxWidth: .infinity, minHeight: 28, alignment: rail ? .center : .leading)
            .padding(.horizontal, rail ? 0 : 12)
            .padding(.vertical, 8)
            .accessibilityHidden(true)
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    section("Workspace", first: true, rail: rail)
                    section("Drafts", first: false, rail: rail)
                }
                .padding(.horizontal, 6)
                .padding(.vertical, 4)
            }
            rule
            account(rail: rail)
        }
        .frame(width: rail ? 46 : 160)
        .frame(maxHeight: .infinity)
        .background(theme.surface)
        .overlay(alignment: .trailing) { Rectangle().fill(theme.line).frame(width: 1) }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Studio")
    }

    private func section(_ name: String, first: Bool, rail: Bool) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            if rail {
                // On the rail a hairline stands in for the heading.
                if !first { rule.padding(.vertical, 4).accessibilityHidden(true) }
            } else {
                Text(name.uppercased())
                    .font(.system(size: 10, weight: .medium, design: .monospaced))
                    .tracking(1.1)
                    .foregroundStyle(theme.muted)
                    .padding(.leading, 10)
                    .padding(.bottom, 4)
                    .accessibilityAddTraits(.isHeader)
            }
            ForEach(documents.filter { $0.section == name }) { place($0, rail: rail) }
        }
    }

    private func place(_ doc: Document, rail: Bool) -> some View {
        let isCurrent = doc.id == current?.id
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return Button { open(doc.id) } label: {
            HStack(spacing: 8) {
                doc.icon
                    .font(.system(size: 12))
                    .frame(width: 16)
                    // On the rail a count becomes a pixel on the icon's corner.
                    .overlay(alignment: .topTrailing) {
                        if rail && !doc.entries.isEmpty { SlantedPixel(size: 5).offset(x: 4, y: -3) }
                    }
                if !rail {
                    Text(doc.title).lineLimit(1)
                    Spacer(minLength: 4)
                    if !doc.entries.isEmpty {
                        Text("\(doc.entries.count)")
                            .font(.system(size: 11, design: .monospaced))
                            .foregroundStyle(isCurrent ? theme.text : theme.muted)
                    }
                }
            }
            .font(.system(size: 13, weight: isCurrent ? .medium : .regular))
            .foregroundStyle(isCurrent ? theme.text : theme.muted)
            .padding(.horizontal, rail ? 0 : 10)
            .frame(maxWidth: .infinity, minHeight: 30, alignment: rail ? .center : .leading)
            .background(isCurrent ? theme.accentSoft : .clear, in: shape)
            .overlay(alignment: .leading) {
                if isCurrent { SlantedPixel(size: 5).offset(x: rail ? -3 : 3) }
            }
            .contentShape(shape)
        }
        .buttonStyle(.plain)
        .help(doc.title)
        .accessibilityLabel(doc.title)
        .accessibilityValue(doc.entries.isEmpty ? "" : Self.count(doc.entries.count))
        .accessibilityAddTraits(isCurrent ? .isSelected : [])
    }

    private func account(rail: Bool) -> some View {
        HStack(spacing: 8) {
            Text("MO")
                .font(.system(size: 10, weight: .semibold))
                .frame(width: 24, height: 24)
                .background(Circle().fill(theme.surfaceRaised))
                .overlay(Circle().strokeBorder(theme.line))
            if !rail {
                VStack(alignment: .leading, spacing: 0) {
                    Text("Maya Ortiz").font(.system(size: 12, weight: .medium)).lineLimit(1)
                    Text("Editor").font(.system(size: 11)).foregroundStyle(theme.muted)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: rail ? .center : .leading)
        .padding(.horizontal, rail ? 0 : 12)
        .padding(.vertical, 8)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Maya Ortiz, Editor")
    }

    // MARK: The tab strip

    private var strip: some View {
        HStack(spacing: 2) {
            iconButton(mode.action, icon: .sidebar) { cycle() }
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 2) {
                    ForEach(Array(tabs.enumerated()), id: \.element) { index, id in
                        if let doc = document(id) { tab(doc, index: index) }
                    }
                }
            }
            iconButton("New document", icon: .plus) { newDocument() }
        }
        .padding(.horizontal, 4)
        .padding(.top, 4)
        .frame(height: 36, alignment: .bottom)
        .background(theme.surface)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Open documents")
    }

    // A tab: its title (with a dot while unsaved) and a close control that shows
    // on the selected and hovered tabs. Its menu, and VoiceOver's actions,
    // close it or move it a place.
    private func tab(_ doc: Document, index: Int) -> some View {
        let selected = doc.id == current?.id
        let dirty = doc.state != .saved
        let shape = UnevenRoundedRectangle(topLeadingRadius: theme.smallRadius, topTrailingRadius: theme.smallRadius, style: .continuous)
        return HStack(spacing: 4) {
            Button { active = doc.id } label: {
                HStack(spacing: 6) {
                    doc.icon.font(.system(size: 11)).foregroundStyle(theme.muted)
                    Text(doc.title).lineLimit(1).frame(maxWidth: 120)
                }
                .font(.system(size: 12, weight: selected ? .medium : .regular))
                .foregroundStyle(selected ? theme.text : theme.muted)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(dirty ? "\(doc.title), unsaved changes" : doc.title)
            .accessibilityAddTraits(selected ? .isSelected : [])
            .accessibilityAction(named: "Close") { close(doc.id) }
            .accessibilityAction(named: "Move left") { move(index, by: -1) }
            .accessibilityAction(named: "Move right") { move(index, by: 1) }
            ZStack {
                if dirty && hovered != doc.id {
                    SlantedPixel(size: 6, color: theme.muted)
                } else if selected || hovered == doc.id {
                    Button { close(doc.id) } label: {
                        SlantIcon.x.upright.font(.system(size: 9, weight: .semibold)).foregroundStyle(theme.muted)
                            .frame(width: 16, height: 16).contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .help("Close \(doc.title)")
                }
            }
            .frame(width: 16, height: 16)
            .accessibilityHidden(true)
        }
        .padding(.leading, 10)
        .padding(.trailing, 6)
        .frame(height: 30)
        .background(selected ? theme.background : .clear, in: shape)
        .overlay { if selected { shape.stroke(theme.line, lineWidth: 1) } }
        .overlay(alignment: .top) { if selected { Rectangle().fill(theme.accent).frame(height: 2) } }
        .onHover { inside in
            if inside { hovered = doc.id } else if hovered == doc.id { hovered = nil }
        }
        .contextMenu {
            Button("Move left") { move(index, by: -1) }.disabled(index == 0)
            Button("Move right") { move(index, by: 1) }.disabled(index == tabs.count - 1)
            Divider()
            Button("Close") { close(doc.id) }
        }
    }

    private func iconButton(_ label: String, icon: SlantIcon, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            icon.font(.system(size: 12, weight: .medium))
                .foregroundStyle(theme.muted)
                .frame(width: 28, height: 28)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .help(label)
        .accessibilityLabel(label)
    }

    // MARK: The open document

    private func page(_ doc: Document) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            VStack(alignment: .leading, spacing: 6) {
                breadcrumb(doc)
                // The actions beside the title, or under it when they don't fit.
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .center, spacing: 10) { heading(doc); Spacer(minLength: 8); actions(doc) }
                    VStack(alignment: .leading, spacing: 8) { heading(doc); actions(doc) }
                }
            }
            .padding(.horizontal, 14)
            .padding(.top, 12)
            .padding(.bottom, 10)
            rule
            split(doc)
        }
    }

    private func breadcrumb(_ doc: Document) -> some View {
        let entry = picked(in: doc)
        return HStack(spacing: 6) {
            Button(doc.section) { openSection(doc.section) }
                .buttonStyle(.plain)
                .foregroundStyle(theme.muted)
            slash
            if let entry {
                Button(doc.title) { if let first = doc.entries.first { pick(first.id, in: doc) } }
                    .buttonStyle(.plain)
                    .foregroundStyle(theme.muted)
                slash
                Text(entry.title).fontWeight(.medium).accessibilityValue("current")
            } else {
                Text(doc.title).fontWeight(.medium).accessibilityValue("current")
            }
            slash
            Text(doc.state.text).foregroundStyle(theme.muted)
        }
        .font(.system(size: 12))
        .lineLimit(1)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Location")
    }

    private var slash: some View {
        Rectangle()
            .fill(theme.muted)
            .frame(width: 1, height: 10)
            .rotationEffect(.degrees(direction == .rightToLeft ? -20 : 20))
            .accessibilityHidden(true)
    }

    private func heading(_ doc: Document) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(Self.count(doc.entries.count).uppercased())
                .font(.system(size: 10, weight: .medium, design: .monospaced))
                .tracking(1.1)
                .foregroundStyle(theme.muted)
            Text(doc.title)
                .font(.system(size: 16, weight: .semibold))
                .accessibilityAddTraits(.isHeader)
        }
    }

    private func actions(_ doc: Document) -> some View {
        HStack(spacing: 6) {
            Button { addEntry() } label: { Label { Text("New entry") } icon: { SlantIcon.plus } }
                .buttonStyle(.tutnSecondary)
            Button(doc.state == .saving ? "Saving…" : "Save") { save() }
                .buttonStyle(.tutnPrimary)
                .keyboardShortcut("s", modifiers: .command)
        }
        .fixedSize()
    }

    // MARK: The entries and the one picked, with the handle between them

    private func split(_ doc: Document) -> some View {
        GeometryReader { proxy in
            let width = proxy.size.width
            HStack(spacing: 0) {
                ScrollView { list(doc) }
                    .frame(width: width * share)
                handle(width: width)
                ScrollView { detail(doc) }
                    .frame(maxWidth: .infinity)
            }
        }
    }

    // Drag it, or use the arrow keys (or VoiceOver's adjust) in steps of 5%;
    // a double click puts it back at 40%.
    private func handle(width: CGFloat) -> some View {
        Rectangle()
            .fill(dragStart == nil ? theme.line : theme.accent)
            .frame(width: 1)
            .frame(width: 9)
            .frame(maxHeight: .infinity)
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 1)
                .onChanged { value in
                    let start = dragStart ?? share
                    dragStart = start
                    share = Self.clamp(start + value.translation.width / max(width, 1))
                }
                .onEnded { _ in dragStart = nil })
            .onTapGesture(count: 2) { withAnimation(.snappy(duration: 0.2)) { share = 0.4 } }
            .focusable()
            .onKeyPress(keys: [.leftArrow, .rightArrow]) { press in
                // The arrows are physical, so under right-to-left Right shrinks the list.
                let grows = (press.key == .rightArrow) != (direction == .rightToLeft)
                share = Self.clamp(share + (grows ? 0.05 : -0.05))
                return .handled
            }
            .accessibilityElement()
            .accessibilityLabel("Resize the entry list")
            .accessibilityValue("Entries \(Int((share * 100).rounded())) percent")
            .accessibilityAdjustableAction { change in
                switch change {
                case .increment: share = Self.clamp(share + 0.05)
                case .decrement: share = Self.clamp(share - 0.05)
                @unknown default: break
                }
            }
    }

    private func list(_ doc: Document) -> some View {
        let chosen = picked(in: doc)?.id
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return VStack(spacing: 1) {
            if doc.entries.isEmpty {
                Text("No entries yet. Press N, or New entry, to add one.")
                    .font(.system(size: 12))
                    .foregroundStyle(theme.muted)
                    .padding(8)
            }
            ForEach(doc.entries) { entry in
                let isPicked = entry.id == chosen
                Button { pick(entry.id, in: doc) } label: {
                    VStack(alignment: .leading, spacing: 1) {
                        Text(entry.title).font(.system(size: 12.5, weight: .medium)).lineLimit(1)
                        // On accent-soft the meta line takes the text colour too.
                        Text(entry.meta).font(.system(size: 11)).foregroundStyle(isPicked ? theme.text : theme.muted)
                    }
                    .foregroundStyle(theme.text)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 6)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(isPicked ? theme.accentSoft : .clear, in: shape)
                    .contentShape(shape)
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(isPicked ? .isSelected : [])
            }
        }
        .padding(4)
        .focusable()
        .onKeyPress(keys: [.upArrow, .downArrow, .home, .end]) { roam($0, in: doc) }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Entries in \(doc.title)")
    }

    private func detail(_ doc: Document) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return VStack(alignment: .leading, spacing: 6) {
            if let entry = picked(in: doc) {
                Text(entry.title)
                    .font(.system(size: 14, weight: .semibold))
                    .accessibilityAddTraits(.isHeader)
                Text(entry.meta).font(.system(size: 11)).foregroundStyle(theme.muted)
                Text("Notes").font(.system(size: 12, weight: .medium)).padding(.top, 4)
                TextEditor(text: Binding(get: { notes(of: entry.id, in: doc.id) }, set: { edit($0, entry: entry.id, in: doc.id) }))
                    .focused($editing)
                    .font(.system(size: 12.5))
                    .scrollContentBackground(.hidden)
                    .frame(minHeight: 72)
                    .padding(4)
                    .background(theme.surface, in: shape)
                    .overlay(shape.strokeBorder(editing ? theme.accent : theme.lineStrong))
                    .accessibilityLabel("Notes")
            } else {
                Text("The entry you pick shows here.").font(.system(size: 12)).foregroundStyle(theme.muted)
            }
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var empty: some View {
        Text("No documents open. Pick one in the sidebar, or open a new one.")
            .font(.system(size: 12))
            .foregroundStyle(theme.muted)
            .multilineTextAlignment(.center)
            .padding(20)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    // MARK: The keys: the bar along the bottom and the sheet

    // Both tiers while they fit; in a narrow frame the secondary one steps aside (it stays in the sheet).
    private var hints: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 2) { hintRow(.primary); Spacer(minLength: 12); hintRow(.secondary) }
            HStack(spacing: 2) { hintRow(.primary); Spacer(minLength: 0) }
        }
        .padding(.horizontal, 6)
        .frame(height: 34)
        .background(theme.surface)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Keyboard shortcuts")
    }

    private func hintRow(_ tier: Tier) -> some View {
        HStack(spacing: 2) {
            ForEach(Self.shortcuts.filter { $0.tier == tier }) { shortcut in
                Button { run(shortcut.id) } label: {
                    HStack(spacing: 5) {
                        caps(shortcut.caps)
                        Text(shortcut.label)
                    }
                    .font(.system(size: 12))
                    .foregroundStyle(tier == .primary ? theme.text : theme.muted)
                    .padding(.horizontal, 6)
                    .frame(minHeight: 26)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .fixedSize()
                .disabled(Self.needsDocument.contains(shortcut.id) && current == nil)
                .accessibilityLabel("\(shortcut.label), \(shortcut.spoken)")
            }
        }
    }

    private func caps(_ keys: [String]) -> some View {
        let shape = RoundedRectangle(cornerRadius: 4, style: .continuous)
        return HStack(spacing: 2) {
            ForEach(Array(keys.enumerated()), id: \.offset) { _, key in
                if key == "/" {
                    Text("/").font(.system(size: 10)).foregroundStyle(theme.muted)
                } else {
                    Text(key)
                        .font(.system(size: 10.5, weight: .medium, design: .monospaced))
                        .foregroundStyle(theme.text)
                        .padding(.horizontal, 4)
                        .frame(minWidth: 17, minHeight: 17)
                        .background(theme.surfaceRaised, in: shape)
                        .overlay(shape.strokeBorder(theme.lineStrong))
                }
            }
        }
        .accessibilityHidden(true)
    }

    private var sheet: some View {
        let found = query.isEmpty ? Self.shortcuts : Self.shortcuts.filter { $0.matches(query) }
        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Keyboard shortcuts")
                    .font(.system(size: 15, weight: .semibold))
                    .accessibilityAddTraits(.isHeader)
                Spacer()
                iconButton("Close", icon: .x) { showingSheet = false }
            }
            TextField("Search shortcuts", text: $query)
                .textFieldStyle(.plain)
                .font(.system(size: 13))
                .focused($searching)
                .padding(.horizontal, 10)
                .frame(minHeight: 30)
                .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(searching ? theme.accent : theme.lineStrong))
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    if found.isEmpty {
                        Text("No shortcuts match “\(query)”.").font(.system(size: 13)).foregroundStyle(theme.muted)
                    }
                    ForEach(Self.groups, id: \.self) { group in
                        let rows = found.filter { $0.group == group }
                        if !rows.isEmpty {
                            VStack(alignment: .leading, spacing: 0) {
                                HStack(spacing: 6) {
                                    SlantedPixel(size: 6)
                                    Text(group.uppercased())
                                        .font(.system(size: 10, weight: .semibold, design: .monospaced))
                                        .tracking(0.9)
                                        .foregroundStyle(theme.muted)
                                }
                                .padding(.bottom, 4)
                                .accessibilityElement(children: .combine)
                                .accessibilityAddTraits(.isHeader)
                                ForEach(rows) { row in
                                    HStack(spacing: 12) {
                                        VStack(alignment: .leading, spacing: 1) {
                                            Text(row.label).font(.system(size: 13))
                                            if let detail = row.detail {
                                                Text(detail).font(.system(size: 12)).foregroundStyle(theme.muted)
                                            }
                                        }
                                        Spacer(minLength: 8)
                                        caps(row.caps)
                                    }
                                    .padding(.vertical, 6)
                                    .overlay(alignment: .top) { if row.id != rows.first?.id { rule } }
                                    .accessibilityElement(children: .ignore)
                                    .accessibilityLabel("\(row.label), \(row.spoken)")
                                    .accessibilityHint(row.detail ?? "")
                                }
                            }
                        }
                    }
                }
            }
        }
        .padding(18)
        .frame(minWidth: 320, idealWidth: 420, minHeight: 360)
        .background(theme.surface)
        .foregroundStyle(theme.text)
        .tutnTheme(theme)
        .onAppear { searching = true }
        // Escape clears a search first, then closes the sheet.
        .onKeyPress(.escape) {
            if query.isEmpty { showingSheet = false } else { query = "" }
            return .handled
        }
    }

    private var rule: some View { Rectangle().fill(theme.line).frame(height: 1) }

    // MARK: Actions on the in-memory workspace

    private func key(_ press: KeyPress) -> KeyPress.Result {
        guard !editing, press.modifiers.isDisjoint(with: [.command, .control, .option]) else { return .ignored }
        switch press.characters {
        case "?": showingSheet = true
        case "[": cycle()
        case "n", "N":
            if press.modifiers.contains(.shift) { newDocument() } else { addEntry() }
        case "j", "J": step(1)
        case "k", "K": step(-1)
        default: return .ignored
        }
        return .handled
    }

    private func run(_ id: String) {
        switch id {
        case "new": addEntry()
        case "save": save()
        case "help": showingSheet = true
        case "next": step(1)
        case "previous": step(-1)
        case "sidebar": cycle()
        case "new-document": newDocument()
        default: break
        }
    }

    private func open(_ id: String) {
        guard let doc = document(id) else { return }
        withAnimation(.snappy(duration: 0.2)) {
            if !tabs.contains(id) { tabs.append(id) }
            active = id
        }
        say("Opened \(doc.title).")
    }

    private func openSection(_ section: String) {
        if let first = documents.first(where: { $0.section == section }) { open(first.id) }
    }

    private func newDocument() {
        madeDocuments += 1
        let doc = Document(id: "untitled-\(madeDocuments)", title: "Untitled \(madeDocuments)", section: "Drafts", icon: .pencil, state: .unsaved, entries: [])
        withAnimation(.snappy(duration: 0.2)) {
            documents.append(doc)
            tabs.append(doc.id)
            active = doc.id
        }
        say("Created \(doc.title) in Drafts.")
    }

    // Closing the selected tab selects the one that takes its place: the next, else the previous.
    private func close(_ id: String) {
        guard let index = tabs.firstIndex(of: id) else { return }
        let title = document(id)?.title ?? id
        withAnimation(.snappy(duration: 0.2)) {
            if active == id { active = index + 1 < tabs.count ? tabs[index + 1] : index > 0 ? tabs[index - 1] : nil }
            tabs.remove(at: index)
        }
        say("Closed \(title).")
    }

    private func move(_ index: Int, by offset: Int) {
        let target = index + offset
        guard tabs.indices.contains(index), tabs.indices.contains(target) else { return }
        withAnimation(.snappy(duration: 0.2)) { tabs.swapAt(index, target) }
        say("Moved \(document(tabs[target])?.title ?? "the tab") to position \(target + 1) of \(tabs.count).")
    }

    private func cycle() {
        let next = mode.next
        withAnimation(.snappy(duration: 0.2)) { mode = next }
        say(next.note)
    }

    private func pick(_ id: String, in doc: Document) {
        picks[doc.id] = id
    }

    private func step(_ offset: Int) {
        guard let doc = current, let entry = picked(in: doc), let index = doc.entries.firstIndex(of: entry) else { return }
        pick(doc.entries[min(max(index + offset, 0), doc.entries.count - 1)].id, in: doc)
    }

    private func roam(_ press: KeyPress, in doc: Document) -> KeyPress.Result {
        guard let entry = picked(in: doc), let index = doc.entries.firstIndex(of: entry) else { return .ignored }
        let last = doc.entries.count - 1
        switch press.key {
        case .downArrow: pick(doc.entries[min(index + 1, last)].id, in: doc)
        case .upArrow: pick(doc.entries[max(index - 1, 0)].id, in: doc)
        case .home: pick(doc.entries[0].id, in: doc)
        default: pick(doc.entries[last].id, in: doc)
        }
        return .handled
    }

    private func addEntry() {
        guard let doc = current, let index = documents.firstIndex(where: { $0.id == doc.id }) else { return }
        madeEntries += 1
        let entry = Entry(id: "entry-\(madeEntries)", title: "Untitled entry", meta: "You · just now", notes: "")
        withAnimation(.snappy(duration: 0.2)) {
            documents[index].entries.append(entry)
            documents[index].state = .unsaved
            picks[doc.id] = entry.id
        }
        say("Added an entry to \(doc.title).")
    }

    private func notes(of entry: String, in doc: String) -> String {
        document(doc)?.entries.first { $0.id == entry }?.notes ?? ""
    }

    private func edit(_ notes: String, entry: String, in doc: String) {
        guard let index = documents.firstIndex(where: { $0.id == doc }),
              let row = documents[index].entries.firstIndex(where: { $0.id == entry }) else { return }
        documents[index].entries[row].notes = notes
        documents[index].state = .unsaved
    }

    // A save takes a moment; an edit while it runs keeps the document unsaved.
    private func save() {
        guard let doc = current, let index = documents.firstIndex(where: { $0.id == doc.id }) else { return }
        documents[index].state = .saving
        announce(Saving.saving.text)
        Task {
            try? await Task.sleep(for: .milliseconds(700))
            guard let index = documents.firstIndex(where: { $0.id == doc.id }), documents[index].state == .saving else { return }
            documents[index].state = .saved
            announce("Saved \(doc.title).")
        }
    }

    private func say(_ text: String) {
        note = text
        announce(text)
    }

    private func announce(_ text: String) {
        AccessibilityNotification.Announcement(text).post()
    }

    // MARK: Reading the workspace

    private func document(_ id: String) -> Document? { documents.first { $0.id == id } }

    private var current: Document? {
        guard let active, tabs.contains(active) else { return nil }
        return document(active)
    }

    private func picked(in doc: Document) -> Entry? {
        doc.entries.first { $0.id == picks[doc.id] } ?? doc.entries.first
    }

    static func count(_ entries: Int) -> String {
        entries == 0 ? "No entries" : entries == 1 ? "1 entry" : "\(entries) entries"
    }

    static func clamp(_ value: CGFloat) -> CGFloat { min(0.75, max(0.25, value)) }

    // MARK: The workspace and its keys

    static let needsDocument: Set<String> = ["new", "save", "next", "previous"]

    static let shortcuts: [Shortcut] = [
        Shortcut(id: "new", caps: ["N"], spoken: "N", label: "New entry", group: "Entries", tier: .primary),
        Shortcut(id: "save", caps: ["⌘", "S"], spoken: "Command S", label: "Save", group: "Documents", tier: .primary),
        Shortcut(id: "help", caps: ["?"], spoken: "Question mark", label: "Shortcuts", group: "General", tier: .primary),
        Shortcut(id: "next", caps: ["J"], spoken: "J", label: "Next", detail: "Opens the next entry", group: "Entries", tier: .secondary),
        Shortcut(id: "previous", caps: ["K"], spoken: "K", label: "Previous", detail: "Opens the previous entry", group: "Entries", tier: .secondary),
        Shortcut(id: "sidebar", caps: ["["], spoken: "Left bracket", label: "Sidebar", detail: "Open, icons only, or hidden", group: "View", tier: .secondary),
        Shortcut(id: "move", caps: ["↑", "/", "↓"], spoken: "Up or Down arrow", label: "Move through entries", detail: "In the entry list", group: "Entries"),
        Shortcut(id: "new-document", caps: ["⇧", "N"], spoken: "Shift N", label: "New document", group: "Documents"),
    ]

    private static func entry(_ id: String, _ title: String, _ meta: String, _ notes: String) -> Entry {
        Entry(id: id, title: title, meta: meta, notes: notes)
    }

    static let seed: [Document] = [
        Document(id: "inbox", title: "Inbox", section: "Workspace", icon: .inbox, state: .saved, entries: [
            entry("tabs-review", "Review the document tabs", "Dana · 9:41", "Close, add and reorder all work. Check the open-tabs menu in a narrow window."),
            entry("paper-badges", "Badge contrast on Paper", "Ilan · Yesterday", "Text on a soft fill takes the text colour on Paper."),
            entry("rail-tips", "Tooltips on the icon rail", "Noa · Mon", "Every icon shows its label on hover and on focus."),
        ]),
        Document(id: "releases", title: "Releases", section: "Workspace", icon: .layers, state: .saved, entries: [
            entry("r-0180", "0.18.0 · App shell", "Draft · Oct 31", "Sidebar, DocumentTabs, KeyHints, ShortcutSheet and PageHeader."),
            entry("r-0150", "0.15.0 · Projects round", "Shipped · Oct 30", "Six internals and the projects reference."),
            entry("r-0140", "0.14.0 · Hallmark", "Shipped · Oct 29", "The docs, redesigned."),
            entry("r-0130", "0.13.0 · Compare", "Shipped · Oct 24", "Before and after, with a seam to drag."),
        ]),
        Document(id: "guides", title: "Guides", section: "Workspace", icon: .fileText, state: .saved, entries: [
            entry("theming", "Theming", "Updated Oct 12", "Four themes from one token file."),
            entry("rtl", "Right to left", "Updated Oct 19", "Logical properties, and arrows that follow the reading direction."),
        ]),
        Document(id: "launch", title: "Launch post", section: "Drafts", icon: .pencil, state: .unsaved, entries: [
            entry("headline", "Headline", "You · 10:02", "One kit, two platforms."),
            entry("intro", "Intro", "You · 10:05", ""),
        ]),
    ]
}

#Preview {
    TUTNCard("App shell") { AppShell() }
        .padding()
        .frame(width: 460)
        .background(TUTNTheme.sage.background)
}
