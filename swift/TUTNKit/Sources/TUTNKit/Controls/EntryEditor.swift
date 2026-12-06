import SwiftUI

/// An "Edit post" form, twin of the web `EntryEditor` recipe (Slant's Fields,
/// `Repeater`, `DateTimePicker`, `ErrorSummary` and `SaveStatus`): a title, a
/// slug that follows it until you edit it, the body in a `TextEditor`, up to
/// four links you add, move and remove, and when to publish, now or at a time
/// from a `DatePicker`. Every edit autosaves: unsaved, then saving 800 ms after
/// the last one, then saved; Work offline holds the saves until it is off again
/// or Retry is pressed. Publish checks the form: a section at the top lists each
/// problem, and each row moves focus to its field. The save status and the two
/// buttons sit in a bar under the form through `safeAreaInset(edge: .bottom)`.
public struct EntryEditor: View {
    private enum Focus: Hashable { case title, slug, body, label(Int), link(Int), at }

    private enum Mode: String, CaseIterable, Identifiable {
        case now = "Now", schedule = "Schedule"
        var id: Self { self }
    }

    private struct Link: Identifiable, Equatable {
        let id: Int
        var label = ""
        var url = ""
    }

    private struct Problem: Identifiable {
        let field: Focus
        let message: String
        var id: Focus { field }
    }

    /// Everything an edit can change; any change to it autosaves. `slug` is nil
    /// while it follows the title, and your own text once you have typed in it.
    private struct Draft: Equatable {
        var title = ""
        var slug: String?
        var body = ""
        var links: [Link] = []
        var mode = Mode.now
        var at: Date?
    }

    /// The save on its way: `task(id:)` cancels it when a newer one replaces it.
    private struct SaveTicket: Equatable {
        enum Kind: Equatable { case none, autosave, now }
        var number = 0
        var kind = Kind.none
    }

    private static let maxLinks = 4
    private static let summaryID = "problems"

    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @FocusState private var focus: Focus?
    @AccessibilityFocusState private var summaryFocused: Bool
    @State private var draft = Draft()
    @State private var nextLink = 0
    @State private var checked = false
    @State private var summary: [Problem] = []
    @State private var note = ""
    @State private var saveState = EntrySaveState.saved
    // The draft was last saved a few minutes before the editor opened.
    @State private var savedAt = Date.now.addingTimeInterval(-4 * 60)
    @State private var offline = false
    @State private var ticket = SaveTicket()

    public init() {}

    public var body: some View {
        ScrollViewReader { proxy in
            Form {
                if !summary.isEmpty { problems(proxy) }
                fields
                links
                publishing
            }
            .formStyle(.grouped)
            .scrollContentBackground(.hidden)
            .background(theme.surface)
            .safeAreaInset(edge: .bottom, spacing: 0) { bar(proxy) }
        }
        .frame(height: 560)
        .tint(theme.accent)
        .onChange(of: draft) { edited() }
        .onChange(of: offline) {
            // Back online, the held save goes through.
            if !offline && saveState == .offline { request(.now) }
        }
        .onChange(of: saveState) { old, new in
            if (new == .saved && old == .saving) || new == .offline { announce(new.label) }
        }
        .task(id: ticket) { await run(ticket) }
    }

    // MARK: The form

    @ViewBuilder private var fields: some View {
        let errors = self.errors
        Section {
            TextField("Title", text: $draft.title)
                .labelsHidden()
                .font(.system(size: 14))
                .focused($focus, equals: .title)
                .accessibilityHint(errors[.title] ?? "")
                .id(Focus.title)
        } header: { header("Title", required: true) } footer: { footer(error: errors[.title]) }
        .listRowBackground(theme.background)
        Section {
            TextField("Slug", text: Binding(get: { slug }, set: { draft.slug = $0 }), prompt: Text("my-first-post"))
                .labelsHidden()
                .font(.system(size: 13, design: .monospaced))
                .autocorrectionDisabled()
            #if os(iOS)
                .textInputAutocapitalization(.never)
            #endif
                .focused($focus, equals: .slug)
                .accessibilityHint(hint(errors[.slug], "Follows the title until you edit it."))
                .id(Focus.slug)
        } header: { header("Slug", required: true) } footer: {
            footer("Follows the title until you edit it.", error: errors[.slug])
        }
        .listRowBackground(theme.background)
        Section {
            TextEditor(text: $draft.body)
                .font(.system(size: 14))
                .scrollContentBackground(.hidden)
                .frame(minHeight: 110)
                .focused($focus, equals: .body)
                .accessibilityLabel("Body")
                .accessibilityHint(errors[.body] ?? "")
                .id(Focus.body)
        } header: { header("Body", required: true) } footer: { footer(error: errors[.body]) }
        .listRowBackground(theme.background)
    }

