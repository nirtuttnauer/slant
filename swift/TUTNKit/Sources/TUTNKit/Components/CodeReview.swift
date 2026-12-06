import SwiftUI

/// One review round over a four-file change. The changed files list each
/// path with its added and removed totals, its drafts and a viewed mark, and
/// a bar counts the files viewed; choosing one shows its diff, unified or
/// split, three unchanged lines kept around each change and the rest folded.
/// Viewed marks the open file and leaves you on it. Each line's gutter button
/// (or VoiceOver's Comment action) opens a comment box under the line: Escape
/// cancels, ⌘Return adds, and focus goes back to the line's button. Added
/// comments wait under their line as drafts, with Delete, and their count
/// rides on Send round, which asks first, turns them into sent comments and
/// opens the next round. Every change is announced to VoiceOver.
/// Twin of the web recipe `CodeReview.tsx`, built on Slant's `DiffView` there;
/// here the standard library's `difference(from:)` makes the line diff, a
/// shortest one like DiffView's, so the totals match. Code is not highlighted.
public struct CodeReview: View {
    struct ChangedFile: Identifiable {
        let path: String
        let before: String
        let after: String
        var id: String { path }
        var name: String { path.split(separator: "/").last.map(String.init) ?? path }
        var directory: String { path.split(separator: "/").dropLast().joined(separator: "/") }
    }

    /// A line as a review names it: its number on the new side, or on the old
    /// side for a removed line. It stays the same in both layouts and whatever is folded.
    struct Place: Hashable {
        let file: String
        let line: Int
        let removed: Bool
        var spoken: String { "\(removed ? "removed line" : "line") \(line)" }
    }

    struct Comment: Identifiable, Equatable {
        let id: Int
        let place: Place
        let text: String
        /// The round it went out in; nil while it is a draft.
        var round: Int?
    }

    struct DiffRow {
        enum Kind { case context, add, remove }
        let kind: Kind
        let text: String
        let old: Int?
        let new: Int?
    }

    /// What the diff shows, top to bottom: an unchanged line, a run of changed
    /// lines (a stop for previous and next change), or a fold of unchanged ones.
    struct Unit: Identifiable {
        enum Kind {
            case line(Int)
            case block(Int, [Int])
            case fold(Int, Int)
        }
        let kind: Kind
        var id: String {
            switch kind {
            case .line(let index): "l\(index)"
            case .block(_, let indexes): "b\(indexes.first ?? 0)"
            case .fold(let start, _): "f\(start)"
            }
        }
    }

    enum Layout: String, CaseIterable, Identifiable {
        case unified = "Unified", split = "Split"
        var id: Self { self }
    }

    enum Focus: Hashable {
        case composer
        case line(Place)
    }

    static let context = 3

    // MARK: The change set: retries get a cap and jitter, the run's status
    // says when it is retrying, and the docs catch up. The same four files as
    // the web recipe.

