import SwiftUI

/// A file browser over a small project: a breadcrumb of the open folder's
/// path, a folder outline beside that folder's entries, a bar that acts on the
/// selected entries, and a menu on every row. Opening a folder from the path,
/// the outline or the list moves the other two with it. Every action works on
/// an in-memory copy of the project and is announced to VoiceOver.
public struct FileBrowser: View {
    struct Entry: Identifiable, Equatable {
        let id: String
        var name: String
        var parent: String?
        var isFolder: Bool
        /// The file's size; folders count their entries instead.
        var bytes: Int
        /// The day it last changed, as yyyy-mm-dd.
        var modified: String
    }

    static let root = "slant"
    static let hint = "Select files to download, move or delete."

    @Environment(\.tutnTheme) private var theme
    @Environment(\.layoutDirection) private var direction
    @State private var entries = FileBrowser.seed
    @State private var folder = "slant/src"
    @State private var selection: Set<String> = []
    @State private var expanded: Set<String> = ["slant", "slant/src"]
    @State private var note = FileBrowser.hint
    @State private var share: CGFloat = 0.4
    @State private var dragStart: CGFloat?
    @State private var copies = 0

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            breadcrumb
            bar.frame(maxWidth: .infinity, minHeight: 30, alignment: .leading)
            split.frame(height: 248)
            Text(note)
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
                .lineLimit(2)
        }
    }

    // MARK: The path

    private var breadcrumb: some View {
        let trail = path(to: folder)
        return HStack(spacing: 5) {
            ForEach(Array(trail.enumerated()), id: \.element.id) { index, crumb in
                if index > 0 {
                    SlantIcon.chevronRight
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(theme.muted)
                        .flipsForRightToLeftLayoutDirection(true)
                        .accessibilityHidden(true)
                }
                if index == trail.count - 1 {
                    Text(crumb.name).fontWeight(.semibold)
                        .accessibilityValue("current folder")
                } else {
                    Button(crumb.name) { open(crumb.id) }
                        .buttonStyle(.plain)
                        .foregroundStyle(theme.muted)
                }
            }
        }
        .font(.system(size: 13))
        .lineLimit(1)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Folder path")
    }

    // MARK: The selection bar

    @ViewBuilder private var bar: some View {
        if selection.isEmpty {
            let rows = children(of: folder)
            Text(rows.isEmpty ? "This folder is empty." : "\(Self.items(rows.count)) · \(Self.size(bytes(in: rows.map(\.id))))")
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
        } else {
            HStack(spacing: 6) {
                Text("\(selection.count) selected").font(.system(size: 12, weight: .medium))
                Spacer(minLength: 4)
                barButton("Download", icon: .download) {
                    let picked = selected
                    say("Downloading \(describe(picked)) (\(Self.size(bytes(in: picked.map(\.id))))).")
                }
                Menu {
                    ForEach(destinations) { target in
                        Button(path(to: target.id).map(\.name).joined(separator: " / ")) { move(to: target) }
                    }
                } label: {
                    Label { Text("Move") } icon: { SlantIcon.folder }
                        .labelStyle(.iconOnly)
                        .font(.system(size: 12, weight: .medium))
                        .frame(width: 28, height: 28)
                        .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(theme.lineStrong))
                        .contentShape(Rectangle())
                }
                .menuStyle(.button)
                .menuIndicator(.hidden)
                .buttonStyle(.plain)
                .fixedSize()
                .help("Move to a folder")
                barButton("Delete", icon: .trash, tint: theme.danger) { delete(Set(selected.map(\.id))) }
                barButton("Clear", icon: .x) {
                    withAnimation(.snappy(duration: 0.2)) { selection = [] }
                    say("Selection cleared.")
                }
            }
        }
    }

    private func barButton(_ title: String, icon: SlantIcon, tint: Color? = nil, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Label { Text(title) } icon: { icon }
                .labelStyle(.iconOnly)
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(tint ?? theme.text)
                .frame(width: 28, height: 28)
                .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(tint?.opacity(0.5) ?? theme.lineStrong))
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .help(title)
    }

    // MARK: The two panes and the handle between them

    private var split: some View {
        GeometryReader { proxy in
            let width = proxy.size.width
            HStack(spacing: 0) {
                ScrollView {
                    VStack(alignment: .leading, spacing: 1) {
                        if let root = entry(Self.root) {
                            FolderNode(folder: root, entries: entries, open: folder, expanded: $expanded) { open($0) }
                        }
                    }
                    .padding(6)
                }
                .frame(width: width * share)
                .accessibilityElement(children: .contain)
                .accessibilityLabel("Folders")
                handle(width: width)
                ScrollView { list }
                    .frame(maxWidth: .infinity)
            }
        }
        .background(theme.background.opacity(0.5))
        .clipShape(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(theme.line))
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
                // The arrows are physical, so under right-to-left Right shrinks the first pane.
                let grows = (press.key == .rightArrow) != (direction == .rightToLeft)
                share = Self.clamp(share + (grows ? 0.05 : -0.05))
                return .handled
            }
            .accessibilityElement()
            .accessibilityLabel("Resize panes")
            .accessibilityValue("Folders \(Int((share * 100).rounded())) percent")
            .accessibilityAdjustableAction { change in
                switch change {
                case .increment: share = Self.clamp(share + 0.05)
                case .decrement: share = Self.clamp(share - 0.05)
                @unknown default: break
                }
            }
    }

    // MARK: The open folder's entries

    private var list: some View {
        let rows = children(of: folder)
        let all = !rows.isEmpty && rows.allSatisfy { selection.contains($0.id) }
        let partial = !all && rows.contains { selection.contains($0.id) }
        return VStack(spacing: 0) {
            HStack(spacing: 8) {
                checkbox(all, mixed: partial, label: "Select all rows") {
                    withAnimation(.snappy(duration: 0.2)) { selection = all ? [] : Set(rows.map(\.id)) }
                }
                .disabled(rows.isEmpty)
                Text("NAME")
                Spacer(minLength: 4)
                Text("MODIFIED").padding(.trailing, 34)
            }
            .font(.system(size: 10, weight: .medium, design: .monospaced))
            .tracking(0.9)
            .foregroundStyle(theme.muted)
            .padding(.horizontal, 8)
            .frame(minHeight: 30)
            .accessibilityElement(children: .contain)
            Rectangle().fill(theme.line).frame(height: 1)
            ForEach(rows) { row in
                fileRow(row)
                Rectangle().fill(theme.line).frame(height: 1)
            }
            if rows.isEmpty {
                Text("This folder is empty.")
                    .font(.system(size: 12))
                    .foregroundStyle(theme.muted)
                    .padding(.vertical, 20)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Contents of \(entry(folder)?.name ?? "")")
    }

    private func fileRow(_ row: Entry) -> some View {
        let isSelected = selection.contains(row.id)
        return HStack(spacing: 8) {
            checkbox(isSelected, label: "Select \(row.name)") {
                withAnimation(.snappy(duration: 0.2)) {
                    if isSelected { selection.remove(row.id) } else { selection.insert(row.id) }
                }
            }
            (row.isFolder ? SlantIcon.folder : SlantIcon.file)
                .font(.system(size: 12))
                .foregroundStyle(row.isFolder ? theme.accent : theme.muted)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 1) {
                Group {
                    if row.isFolder {
                        Button(row.name) { open(row.id) }
                            .buttonStyle(.plain)
                            .accessibilityHint("Opens the folder")
                    } else {
                        Text(row.name)
                    }
                }
                .font(.system(size: 13, weight: .medium))
                .lineLimit(1)
                .truncationMode(.middle)
                Text("\(Self.kind(of: row)) · \(row.isFolder ? Self.items(children(of: row.id).count) : Self.size(row.bytes))")
                    .font(.system(size: 11))
                    .foregroundStyle(theme.muted)
                    .lineLimit(1)
            }
            Spacer(minLength: 4)
            Text(Self.day(row.modified))
                .font(.system(size: 11, design: .monospaced))
                .foregroundStyle(theme.muted)
            rowMenu(row)
        }
        .padding(.horizontal, 8)
        .frame(minHeight: 42)
        .background(isSelected ? theme.accentSoft : .clear)
        .accessibilityElement(children: .contain)
    }

    private func rowMenu(_ row: Entry) -> some View {
        Menu {
            if row.isFolder { Button("Open") { open(row.id) } }
            Button("Rename") { say("Rename is a stub here: \(row.name) keeps its name.") }
            Button("Duplicate") { duplicate(row) }
            Divider()
            Button("Delete", role: .destructive) { delete([row.id]) }
        } label: {
            SlantIcon.more
                .font(.system(size: 12, weight: .semibold))
                .foregroundStyle(theme.muted)
                .frame(width: 26, height: 26)
                .contentShape(Rectangle())
        }
        .menuStyle(.button)
        .menuIndicator(.hidden)
        .buttonStyle(.plain)
        .fixedSize()
        .accessibilityLabel("Actions for \(row.name)")
    }

    private func checkbox(_ isOn: Bool, mixed: Bool = false, label: String, action: @escaping () -> Void) -> some View {
        let shape = RoundedRectangle(cornerRadius: 4, style: .continuous)
        let filled = isOn || mixed
        return Button(action: action) {
            ZStack {
                shape.fill(filled ? theme.accent : .clear)
                shape.strokeBorder(filled ? theme.accent : theme.lineStrong)
                if isOn {
                    SlantIcon.check.upright.font(.system(size: 8, weight: .heavy)).foregroundStyle(theme.accentText)
                } else if mixed {
                    SlantIcon.minus.upright.font(.system(size: 8, weight: .heavy)).foregroundStyle(theme.accentText)
                }
            }
            .frame(width: 14, height: 14)
            .frame(width: 22, height: 28)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
        .accessibilityValue(isOn ? "checked" : mixed ? "mixed" : "unchecked")
        .accessibilityAddTraits(.isToggle)
    }

    // MARK: Actions on the in-memory project

    private func open(_ id: String) {
        guard let target = entry(id), target.isFolder else { return }
        withAnimation(.snappy(duration: 0.2)) {
            folder = id
            selection = []
            // Reveal it in the outline: every folder above it opens.
            expanded.formUnion(path(to: id).dropLast().map(\.id))
        }
        say("Opened \(target.name): \(Self.items(children(of: id).count)).")
    }

    private func delete(_ ids: Set<String>) {
        let picked = entries.filter { ids.contains($0.id) }
        let doomed = Set(picked.flatMap { subtree($0.id) })
        withAnimation(.snappy(duration: 0.2)) {
            entries.removeAll { doomed.contains($0.id) }
            selection.subtract(doomed)
            expanded.subtract(doomed)
        }
        say("Deleted \(describe(picked)).")
    }

    private func duplicate(_ original: Entry) {
        let (stem, ext) = Self.split(original.name, isFolder: original.isFolder)
        let taken = Set(children(of: original.parent ?? "").map(\.name))
        let name = Self.free("\(stem) copy\(ext)", isFolder: original.isFolder, taken: taken)
        copies += 1
        let tag = copies
        withAnimation(.snappy(duration: 0.2)) {
            entries += copy(original, named: name, into: original.parent, tag: tag)
        }
        say("Duplicated \(original.name) as \(name).")
    }

    // The entry and everything inside it, under fresh ids.
    private func copy(_ source: Entry, named name: String, into parent: String?, tag: Int) -> [Entry] {
        let id = "\(source.id)~\(tag)"
        let made = Entry(id: id, name: name, parent: parent, isFolder: source.isFolder, bytes: source.bytes, modified: source.modified)
        return [made] + entries.filter { $0.parent == source.id }.flatMap { copy($0, named: $0.name, into: id, tag: tag) }
    }

    private func move(to target: Entry) {
        let picked = selected
        var taken = Set(children(of: target.id).map(\.name))
        withAnimation(.snappy(duration: 0.2)) {
            for item in picked {
                guard let index = entries.firstIndex(where: { $0.id == item.id }) else { continue }
                let name = Self.free(item.name, isFolder: item.isFolder, taken: taken)
                taken.insert(name)
                entries[index].name = name
                entries[index].parent = target.id
            }
            selection = []
        }
        say("Moved \(describe(picked)) to \(target.name).")
    }

    private func say(_ text: String) {
        note = text
        AccessibilityNotification.Announcement(text).post()
    }

    // MARK: Reading the project

    private func entry(_ id: String) -> Entry? { entries.first { $0.id == id } }

    private func children(of id: String) -> [Entry] {
        entries.filter { $0.parent == id }.sorted(by: Self.order)
    }

    private func path(to id: String) -> [Entry] {
        var trail: [Entry] = []
        var cursor: String? = id
        while let current = cursor, let found = entry(current) {
            trail.insert(found, at: 0)
            cursor = found.parent
        }
        return trail
    }

    private func subtree(_ id: String) -> [String] {
        [id] + entries.filter { $0.parent == id }.flatMap { subtree($0.id) }
    }

    private func bytes(in ids: [String]) -> Int {
        let inside = Set(ids.flatMap(subtree))
        return entries.filter { inside.contains($0.id) && !$0.isFolder }.reduce(0) { $0 + $1.bytes }
    }

    // In the list's order, so announcements name them as they appear.
    private var selected: [Entry] { children(of: folder).filter { selection.contains($0.id) } }

    // Every folder the selection can move to: not the open one, and not one being moved or inside one.
    private var destinations: [Entry] {
        let moving = Set(selection.flatMap(subtree))
        func folders(under id: String) -> [Entry] {
            children(of: id).filter(\.isFolder).flatMap { [$0] + folders(under: $0.id) }
        }
        let all = (entry(Self.root).map { [$0] } ?? []) + folders(under: Self.root)
        return all.filter { $0.id != folder && !moving.contains($0.id) }
    }

    private func describe(_ picked: [Entry]) -> String {
        picked.count == 1 ? picked[0].name : "\(picked.count) items"
    }

    // MARK: Formatting and naming

    static func items(_ count: Int) -> String {
        count == 0 ? "Empty" : count == 1 ? "1 item" : "\(count) items"
    }

    static func order(_ a: Entry, _ b: Entry) -> Bool {
        a.isFolder != b.isFolder ? a.isFolder : a.name.localizedStandardCompare(b.name) == .orderedAscending
    }

    static func clamp(_ value: CGFloat) -> CGFloat { min(0.7, max(0.25, value)) }

    static func size(_ bytes: Int) -> String {
        func oneDecimal(_ value: Double) -> String { value.formatted(.number.precision(.fractionLength(0...1))) }
        if bytes < 1_000 { return "\(bytes) B" }
        if bytes < 1_000_000 { return "\(oneDecimal(Double(bytes) / 1_000)) KB" }
        return "\(oneDecimal(Double(bytes) / 1_000_000)) MB"
    }

    static func kind(of entry: Entry) -> String {
        if entry.isFolder { return "Folder" }
        let ext = entry.name.contains(".") ? entry.name.split(separator: ".").last.map { $0.lowercased() } ?? "" : ""
        switch ext {
        case "ts", "tsx": return "TypeScript"
        case "css": return "CSS"
        case "md": return "Markdown"
        case "json": return "JSON"
        case "svg": return "SVG image"
        case "png": return "PNG image"
        case "pdf": return "PDF"
        case "fig": return "Figma file"
        default: return "Text"
        }
    }

    // "2026-10-28" → "Oct 28".
    static func day(_ iso: String) -> String {
        let months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        let parts = iso.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3, (1...12).contains(parts[1]) else { return iso }
        return "\(months[parts[1] - 1]) \(parts[2])"
    }

    // "Menu.tsx" → ("Menu", ".tsx"); folders and dotfiles keep their whole name.
    static func split(_ name: String, isFolder: Bool) -> (String, String) {
        guard !isFolder, let dot = name.lastIndex(of: "."), dot != name.startIndex else { return (name, "") }
        return (String(name[..<dot]), String(name[dot...]))
    }

    // `name` while it's free among `taken`, else "stem 2.ext", "stem 3.ext"…
    static func free(_ name: String, isFolder: Bool, taken: Set<String>) -> String {
        guard taken.contains(name) else { return name }
        let (stem, ext) = split(name, isFolder: isFolder)
        var number = 2
        while taken.contains("\(stem) \(number)\(ext)") { number += 1 }
        return "\(stem) \(number)\(ext)"
    }

    // MARK: The project

    private static func dir(_ path: String, _ modified: String) -> Entry { make(path, isFolder: true, bytes: 0, modified) }
    private static func file(_ path: String, _ bytes: Int, _ modified: String) -> Entry { make(path, isFolder: false, bytes: bytes, modified) }
    private static func make(_ path: String, isFolder: Bool, bytes: Int, _ modified: String) -> Entry {
        let cut = path.lastIndex(of: "/")
        return Entry(id: path, name: cut.map { String(path[path.index(after: $0)...]) } ?? path,
                     parent: cut.map { String(path[..<$0]) }, isFolder: isFolder, bytes: bytes, modified: modified)
    }

    static let seed: [Entry] = [
        dir("slant", "2026-10-30"),
        dir("slant/design", "2026-10-28"),
        dir("slant/design/icons", "2026-10-21"),
        file("slant/design/icons/chevron-right.svg", 412, "2026-10-21"),
        file("slant/design/icons/file.svg", 538, "2026-10-14"),
        file("slant/design/icons/folder.svg", 601, "2026-10-14"),
        file("slant/design/icons/more.svg", 296, "2026-10-09"),
        file("slant/design/icons/slanted-pixel.svg", 388, "2026-09-30"),
        file("slant/design/icons/trash.svg", 702, "2026-10-21"),
        dir("slant/design/themes", "2026-10-24"),
        file("slant/design/themes/ember.json", 2_140, "2026-10-24"),
        file("slant/design/themes/moon.json", 2_098, "2026-10-17"),
        file("slant/design/themes/paper.json", 2_215, "2026-10-24"),
        file("slant/design/themes/sage.json", 2_087, "2026-10-11"),
        file("slant/design/Slant.fig", 48_200_000, "2026-10-28"),
        file("slant/design/moodboard.png", 3_140_000, "2026-09-18"),
        file("slant/design/type-scale.pdf", 820_000, "2026-10-02"),
        file("slant/design/wall-layout.png", 1_460_000, "2026-10-25"),
        dir("slant/docs", "2026-10-30"),
        dir("slant/docs/guides", "2026-10-26"),
        file("slant/docs/guides/accessibility.md", 7_900, "2026-10-26"),
        file("slant/docs/guides/getting-started.md", 5_200, "2026-10-08"),
        file("slant/docs/guides/right-to-left.md", 3_400, "2026-10-19"),
        file("slant/docs/guides/theming.md", 6_100, "2026-10-12"),
        file("slant/docs/changelog.md", 12_300, "2026-10-30"),
        file("slant/docs/conventions.md", 9_800, "2026-10-29"),
        file("slant/docs/roadmap.md", 4_100, "2026-10-29"),
        file("slant/docs/tokens.md", 5_600, "2026-10-22"),
        dir("slant/src", "2026-10-30"),
        dir("slant/src/layout", "2026-10-30"),
        file("slant/src/layout/Accordion.tsx", 6_400, "2026-10-30"),
        file("slant/src/layout/ScrollArea.tsx", 4_900, "2026-10-30"),
        file("slant/src/layout/Splitter.tsx", 7_300, "2026-10-30"),
        file("slant/src/layout/index.ts", 512, "2026-10-29"),
        dir("slant/src/navigation", "2026-10-30"),
        file("slant/src/navigation/Breadcrumb.tsx", 5_800, "2026-10-30"),
        file("slant/src/navigation/Menu.tsx", 11_200, "2026-10-27"),
        file("slant/src/navigation/Tabs.tsx", 9_400, "2026-10-23"),
        file("slant/src/navigation/Tree.tsx", 12_600, "2026-10-30"),
        file("slant/src/navigation/index.ts", 1_100, "2026-10-29"),
        dir("slant/src/styles", "2026-10-29"),
        file("slant/src/styles/base.css", 3_900, "2026-10-20"),
        file("slant/src/styles/index.css", 410, "2026-10-29"),
        file("slant/src/styles/layout.css", 6_800, "2026-10-29"),
        file("slant/src/styles/navigation.css", 14_200, "2026-10-29"),
        file("slant/src/styles/tokens.css", 8_700, "2026-10-15"),
        file("slant/src/icons.tsx", 18_400, "2026-10-12"),
        file("slant/src/index.ts", 760, "2026-10-30"),
        file("slant/src/theme.ts", 2_300, "2026-10-04"),
        file("slant/LICENSE", 1_070, "2026-06-02"),
        file("slant/README.md", 4_600, "2026-10-28"),
        file("slant/package.json", 1_900, "2026-10-30"),
        file("slant/tsconfig.json", 640, "2026-08-11"),
    ]
}

/// One folder of the outline and, while it is expanded, the folders inside it.
/// Choosing the row opens the folder; the chevron only expands or collapses it.
private struct FolderNode: View {
    @Environment(\.tutnTheme) private var theme
    let folder: FileBrowser.Entry
    let entries: [FileBrowser.Entry]
    let open: String
    @Binding var expanded: Set<String>
    let onOpen: (String) -> Void

    var body: some View {
        let subfolders = entries.filter { $0.parent == folder.id && $0.isFolder }.sorted(by: FileBrowser.order)
        if subfolders.isEmpty {
            row.padding(.leading, FolderDisclosureStyle.twisty)
        } else {
            DisclosureGroup(isExpanded: Binding(
                get: { expanded.contains(folder.id) },
                set: { if $0 { expanded.insert(folder.id) } else { expanded.remove(folder.id) } }
            )) {
                ForEach(subfolders) { FolderNode(folder: $0, entries: entries, open: open, expanded: $expanded, onOpen: onOpen) }
            } label: {
                row
            }
            .disclosureGroupStyle(FolderDisclosureStyle(name: folder.name))
        }
    }

    private var row: some View {
        let isOpen = folder.id == open
        return Button { onOpen(folder.id) } label: {
            HStack(spacing: 6) {
                SlantIcon.folder
                    .font(.system(size: 11))
                    .foregroundStyle(isOpen ? theme.accent : theme.muted)
                    .accessibilityHidden(true)
                Text(folder.name).lineLimit(1).truncationMode(.tail)
            }
            .font(.system(size: 12.5, weight: isOpen ? .semibold : .regular))
            .foregroundStyle(theme.text)
            .padding(.horizontal, 6)
            .frame(maxWidth: .infinity, minHeight: 26, alignment: .leading)
            .background(isOpen ? theme.accentSoft : .clear, in: RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(isOpen ? .isSelected : [])
    }
}

/// The outline's disclosure: a chevron that turns as the folder opens, and the
/// folders inside indented beneath it, the same on macOS and iOS.
private struct FolderDisclosureStyle: DisclosureGroupStyle {
    static let twisty: CGFloat = 18
    let name: String

    func makeBody(configuration: Configuration) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            HStack(spacing: 0) {
                Button {
                    withAnimation(.snappy(duration: 0.2)) { configuration.isExpanded.toggle() }
                } label: {
                    SlantIcon.chevronRight
                        .font(.system(size: 9, weight: .semibold))
                        .flipsForRightToLeftLayoutDirection(true)
                        .rotationEffect(.degrees(configuration.isExpanded ? 90 : 0))
                        .frame(width: Self.twisty, height: 26)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(configuration.isExpanded ? "Collapse \(name)" : "Expand \(name)")
                configuration.label
            }
            if configuration.isExpanded {
                configuration.content.padding(.leading, 12)
            }
        }
    }
}

#Preview {
    TUTNCard("File browser") { FileBrowser() }
        .padding()
        .frame(width: 420)
        .background(TUTNTheme.sage.background)
}