    /// The links, as the web Repeater draws them: each row a label and a URL,
    /// with Move up, Move down and Remove; Add link after them, up to four.
    private var links: some View {
        Section {
            if draft.links.isEmpty {
                Text("No links yet.").font(.system(size: 13)).foregroundStyle(theme.muted)
            }
            ForEach($draft.links) { $link in
                let index = draft.links.firstIndex { $0.id == link.id } ?? 0
                linkRow($link, index: index)
            }
            .onMove { draft.links.move(fromOffsets: $0, toOffset: $1) }
            .onDelete(perform: remove)
            Button(action: add) {
                Label { Text("Add link") } icon: { SlantIcon.plus.upright }
                    .font(.system(size: 13, weight: .medium))
            }
            .buttonStyle(.borderless)
            .disabled(draft.links.count >= Self.maxLinks)
            .accessibilityHint(draft.links.count >= Self.maxLinks ? "At most \(Self.maxLinks)" : "")
        } header: { header("Links") } footer: { footer("Up to four, in the order they show under the post.") }
        .listRowBackground(theme.background)
    }

    private func linkRow(_ link: Binding<Link>, index: Int) -> some View {
        let id = link.wrappedValue.id
        let name = Self.name(link.wrappedValue, index)
        let error = errors[.link(id)]
        let last = index == draft.links.count - 1
        return VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 4) {
                TextField("Label \(index + 1)", text: link.label, prompt: Text("Label"))
                    .labelsHidden()
                    .font(.system(size: 14))
                    .focused($focus, equals: .label(id))
                rowButton(.arrowUp, "Move \(name) up", disabled: index == 0) { move(index, to: index - 1) }
                rowButton(.arrowDown, "Move \(name) down", disabled: last) { move(index, to: index + 1) }
                rowButton(.trash, "Remove \(name)") { remove(IndexSet(integer: index)) }
            }
            TextField("URL \(index + 1)", text: link.url, prompt: Text("https://"))
                .labelsHidden()
                .font(.system(size: 14))
                .autocorrectionDisabled()
            #if os(iOS)
                .textInputAutocapitalization(.never)
                .keyboardType(.URL)
            #endif
                .focused($focus, equals: .link(id))
                .accessibilityHint(error ?? "")
            if let error { EntryErrorLine(text: error).accessibilityHidden(true) }
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(name)
        .id(Focus.link(id))
    }

    /// A small icon button at a link row's end. One at its end of the list
    /// can't be pressed, and says so by its state.
    private func rowButton(_ icon: SlantIcon, _ label: String, disabled: Bool = false, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            icon.upright
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(theme.muted)
                .frame(width: 26, height: 26)
                .contentShape(Rectangle())
        }
        .buttonStyle(.borderless)
        .disabled(disabled)
        .help(label)
        .accessibilityLabel(label)
    }

    @ViewBuilder private var publishing: some View {
        let errors = self.errors
        Section {
            Picker("Publish", selection: $draft.mode) {
                ForEach(Mode.allCases) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            if draft.mode == .schedule { schedule(error: errors[.at]) }
        } header: { header("Publish") } footer: {
            if draft.mode == .schedule { footer("Time zone: \(TimeZone.current.identifier)", error: errors[.at]) }
        }
        .listRowBackground(theme.background)
    }

    /// The schedule: a button until a time is chosen (it suggests tomorrow at
    /// 9:00), then a compact `DatePicker` from now on, with a clear button.
    @ViewBuilder private func schedule(error: String?) -> some View {
        if let at = draft.at {
            HStack(spacing: 4) {
                DatePicker("Publish on", selection: Binding(get: { draft.at ?? at }, set: { draft.at = $0 }),
                           in: Date.now..., displayedComponents: [.date, .hourAndMinute])
                    .datePickerStyle(.compact)
                    .font(.system(size: 13))
                    .focused($focus, equals: .at)
                    .accessibilityHint(error ?? "")
                Button {
                    draft.at = nil
                    focus = .at
                } label: {
                    SlantIcon.x.upright.font(.system(size: 11, weight: .semibold)).foregroundStyle(theme.muted)
                        .frame(width: 22, height: 22).contentShape(Rectangle())
                }
                .buttonStyle(.borderless)
                .accessibilityLabel("Clear the publish time")
            }
            .id(Focus.at)
        } else {
            Button {
                draft.at = Self.tomorrowAtNine()
                focus = .at
            } label: {
                HStack(spacing: 8) {
                    Text("Choose a date and time").foregroundStyle(theme.muted)
                    Spacer(minLength: 8)
                    SlantIcon.calendar.font(.system(size: 12)).foregroundStyle(theme.muted)
                }
                .font(.system(size: 14))
                .contentShape(Rectangle())
            }
            .buttonStyle(.borderless)
            .focused($focus, equals: .at)
            .accessibilityLabel("Publish on")
            .accessibilityValue("None")
            .accessibilityHint(error ?? "")
            .id(Focus.at)
        }
    }

    /// The error summary: a heading and a row per problem, each moving focus to
    /// its field. VoiceOver lands on the heading after a failed Publish.
    private func problems(_ proxy: ScrollViewProxy) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return Section {
            VStack(alignment: .leading, spacing: 8) {
                HStack(spacing: 8) {
                    SlantedPixel(size: 8, color: theme.danger)
                    Text(summary.count == 1 ? "There is a problem" : "There are \(summary.count) problems")
                        .font(.system(size: 14, weight: .semibold))
                }
                .accessibilityElement(children: .combine)
                .accessibilityAddTraits(.isHeader)
                .accessibilityFocused($summaryFocused)
                ForEach(summary) { problem in
                    Button { go(to: problem.field, proxy) } label: {
                        Text(problem.message)
                            .font(.system(size: 13))
                            .underline()
                            .multilineTextAlignment(.leading)
                            .foregroundStyle(theme.text)
                    }
                    .buttonStyle(.borderless)
                    .accessibilityHint("Moves to the field")
                }
            }
            .padding(.vertical, 4)
            .id(Self.summaryID)
        }
        .listRowBackground(shape.fill(theme.dangerSoft).overlay(shape.strokeBorder(theme.danger)))
    }

    /// The field's name over it, with the required mark. Hidden from VoiceOver,
    /// which reads the control's own name.
    private func header(_ label: String, required: Bool = false) -> some View {
        HStack(spacing: 3) {
            Text(label)
            if required { Text("*").foregroundStyle(theme.danger) }
        }
        .font(.system(size: 13, weight: .medium))
        .foregroundStyle(theme.text)
        .textCase(nil)
        .accessibilityHidden(true)
    }

    /// The description under a field and, while it fails, the error. Hidden
    /// from VoiceOver, which reads them as the control's hint.
    @ViewBuilder private func footer(_ description: String? = nil, error: String? = nil) -> some View {
        if description != nil || error != nil {
            VStack(alignment: .leading, spacing: 4) {
                if let description { Text(description).foregroundStyle(theme.muted) }
                if let error { EntryErrorLine(text: error) }
            }
            .font(.system(size: 12))
            .accessibilityHidden(true)
        }
    }

    /// What VoiceOver reads after a field's name: its error first, then its description.
    private func hint(_ error: String?, _ description: String) -> String {
        error.map { "\($0) \(description)" } ?? description
    }

    // MARK: The bar

    /// The save status and Work offline at the start, Save draft and Publish
    /// at the end, stacked when the bar is too narrow for one row; the
    /// outcome of Publish under them.
    private func bar(_ proxy: ScrollViewProxy) -> some View {
        let state = HStack(spacing: 12) {
            EntrySaveStatus(state: saveState, savedAt: savedAt) { request(.now) }
            Toggle("Work offline", isOn: $offline)
                .toggleStyle(.switch)
                .controlSize(.mini)
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
                .fixedSize()
        }
        let actions = HStack(spacing: 8) {
            Button("Save draft", action: saveDraft).buttonStyle(.tutnSecondary)
            Button("Publish") { publish(proxy) }.buttonStyle(.tutnPrimary)
        }
        return VStack(alignment: .leading, spacing: 8) {
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 12) {
                    state
                    Spacer(minLength: 8)
                    actions
                }
                VStack(alignment: .leading, spacing: 8) {
                    state
                    actions
                }
            }
            if !note.isEmpty {
                Text(note)
                    .font(.system(size: 12))
                    .foregroundStyle(theme.muted)
                    .accessibilityAddTraits(.updatesFrequently)
            }
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 10)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(theme.surface)
        .overlay(alignment: .top) { Rectangle().fill(theme.line).frame(height: 1) }
    }

    // MARK: Checks

    private var slug: String { draft.slug ?? Self.slugify(draft.title) }

    /// Each field's error, after a failed Publish; then they follow every edit.
    private var errors: [Focus: String] {
        guard checked else { return [:] }
        return Dictionary(uniqueKeysWithValues: problems(now: .now).map { ($0.field, $0.message) })
    }

    /// What fails, in the order the form shows it.
    private func problems(now: Date) -> [Problem] {
        var found: [Problem] = []
        if draft.title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            found.append(Problem(field: .title, message: "Enter a title."))
        }
        if slug.isEmpty {
            found.append(Problem(field: .slug, message: "Enter a slug, like my-first-post."))
        } else if slug.wholeMatch(of: /[a-z0-9]+(?:-[a-z0-9]+)*/) == nil {
            found.append(Problem(field: .slug, message: "Use lowercase letters, numbers and single hyphens in the slug, like my-first-post."))
        }
        if draft.body.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            found.append(Problem(field: .body, message: "Write the body of the post."))
        }
        for (index, link) in draft.links.enumerated() where !Self.isWebAddress(link.url) {
            found.append(Problem(field: .link(link.id), message: "Enter a URL for \(Self.name(link, index)) that starts with https://."))
        }
        if draft.mode == .schedule {
            if let at = draft.at {
                if at <= now { found.append(Problem(field: .at, message: "Choose a time in the future.")) }
            } else {
                found.append(Problem(field: .at, message: "Choose a date and a time to publish on."))
            }
        }
        return found
    }

    // MARK: Actions

    private func publish(_ proxy: ScrollViewProxy) {
        let now = Date.now
        let found = problems(now: now)
        summary = found
        if !found.isEmpty {
            checked = true
            note = ""
            withAnimation(motion) { proxy.scrollTo(Self.summaryID, anchor: .top) }
            focus = nil
            summaryFocused = true
            return
        }
        checked = false
        if offline {
            note = "You’re offline. Publish again once you’re back online."
        } else {
            request(.none)
            saveState = .saved
            savedAt = now
            if draft.mode == .schedule, let at = draft.at {
                note = "Scheduled for \(Self.when(at)) (\(TimeZone.current.identifier))."
            } else {
                note = "Published."
            }
        }
        announce(note)
    }

    /// A summary row's field: scrolled to the middle, then focused.
    private func go(to field: Focus, _ proxy: ScrollViewProxy) {
        withAnimation(motion) { proxy.scrollTo(field, anchor: .center) }
        focus = field
    }

    private func edited() {
        note = ""
        if offline {
            request(.none)
            saveState = .offline
        } else {
            saveState = .unsaved
            request(.autosave)
        }
    }

    private func saveDraft() {
        note = ""
        request(.now)
    }

    private func request(_ kind: SaveTicket.Kind) {
        ticket = SaveTicket(number: ticket.number + 1, kind: kind)
    }

    /// An autosave waits 800 ms after the last edit, and holds while offline; a
    /// save takes 600 ms, and fails while offline.
    private func run(_ ticket: SaveTicket) async {
        do {
            switch ticket.kind {
            case .none:
                return
            case .autosave:
                try await Task.sleep(for: .milliseconds(800))
                if offline {
                    saveState = .offline
                    return
                }
            case .now:
                break
            }
            saveState = .saving
            try await Task.sleep(for: .milliseconds(600))
            if offline {
                saveState = .offline
            } else {
                saveState = .saved
                savedAt = .now
            }
        } catch {
            // A newer edit or save took over, or the editor went away.
        }
    }

    private func add() {
        guard draft.links.count < Self.maxLinks else { return }
        let link = Link(id: nextLink)
        nextLink += 1
        draft.links.append(link)
        announce("\(Self.name(link, draft.links.count - 1)) added")
        focus = .label(link.id)
    }

    /// Removes rows, and moves focus to the row that took the first one's
    /// place, or the one before it.
    private func remove(_ offsets: IndexSet) {
        guard let first = offsets.first else { return }
        let name = Self.name(draft.links[first], first)
        draft.links.remove(atOffsets: offsets)
        announce("\(name) removed")
        let next = min(first, draft.links.count - 1)
        focus = draft.links.indices.contains(next) ? .label(draft.links[next].id) : nil
    }

    private func move(_ index: Int, to target: Int) {
        guard draft.links.indices.contains(target) else { return }
        draft.links.swapAt(index, target)
        announce("\(Self.name(draft.links[target], target)), moved to \(target + 1) of \(draft.links.count)")
    }

    private func announce(_ text: String) {
        AccessibilityNotification.Announcement(text).post()
    }

    private var motion: Animation? { reduceMotion ? nil : .easeInOut(duration: 0.25) }

    // MARK: Text

    /// A link's name: its label, else its place ("Link 2").
    private static func name(_ link: Link, _ index: Int) -> String {
        let label = link.label.trimmingCharacters(in: .whitespaces)
        return label.isEmpty ? "Link \(index + 1)" : label
    }

    /// "Hello, Wörld!" reads as hello-world.
    private static func slugify(_ text: String) -> String {
        let folded = text.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "en_US"))
        var slug = ""
        var gap = false
        for scalar in folded.lowercased().unicodeScalars {
            if scalar.isASCII && CharacterSet.alphanumerics.contains(scalar) {
                if gap && !slug.isEmpty { slug.append("-") }
                slug.unicodeScalars.append(scalar)
                gap = false
            } else {
                gap = true
            }
        }
        return slug
    }

    /// An http or https address with a dotted host.
    private static func isWebAddress(_ text: String) -> Bool {
        text.trimmingCharacters(in: .whitespaces).wholeMatch(of: /https?:\/\/[^\s\/?#]+\.[^\s\/?#]+(?:[\/?#]\S*)?/.ignoresCase()) != nil
    }

    /// "Tuesday, November 3 at 9:00 AM", with the year when it isn't this one.
    private static func when(_ date: Date) -> String {
        let style = Date.FormatStyle.dateTime.weekday(.wide).month(.wide).day()
        let day = date.formatted(Calendar.current.isDate(date, equalTo: .now, toGranularity: .year) ? style : style.year())
        return "\(day) at \(date.formatted(date: .omitted, time: .shortened))"
    }

    private static func tomorrowAtNine() -> Date {
        let calendar = Calendar.current
        let tomorrow = calendar.date(byAdding: .day, value: 1, to: .now) ?? .now
        return calendar.date(bySettingHour: 9, minute: 0, second: 0, of: tomorrow) ?? tomorrow
    }
}

/// Where the saves stand, as Slant's `SaveStatus` says it.
private enum EntrySaveState: CaseIterable {
    case saved, saving, unsaved, offline

    var label: String {
        switch self {
        case .saved: "Saved"
        case .saving: "Saving…"
        case .unsaved: "Unsaved changes"
        case .offline: "Offline"
        }
    }
}

/// The save status: a mark, the state's line, when it last saved, and Retry
/// while offline. Every state's line is stacked in one cell and Retry keeps
/// its room, so a change of state never moves the bar.
private struct EntrySaveStatus: View {
    @Environment(\.tutnTheme) private var theme
    var state: EntrySaveState
    var savedAt: Date
    var retry: () -> Void

    var body: some View {
        HStack(spacing: 6) {
            mark.frame(width: 16, height: 16).accessibilityHidden(true)
            ZStack(alignment: .leading) {
                ForEach(EntrySaveState.allCases, id: \.self) { each in
                    Text(each.label)
                        .opacity(each == state ? 1 : 0)
                        .accessibilityHidden(each != state)
                }
            }
            Text("·").foregroundStyle(theme.muted).accessibilityHidden(true)
            TimelineView(.everyMinute) { _ in
                Text(savedAt.formatted(.relative(presentation: .named)))
            }
            .foregroundStyle(theme.muted)
            Button("Retry", action: retry)
                .buttonStyle(.tutnGhost)
                .opacity(state == .offline ? 1 : 0)
                .disabled(state != .offline)
                .accessibilityHidden(state != .offline)
        }
        .font(.system(size: 13))
        .lineLimit(1)
        .fixedSize()
    }

    @ViewBuilder private var mark: some View {
        switch state {
        case .saved: SlantIcon.check.font(.system(size: 12, weight: .semibold)).foregroundStyle(theme.success)
        case .saving: ProgressView().controlSize(.mini).tint(theme.muted)
        case .unsaved: SlantedPixel(size: 8, color: theme.accent)
        case .offline: SlantIcon.triangleAlert.font(.system(size: 12, weight: .semibold)).foregroundStyle(theme.warning)
        }
    }
}

/// A field's error: a slanted danger pixel and the message.
private struct EntryErrorLine: View {
    @Environment(\.tutnTheme) private var theme
    var text: String

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 6) {
            SlantedPixel(size: 6, color: theme.danger).alignmentGuide(.firstTextBaseline) { $0[.bottom] }
            Text(text)
        }
        .font(.system(size: 12))
        .foregroundStyle(theme.danger)
    }
}

#Preview {
    TUTNCard("Entry editor") { EntryEditor() }
        .frame(width: 420)
        .padding()
        .background(TUTNTheme.sage.background)
}