    static let files = [
        ChangedFile(path: "src/agent/retry.ts", before: """
        import { sleep } from './sleep'

        export type RetryOptions = {
          attempts?: number
          delay?: number
        }

        // Runs the task until it succeeds, waiting longer after each failure.
        export async function retry<T>(task: () => Promise<T>, options: RetryOptions = {}) {
          const { attempts = 3, delay = 500 } = options
          for (let attempt = 1; ; attempt++) {
            try {
              return await task()
            } catch (error) {
              if (attempt >= attempts) throw error
              await sleep(delay * 2 ** attempt)
            }
          }
        }

        """, after: """
        import { sleep } from './sleep'

        export type RetryOptions = {
          attempts?: number
          delay?: number
          /** The longest wait between two attempts, in milliseconds. */
          maxDelay?: number
          onRetry?: (attempt: number, error: unknown) => void
        }

        // Runs the task until it succeeds, waiting longer after each failure,
        // up to maxDelay, with some jitter so parallel runs spread out.
        export async function retry<T>(task: () => Promise<T>, options: RetryOptions = {}) {
          const { attempts = 3, delay = 500, maxDelay = 30_000, onRetry } = options
          for (let attempt = 1; ; attempt++) {
            try {
              return await task()
            } catch (error) {
              if (attempt >= attempts) throw error
              onRetry?.(attempt, error)
              const wait = Math.min(maxDelay, delay * 2 ** (attempt - 1))
              await sleep(wait / 2 + Math.random() * (wait / 2))
            }
          }
        }

        """),
        ChangedFile(path: "src/components/RunStatus.tsx", before: """
        import { Badge } from '@tutn/slant'
        import type { Run } from '../agent/types'

        export function RunStatus({ run }: { run: Run }) {
          if (run.state === 'failed') return <Badge tone="danger">Failed</Badge>
          if (run.state === 'done') return <Badge tone="success">Done</Badge>
          return <Badge tone="accent">Running</Badge>
        }

        """, after: """
        import { Badge } from '@tutn/slant'
        import type { Run } from '../agent/types'

        export function RunStatus({ run }: { run: Run }) {
          if (run.state === 'failed') return <Badge tone="danger">Failed</Badge>
          if (run.state === 'done') return <Badge tone="success">Done</Badge>
          if (run.retries > 0) {
            return <Badge tone="warning" className="run-status-retrying">
              Retrying ({run.retries} of {run.maxRetries})
            </Badge>
          }
          return <Badge tone="accent">Running</Badge>
        }

        """),
        ChangedFile(path: "src/styles/run-status.css", before: """
        .run-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        """, after: """
        .run-status {
          display: inline-flex;
          align-items: center;
          gap: var(--space-2);
        }

        .run-status-retrying {
          animation: run-status-pulse 1.6s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .run-status-retrying { animation: none; }
        }

        @keyframes run-status-pulse {
          50% { opacity: 0.6; }
        }

        """),
        ChangedFile(path: "docs/agents.md", before: """
        # Agent runs

        Each run executes its steps in order and stops at the first failure.

        ## Failures

        A failed step is retried three times, waiting 1, 2 and 4 seconds.

        """, after: """
        # Agent runs

        Each run executes its steps in order and stops at the first failure.

        ## Failures

        A failed step is tried up to three times. The wait doubles after each
        failure, from half a second up to 30 seconds, with some jitter so parallel
        runs don't retry in step. Meanwhile the run's status reads "Retrying (1 of 2)".

        Set `maxDelay` to change the cap.

        """),
    ]

    /// The first frame: round 1's comment on the retry wait, which this round
    /// answers, one draft under the line after it, and the stylesheet viewed.
    static let seed = [
        Comment(id: 1, place: Place(file: "src/agent/retry.ts", line: 21, removed: false),
                text: "The wait doubles with no limit: by the sixth failure it is past 30 seconds. Cap it, and spread parallel runs out.", round: 1),
        Comment(id: 2, place: Place(file: "src/agent/retry.ts", line: 22, removed: false),
                text: "Math.random() here makes the retry tests flaky. Could random come in through the options, defaulting to Math.random?", round: nil),
    ]

    /// Each file's lines, diffed once.
    static let diffs: [String: [DiffRow]] = Dictionary(uniqueKeysWithValues: files.map { ($0.path, diff($0.before, $0.after)) })

    @Environment(\.tutnTheme) private var theme
    @State private var current = CodeReview.files[0].path
    @State private var reviewed: Set<String> = ["src/styles/run-status.css"]
    @State private var comments = CodeReview.seed
    @State private var composing: Place?
    @State private var draft = ""
    @State private var round = 2
    @State private var layout = Layout.unified
    @State private var confirming = false
    @State private var note = ""
    @State private var nextID = CodeReview.seed.count + 1
    /// The folds opened in each file, by the lines they showed.
    @State private var opened: [String: Set<Int>] = [:]
    @State private var currentChange: Int?
    @FocusState private var focus: Focus?

    public init() {}

    private var file: ChangedFile { Self.files.first { $0.path == current } ?? Self.files[0] }
    private var drafts: [Comment] { comments.filter { $0.round == nil } }
    private var allViewed: Bool { reviewed.count == Self.files.count }
    private var canSend: Bool { !drafts.isEmpty || allViewed }
    private var reason: String { "Add a comment, or mark every file viewed, to send this round." }

    public var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            header
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .top, spacing: 12) {
                    fileList.frame(width: 210)
                    diffPanel
                }
                .frame(minWidth: 620)
                VStack(alignment: .leading, spacing: 12) {
                    fileList
                    diffPanel
                }
            }
            footer
            Text(note)
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
                .frame(minHeight: 16, alignment: .topLeading)
        }
        .confirmationDialog(dialogTitle, isPresented: $confirming, titleVisibility: .visible) {
            Button("Send", action: send)
            Button("Cancel", role: .cancel) {}
        } message: {
            Text(dialogMessage)
        }
    }

    // MARK: The header and the files

    private var header: some View {
        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Cap agent retries").font(.system(size: 14, weight: .semibold))
                Text("\(Self.count(Self.files.count, "changed file")) · \(Self.count(comments.count - drafts.count, "sent comment"))")
                    .font(.system(size: 12))
                    .foregroundStyle(theme.muted)
            }
            Spacer(minLength: 8)
            TUTNBadge("Round \(round)", tone: .accent)
        }
        .padding(.bottom, 10)
        .overlay(alignment: .bottom) { Rectangle().fill(theme.line).frame(height: 1) }
    }

    private var fileList: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 8) {
                Text("CHANGED FILES")
                    .font(.system(size: 10, weight: .medium, design: .monospaced))
                    .tracking(0.9)
                    .foregroundStyle(theme.muted)
                    .accessibilityAddTraits(.isHeader)
                    .accessibilityLabel("Changed files")
                Spacer(minLength: 4)
                Text("\(reviewed.count) of \(Self.files.count) reviewed")
                    .font(.system(size: 11, design: .monospaced))
                    .foregroundStyle(theme.muted)
            }
            ProgressView(value: Double(reviewed.count), total: Double(Self.files.count))
                .tint(allViewed ? theme.success : theme.accent)
                .accessibilityLabel("Files reviewed")
                .accessibilityValue("\(reviewed.count) of \(Self.files.count) files")
            VStack(spacing: 2) {
                ForEach(Self.files) { fileRow($0) }
            }
        }
    }

    private func fileRow(_ item: ChangedFile) -> some View {
        let totals = Self.totals(item.path)
        let isCurrent = item.path == current
        let viewed = reviewed.contains(item.path)
        let notes = drafts.filter { $0.place.file == item.path }.count
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        var label = "\(item.name), \(item.directory), \(totals.added) added, \(totals.removed) removed"
        if notes > 0 { label += ", \(Self.count(notes, "draft comment"))" }
        if viewed { label += ", reviewed" }
        return Button { select(item.path) } label: {
            HStack(spacing: 7) {
                ZStack {
                    RoundedRectangle(cornerRadius: 3, style: .continuous)
                        .fill(viewed ? theme.accent : .clear)
                        .overlay(RoundedRectangle(cornerRadius: 3, style: .continuous).strokeBorder(viewed ? theme.accent : theme.lineStrong))
                        .transformEffect(tutnSlant(width: 14))
                    if viewed { SlantIcon.check.upright.font(.system(size: 7, weight: .heavy)).foregroundStyle(theme.accentText) }
                }
                .frame(width: 14, height: 14)
                Text(item.name).font(.system(size: 12, weight: .medium, design: .monospaced)).lineLimit(1)
                Text(item.directory).font(.system(size: 11)).foregroundStyle(theme.muted).lineLimit(1).truncationMode(.head)
                Spacer(minLength: 4)
                if notes > 0 {
                    HStack(spacing: 2) {
                        SlantIcon.message.font(.system(size: 9)).foregroundStyle(theme.accent)
                        Text("\(notes)")
                    }
                    .font(.system(size: 11, design: .monospaced))
                }
                Text("+\(totals.added)").foregroundStyle(theme.success)
                Text("−\(totals.removed)").foregroundStyle(theme.danger)
            }
            .font(.system(size: 11, design: .monospaced))
            .foregroundStyle(theme.text)
            .padding(.horizontal, 8)
            .frame(maxWidth: .infinity, minHeight: 32, alignment: .leading)
            .background(isCurrent ? theme.accentSoft : .clear, in: shape)
            .overlay(alignment: .leading) {
                if isCurrent { Rectangle().fill(theme.accent).frame(width: 2).padding(.vertical, 6) }
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
        .accessibilityAddTraits(isCurrent ? .isSelected : [])
        .accessibilityAction(named: viewed ? "Mark not viewed" : "Mark viewed") { setViewed(item.path, !viewed) }
    }

    // MARK: The diff

    private var diffPanel: some View {
        let shape = RoundedRectangle(cornerRadius: theme.radius, style: .continuous)
        let rows = Self.diffs[file.path] ?? []
        let shown = units(for: file, rows: rows)
        let blocks = Self.blockIDs(shown)
        return VStack(spacing: 0) {
            diffBar(blockCount: blocks.count)
            Rectangle().fill(theme.line).frame(height: 1)
            ScrollViewReader { proxy in
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 0) {
                        ForEach(shown) { unit in unitView(unit, rows: rows).id(unit.id) }
                    }
                }
                .frame(height: 300)
                .environment(\.layoutDirection, .leftToRight)
                .onChange(of: currentChange) { _, change in
                    guard let change, blocks.indices.contains(change) else { return }
                    withAnimation(.snappy(duration: 0.2)) { proxy.scrollTo(blocks[change], anchor: .top) }
                }
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(file.path)
        }
        .background(theme.background, in: shape)
        .clipShape(shape)
        .overlay(shape.strokeBorder(theme.line))
    }

    private func diffBar(blockCount: Int) -> some View {
        let totals = Self.totals(file.path)
        return HStack(spacing: 8) {
            Text(file.path).font(.system(size: 11.5, design: .monospaced)).lineLimit(1).truncationMode(.head)
            HStack(spacing: 6) {
                Text("+\(totals.added)").foregroundStyle(theme.success)
                Text("−\(totals.removed)").foregroundStyle(theme.danger)
            }
            .font(.system(size: 11, design: .monospaced))
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("\(Self.count(totals.added, "line")) added, \(totals.removed) removed")
            Spacer(minLength: 6)
            viewedBox
            changeButton(.chevronUp, label: "Previous change", disabled: (currentChange ?? -1) <= 0) { move(-1, of: blockCount) }
            changeButton(.chevronDown, label: "Next change", disabled: (currentChange ?? -1) >= blockCount - 1) { move(1, of: blockCount) }
            Picker("Layout", selection: $layout) {
                ForEach(Layout.allCases) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            .fixedSize()
            .accessibilityLabel("Layout")
        }
        .padding(.horizontal, 10)
        .frame(minHeight: 38)
    }

    private var viewedBox: some View {
        let viewed = reviewed.contains(file.path)
        let shape = RoundedRectangle(cornerRadius: 3, style: .continuous)
        return Button { setViewed(file.path, !viewed) } label: {
            HStack(spacing: 6) {
                ZStack {
                    shape.fill(viewed ? theme.accent : .clear)
                    shape.strokeBorder(viewed ? theme.accent : theme.lineStrong)
                    if viewed { SlantIcon.check.upright.font(.system(size: 7, weight: .heavy)).foregroundStyle(theme.accentText) }
                }
                .frame(width: 13, height: 13)
                Text("Viewed")
            }
            .font(.system(size: 12, weight: .medium))
            .foregroundStyle(theme.text)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Viewed")
        .accessibilityValue(viewed ? "checked" : "unchecked")
        .accessibilityAddTraits(.isToggle)
    }

    private func changeButton(_ icon: SlantIcon, label: String, disabled: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            icon.font(.system(size: 10, weight: .semibold))
                .foregroundStyle(theme.muted)
                .frame(width: 24, height: 24)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(disabled)
        .opacity(disabled ? 0.5 : 1)
        .accessibilityLabel(label)
        .help(label)
    }

    @ViewBuilder private func unitView(_ unit: Unit, rows: [DiffRow]) -> some View {
        switch unit.kind {
        case .line(let index):
            lineView(index, rows: rows)
        case .block(let number, let indexes):
            VStack(alignment: .leading, spacing: 0) {
                if layout == .split {
                    let removed = indexes.filter { rows[$0].kind == .remove }
                    let added = indexes.filter { rows[$0].kind != .remove }
                    ForEach(0..<max(removed.count, added.count), id: \.self) { pair in
                        let left = pair < removed.count ? removed[pair] : nil
                        let right = pair < added.count ? added[pair] : nil
                        splitRow(left: left, right: right, rows: rows)
                        if let left { thread(place(rows[left])) }
                        if let right { thread(place(rows[right])) }
                    }
                } else {
                    ForEach(indexes, id: \.self) { index in
                        unifiedRow(rows[index])
                        thread(place(rows[index]))
                    }
                }
            }
            .overlay(alignment: .leading) {
                if currentChange == number { Rectangle().fill(theme.accent).frame(width: 3) }
            }
        case .fold(let start, let count):
            Button {
                withAnimation(.snappy(duration: 0.2)) { opened[file.path, default: []].formUnion(start..<(start + count)) }
                say("Showing \(Self.count(count, "unchanged line")).")
            } label: {
                Text("Show \(Self.count(count, "unchanged line"))")
                    .font(.system(size: 11))
                    .foregroundStyle(theme.muted)
                    .padding(.horizontal, 12)
                    .frame(maxWidth: .infinity, minHeight: 24, alignment: .leading)
                    .background(theme.surface)
                    .overlay(alignment: .top) { Rectangle().fill(theme.line).frame(height: 1) }
                    .overlay(alignment: .bottom) { Rectangle().fill(theme.line).frame(height: 1) }
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
        }
    }

    @ViewBuilder private func lineView(_ index: Int, rows: [DiffRow]) -> some View {
        if layout == .split {
            splitRow(left: index, right: index, rows: rows)
        } else {
            unifiedRow(rows[index])
        }
        thread(place(rows[index]))
    }

    /// The gutter (comment, old number, new number, sign), then the code.
    private func unifiedRow(_ row: DiffRow) -> some View {
        let spot = place(row)
        return HStack(alignment: .firstTextBaseline, spacing: 0) {
            commentButton(spot)
            number(row.old)
            number(row.new)
            Text(verbatim: sign(row.kind)).frame(width: 14)
            code(row.text)
        }
        .background(tint(row.kind))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(spoken(row))
        .accessibilityAction(named: "Comment") { compose(spot) }
    }

    /// The old side beside the new. An unchanged line shows on both, with its
    /// comment button on the new side only, so each line has one.
    private func splitRow(left: Int?, right: Int?, rows: [DiffRow]) -> some View {
        HStack(alignment: .top, spacing: 0) {
            splitSide(left.map { rows[$0] }, old: true)
            Rectangle().fill(theme.line).frame(width: 1)
            splitSide(right.map { rows[$0] }, old: false)
        }
        .fixedSize(horizontal: false, vertical: true)
    }

    @ViewBuilder private func splitSide(_ row: DiffRow?, old: Bool) -> some View {
        if let row {
            let spot = place(row)
            let owner = !(old && row.kind == .context)
            HStack(alignment: .firstTextBaseline, spacing: 0) {
                if owner { commentButton(spot) } else { Color.clear.frame(width: 22, height: 1) }
                number(old ? row.old : row.new)
                code(row.text)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .background(tint(row.kind))
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(spoken(row))
            .accessibilityHidden(!owner)
            .accessibilityAction(named: "Comment") { compose(spot) }
        } else {
            theme.surface.frame(maxWidth: .infinity, maxHeight: .infinity).accessibilityHidden(true)
        }
    }

    private func commentButton(_ spot: Place) -> some View {
        Button { compose(spot) } label: {
            SlantIcon.message
                .font(.system(size: 9))
                .foregroundStyle(theme.muted)
                .frame(width: 22, height: 18)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .focused($focus, equals: .line(spot))
        .help("Comment on \(spot.spoken)")
    }

    private func number(_ value: Int?) -> some View {
        Text(verbatim: value.map(String.init) ?? "")
            .foregroundStyle(theme.muted)
            .frame(width: 26, alignment: .trailing)
            .padding(.trailing, 4)
    }

    private func code(_ text: String) -> some View {
        Text(verbatim: text.isEmpty ? " " : text)
            .foregroundStyle(theme.text)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.trailing, 8)
            .font(.system(size: 11.5, design: .monospaced))
    }

    // MARK: Comments

    /// A line's comments, sent and draft, and the box while it is open there.
    @ViewBuilder private func thread(_ spot: Place) -> some View {
        let here = comments.filter { $0.place == spot }
        let writing = composing == spot
        if !here.isEmpty || writing {
            VStack(alignment: .leading, spacing: 8) {
                ForEach(here) { commentCard($0) }
                if writing { composer(spot) }
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(theme.background)
            .overlay(alignment: .top) { Rectangle().fill(theme.line).frame(height: 1) }
            .overlay(alignment: .bottom) { Rectangle().fill(theme.line).frame(height: 1) }
            .environment(\.layoutDirection, layoutDirection)
        }
    }

    @Environment(\.layoutDirection) private var layoutDirection

    private func commentCard(_ comment: Comment) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let isDraft = comment.round == nil
        return VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                Text("You").font(.system(size: 12, weight: .semibold))
                if let sent = comment.round {
                    TUTNBadge("Sent in round \(sent)")
                } else {
                    TUTNBadge("Draft", tone: .accent)
                }
                Spacer(minLength: 4)
                if isDraft {
                    Button { remove(comment) } label: {
                        Label { Text("Delete") } icon: { SlantIcon.trash }
                            .font(.system(size: 12, weight: .medium))
                            .foregroundStyle(theme.danger)
                    }
                    .buttonStyle(.plain)
                }
            }
            Text(comment.text)
                .font(.system(size: 12.5))
                .foregroundStyle(theme.text)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 8)
        .frame(maxWidth: 420, alignment: .leading)
        .background(theme.surface, in: shape)
        .overlay(shape.strokeBorder(isDraft ? theme.accent.opacity(0.45) : theme.line))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Comment on \(comment.place.spoken), \(isDraft ? "draft" : "sent in round \(comment.round ?? 0)"): \(comment.text)")
        .accessibilityActions {
            if isDraft { Button("Delete") { remove(comment) } }
        }
    }

    private func composer(_ spot: Place) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let empty = draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        return VStack(alignment: .trailing, spacing: 6) {
            TextField("Leave a comment for the agent", text: $draft, axis: .vertical)
                .lineLimit(2...6)
                .textFieldStyle(.plain)
                .font(.system(size: 13))
                .padding(8)
                .background(theme.surface, in: shape)
                .overlay(shape.strokeBorder(focus == .composer ? theme.accent : theme.lineStrong))
                .focused($focus, equals: .composer)
                .onKeyPress(.escape) {
                    closeComposer()
                    return .handled
                }
                .accessibilityLabel("New comment on \(spot.spoken)")
            HStack(spacing: 6) {
                Button("Cancel", action: closeComposer).buttonStyle(.tutnGhost)
                Button("Add comment", action: add)
                    .buttonStyle(.tutnPrimary)
                    .disabled(empty)
                    .keyboardShortcut(.return, modifiers: .command)
            }
        }
        .frame(maxWidth: 420)
    }

    // MARK: Sending the round

    private var footer: some View {
        HStack(spacing: 10) {
            Text(canSend ? "\(Self.drafted(drafts.count)) · drafts stay with you until you send the round." : reason)
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 8)
            Button {
                if canSend { confirming = true }
            } label: {
                HStack(spacing: 6) {
                    SlantIcon.send.font(.system(size: 11)).accessibilityHidden(true)
                    Text("Send round \(round)")
                    if !drafts.isEmpty {
                        Text("\(drafts.count)")
                            .font(.system(size: 11, weight: .medium, design: .monospaced))
                            .padding(.horizontal, 5)
                            .frame(minWidth: 18, minHeight: 18)
                            .overlay(Capsule().strokeBorder(theme.accentText))
                    }
                }
            }
            .buttonStyle(.tutnPrimary)
            .disabled(!canSend)
            .accessibilityLabel(drafts.isEmpty ? "Send round \(round)" : "Send round \(round), \(Self.count(drafts.count, "comment"))")
            .accessibilityHint(canSend ? "" : reason)
        }
        .padding(.top, 10)
        .overlay(alignment: .top) { Rectangle().fill(theme.line).frame(height: 1) }
    }

    private var dialogTitle: String {
        "Send round \(round) with \(drafts.isEmpty ? "no comments" : Self.count(drafts.count, "comment"))?"
    }

    private var dialogMessage: String {
        if drafts.isEmpty {
            return "All \(Self.files.count) files reviewed, with nothing to change: the agent takes the round as an approval."
        }
        let onFiles = Set(drafts.map(\.place.file)).count
        return "\(reviewed.count) of \(Self.files.count) files reviewed, and \(Self.count(drafts.count, "comment")) on \(Self.count(onFiles, "file")). The agent gets them together and answers in round \(round + 1)."
    }

    // MARK: Changes

    private func select(_ path: String) {
        guard path != current else { return }
        current = path
        currentChange = nil
    }

    private func setViewed(_ path: String, _ viewed: Bool) {
        if viewed { reviewed.insert(path) } else { reviewed.remove(path) }
        let name = Self.files.first { $0.path == path }?.name ?? path
        say("\(name) \(viewed ? "viewed" : "no longer viewed"). \(reviewed.count) of \(Self.files.count) files reviewed.")
    }

    /// Opens the box under a line, or moves it there with what was typed.
    private func compose(_ spot: Place) {
        composing = spot
        focus = .composer
    }

    private func closeComposer() {
        guard let spot = composing else { return }
        composing = nil
        draft = ""
        focus = .line(spot)
    }

    private func add() {
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let spot = composing, !text.isEmpty else { return }
        comments.append(Comment(id: nextID, place: spot, text: text, round: nil))
        nextID += 1
        composing = nil
        draft = ""
        focus = .line(spot)
        say("Comment added on \(spot.spoken) of \(name(of: spot.file)). \(Self.drafted(drafts.count)).")
    }

    private func remove(_ comment: Comment) {
        comments.removeAll { $0.id == comment.id }
        focus = .line(comment.place)
        say("Comment on \(comment.place.spoken) of \(name(of: comment.place.file)) deleted. \(Self.drafted(drafts.count)).")
    }

    /// The drafts become this round's sent comments, and the next round opens.
    private func send() {
        let sent = drafts.count
        let number = round
        for index in comments.indices where comments[index].round == nil { comments[index].round = number }
        round = number + 1
        say("Round \(number) sent with \(sent == 0 ? "no comments" : Self.count(sent, "comment")). Round \(number + 1) is open.")
    }

    private func move(_ step: Int, of count: Int) {
        let target = (currentChange ?? (step > 0 ? -1 : count)) + step
        guard (0..<count).contains(target) else { return }
        currentChange = target
        say("Change \(target + 1) of \(count)")
    }

    private func say(_ text: String) {
        note = text
        AccessibilityNotification.Announcement(text).post()
    }

    // MARK: Reading the diff

    /// What shows of a file: every change with `context` unchanged lines around
    /// it, any line with comments or the box, and the folds opened; each other
    /// unchanged run folds behind a button.
    private func units(for file: ChangedFile, rows: [DiffRow]) -> [Unit] {
        var keep = opened[file.path] ?? []
        for (index, row) in rows.enumerated() {
            if row.kind != .context {
                keep.formUnion(max(0, index - Self.context)...min(rows.count - 1, index + Self.context))
            } else if composing == place(row) || comments.contains(where: { $0.place == place(row) }) {
                keep.insert(index)
            }
        }
        var units: [Unit] = []
        var hidden: Int?
        var block: [Int] = []
        var blocks = 0
        func closeBlock() {
            guard !block.isEmpty else { return }
            units.append(Unit(kind: .block(blocks, block)))
            blocks += 1
            block = []
        }
        for index in rows.indices {
            guard keep.contains(index) else {
                closeBlock()
                if hidden == nil { hidden = index }
                continue
            }
            if let start = hidden {
                units.append(Unit(kind: .fold(start, index - start)))
                hidden = nil
            }
            if rows[index].kind == .context {
                closeBlock()
                units.append(Unit(kind: .line(index)))
            } else {
                block.append(index)
            }
        }
        closeBlock()
        if let start = hidden { units.append(Unit(kind: .fold(start, rows.count - start))) }
        return units
    }

    private func place(_ row: DiffRow) -> Place {
        Place(file: current, line: row.new ?? row.old ?? 0, removed: row.kind == .remove)
    }

    private func sign(_ kind: DiffRow.Kind) -> String {
        switch kind {
        case .context: " "
        case .add: "+"
        case .remove: "−"
        }
    }

    private func tint(_ kind: DiffRow.Kind) -> Color {
        switch kind {
        case .context: .clear
        case .add: theme.successSoft
        case .remove: theme.dangerSoft
        }
    }

    private func spoken(_ row: DiffRow) -> String {
        switch row.kind {
        case .context: "Line \(row.new ?? 0): \(row.text)"
        case .add: "Added line \(row.new ?? 0): \(row.text)"
        case .remove: "Removed line \(row.old ?? 0): \(row.text)"
        }
    }

    private func name(of path: String) -> String {
        Self.files.first { $0.path == path }?.name ?? path
    }

    static func count(_ number: Int, _ word: String) -> String { "\(number) \(word)\(number == 1 ? "" : "s")" }
    static func drafted(_ number: Int) -> String { number == 0 ? "No draft comments" : count(number, "draft comment") }

    static func lines(_ text: String) -> [String] {
        var lines = text.split(separator: "\n", omittingEmptySubsequences: false).map(String.init)
        if lines.last == "" { lines.removeLast() }
        return lines
    }

    /// The rows of a line diff: unchanged lines with both numbers, and in
    /// each changed stretch its removed lines before its added ones.
    static func diff(_ before: String, _ after: String) -> [DiffRow] {
        let old = lines(before), new = lines(after)
        var removed = Set<Int>(), inserted = Set<Int>()
        for change in new.difference(from: old) {
            switch change {
            case .remove(let offset, _, _): removed.insert(offset)
            case .insert(let offset, _, _): inserted.insert(offset)
            }
        }
        var rows: [DiffRow] = []
        var i = 0, j = 0
        while i < old.count || j < new.count {
            if i < old.count, removed.contains(i) {
                rows.append(DiffRow(kind: .remove, text: old[i], old: i + 1, new: nil))
                i += 1
            } else if j < new.count, inserted.contains(j) {
                rows.append(DiffRow(kind: .add, text: new[j], old: nil, new: j + 1))
                j += 1
            } else if i < old.count, j < new.count {
                rows.append(DiffRow(kind: .context, text: new[j], old: i + 1, new: j + 1))
                i += 1
                j += 1
            } else {
                break
            }
        }
        return rows
    }

    /// The ids of the change blocks among the units, in order: the stops for previous and next change.
    static func blockIDs(_ units: [Unit]) -> [String] {
        units.compactMap { unit in
            guard case .block = unit.kind else { return nil }
            return unit.id
        }
    }

    static func totals(_ path: String) -> (added: Int, removed: Int) {
        let rows = diffs[path] ?? []
        return (rows.filter { $0.kind == .add }.count, rows.filter { $0.kind == .remove }.count)
    }
}

#Preview {
    TUTNCard("Code review") { CodeReview() }
        .padding()
        .frame(width: 420)
        .background(TUTNTheme.sage.background)
}
