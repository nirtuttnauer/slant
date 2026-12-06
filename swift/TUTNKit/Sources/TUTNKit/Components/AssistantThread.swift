import SwiftUI

/// A chat with an assistant. Sending shows its reasoning, open under a
/// shimmering "Thinking…" while it thinks for about a second, then folded
/// away as the canned answer lands. Some answers carry a code block with a
/// copy button or a list of sources; each has copy, retry and rate under it.
/// While a reply is on its way, Send turns into Stop (Escape in the field
/// stops it too), and a stopped retry keeps the answer it was replacing. Some
/// answers ask first: one asks to run a command, and Allow runs it as a task
/// with nested subtasks (Allow always skips the asking next time) while Reject
/// leaves a note; another asks two questions, with a recommended choice and an
/// Other field, and its answer follows what was sent. Typing `@` suggests
/// people and files to mention, and `/` at the start suggests the commands
/// `/review`, `/test` and `/explain`, whose answers come out of turn. The
/// model menu leaves a note in the thread when it changes, and the composer
/// grows to five lines.
public struct AssistantThread: View {
    struct Reply: Equatable {
        struct Code: Equatable {
            let language: String
            var title: String? = nil
            let source: String
        }

        struct Source: Equatable, Identifiable {
            let slug: String
            let title: String
            let note: String
            var id: String { slug }
            var url: URL { URL(string: "https://tutn.io/lab/slant/docs/\(slug)")! }
        }

        /// A shell command the assistant asks to run: the approval card's
        /// parts, then the run it becomes once allowed (its task, what it runs
        /// over, what it reports, and the line that follows it).
        struct Command: Equatable {
            let title: String
            let reason: String
            let source: String
            let task: String
            let target: String
            let result: String
            let after: String
        }

        let reasoning: String
        var text: String
        var code: Code? = nil
        var sources: [Source] = []
        /// A command to run once the reader allows it.
        var command: Command? = nil
        /// Questions to answer before it goes on.
        var asksQuestions = false

        /// What Copy puts on the clipboard: the answer, then its code or command.
        var copyText: String { [text, code?.source, command?.source].compactMap { $0 }.joined(separator: "\n\n") }
    }

    enum Model: String, CaseIterable, Identifiable {
        case fast = "Fast", balanced = "Balanced", deep = "Deep"
        var id: Self { self }

        /// How long it thinks before it answers, in milliseconds.
        var thinkingTime: Int {
            switch self {
            case .fast: 600
            case .balanced: 1100
            case .deep: 1800
            }
        }

        var seconds: Int { max(1, Int((Double(thinkingTime) / 1000).rounded())) }
    }

    enum Rating { case up, down }

    struct Turn: Identifiable, Equatable {
        enum Tone: Equatable { case accent, warning, danger }
        enum Kind: Equatable { case greeting, question, answer, marker(Tone) }
        /// How a command was answered.
        enum Decision: Equatable { case reject, once, always }
        enum Run: Equatable { case running, done }
        /// The answer a retry is replacing, so Stop can put it back.
        struct Replacing: Equatable {
            let reply: Reply
            let duration: Int
        }

        let id: Int
        var kind: Kind
        var text = ""
        var reply: Reply? = nil
        var thinking = false
        var duration = 1
        var rating: Rating? = nil
        var replacing: Replacing? = nil
        /// The reader's decision on the answer's command, and the run it started.
        var decision: Decision? = nil
        var run: Run? = nil
        /// What its questions were answered with, once sent.
        var answers: Answers? = nil

        /// Whether the reader answered its request, which then stands: no retry.
        var answered: Bool { decision != nil || answers != nil }
    }

    /// One question with its choices; `other` is the Other field's placeholder, when it has one.
    struct Question: Identifiable {
        struct Option: Identifiable {
            let id: String
            let label: String
            var note: String? = nil
            var recommended = false
        }

        let id: String
        let text: String
        let options: [Option]
        var other: String? = nil
    }

    /// One question's answer: the chosen option, or the reader's own words.
    struct Answer: Equatable {
        var choice: String?
        var words: String?
    }

    /// Every question's answer, by the question's id.
    typealias Answers = [String: Answer]

    /// A suggestion in the composer's menu.
    struct Suggestion: Identifiable, Equatable {
        let id: String
        let label: String
        let note: String
    }

    /// A menu that opens as its character is typed: `@` at the start or after a
    /// space, `/` only at the start of the draft.
    struct Trigger {
        let character: String
        let label: String
        let startOnly: Bool
        let options: [Suggestion]
    }

    /// The open menu: its trigger, the word being typed, the text after the
    /// character, and the suggestions that match it.
    struct TriggerMenu {
        let trigger: Trigger
        let token: String
        let query: String
        let matches: [Suggestion]
    }

    struct Subtask: Identifiable {
        let id: String
        let title: String
        let done: Bool
        var detail: String? = nil
        var children: [Subtask] = []
    }

    static func thoughtFor(_ seconds: Int) -> String { "Thought for \(seconds) second\(seconds == 1 ? "" : "s")" }
    static func decided(_ decision: Turn.Decision) -> String {
        switch decision {
        case .reject: "Rejected"
        case .once: "Allowed once"
        case .always: "Allowed always"
        }
    }

    /// How long an allowed command runs before it finishes, in milliseconds.
    static let runTime = 1400
    /// The Other choice's id in a question.
    static let other = "other"

    private static func source(_ slug: String, _ title: String, _ note: String) -> Reply.Source {
        Reply.Source(slug: slug, title: title, note: note)
    }

    /// Asks to run the failing test alone; allowed, it runs as a task.
    static let approvalReply = Reply(
        reasoning: "The fix should make the retry test pass. Running it alone is the quickest check, and a shell command needs their go-ahead.",
        text: "I’d like to run the failing test on its own first:",
        command: Reply.Command(
            title: "Run a shell command", reason: "To check the fix before I push it.", source: "npm test -- retry.test.ts",
            task: "Run retry.test.ts", target: "retry.test.ts", result: "2 passed in 0.4 s", after: "Both pass on their own, so the fix holds."
        )
    )

    /// Asks two questions before it runs anything; the answer follows what was sent.
    static let questionsReply = Reply(
        reasoning: "Running tests can take a while. Ask which ones, and what to do when one fails, before starting.",
        text: "Before I run anything, two questions:",
        asksQuestions: true
    )

    static let questions = [
        Question(id: "scope", text: "Which tests should I run?", options: [
            Question.Option(id: "changed", label: "Only the changed files", note: "retry.test.ts and queue.test.ts", recommended: true),
            Question.Option(id: "all", label: "The whole suite", note: "About four minutes"),
        ], other: "A file or a pattern"),
        Question(id: "failing", text: "If one fails, what should I do?", options: [
            Question.Option(id: "fix", label: "Try a fix and run it again"),
            Question.Option(id: "stop", label: "Stop and tell me"),
        ]),
    ]

    /// Each question's recommended choice, which starts chosen.
    static let recommended = Dictionary(uniqueKeysWithValues: questions.compactMap { question in
        question.options.first(where: { $0.recommended }).map { (question.id, $0.id) }
    })

    /// The answer to the questions: the run they describe, which asks to go ahead.
    static func reply(to answers: Answers) -> Reply {
        let scope = answers["scope"]
        let words = scope?.words.flatMap { $0.isEmpty ? nil : $0 }
        let all = words == nil && scope?.choice == "all"
        let target = words ?? (all ? "the whole suite" : "the changed files")
        let fix = answers["failing"]?.choice == "fix"
        return Reply(
            reasoning: "They want \(target), and \(fix ? "a fix" : "to hear about it") if one fails. Running tests is a shell command, so ask before running it.",
            text: "Got it: \(target). If one fails, I’ll \(fix ? "try a fix and run it again" : "stop and tell you"). May I run it?",
            command: Reply.Command(
                title: "Run the tests", reason: "To run \(target).", source: words.map { "npm test -- \($0)" } ?? (all ? "npm test" : "npm test -- --changed"),
                task: "Run \(target)", target: target, result: all ? "48 passed in 3.9 s" : "12 passed in 0.6 s",
                after: fix ? "All green, so there was nothing to fix." : "All green: nothing to report."
            )
        )
    }

    /// The canned answers, in turn.
    static let replies = [
        Reply(
            reasoning: "Nothing saves the agent’s place between sessions. Write a checkpoint after every step, and start the next session from the latest one.",
            text: "Saved. The agent writes a checkpoint after every step, and the next session resumes from the latest:",
            code: Reply.Code(language: "ts", title: "resume.ts", source: "const last = await checkpoints.latest('TASK-24')\nawait agent.run({ from: last?.step ?? 0 })")
        ),
        Reply(
            reasoning: "The next session should start where this one failed. Pin the failing test, then give the command that runs it alone.",
            text: "Done. The next session starts from step 3, with the failing test pinned. To run it alone:",
            code: Reply.Code(language: "bash", source: "npm test -- retry.test.ts")
        ),
        approvalReply,
        Reply(
            reasoning: "They want to read further. Point at the pages for the pieces this thread is made of.",
            text: "This thread is four Slant pieces. Each page has the props, the keys and a live demo.",
            sources: [
                source("thread", "Thread", "The log the answers land in, with Jump to latest."),
                source("message", "Message", "Copy, retry and rate under each answer."),
                source("marker", "Marker", "Notes between turns, like a model switch."),
                source("prompt-input", "PromptInput", "The composer, with files and a model menu."),
            ]
        ),
        questionsReply,
        Reply(
            reasoning: "A change this size wants a review before it merges. Open the pull request as a draft and say what changed.",
            text: "I opened a draft PR, listed what changed in the description, and asked the review bot to look."
        ),
    ]

    /// A draft that starts with a command gets that command's answer, out of turn.
    static let commandReplies = [
        "/review": Reply(
            reasoning: "They want the open diff reviewed. Read it through, then sort what blocks a merge from what is a nit.",
            text: "Reviewed the diff: no blockers, two nits. The retry delay is a magic number, and the backoff never caps:",
            code: Reply.Code(language: "ts", title: "retry.ts", source: "const RETRY_DELAY_MS = 250\nconst delay = Math.min(RETRY_DELAY_MS * 2 ** attempt, 2000)")
        ),
        "/test": questionsReply,
        "/explain": Reply(
            reasoning: "They want the last error explained. The retry test timed out: by the third try the backoff waits longer than the test allows.",
            text: "The test timed out. By the third retry the backoff waits 2 s, and the test gives up at 1 s. Cap the backoff, or give the test a longer timeout."
        ),
    ]

    static let people: Set<String> = ["ada", "grace"]
    static let triggers = [
        Trigger(character: "@", label: "People and files", startOnly: false, options: [
            Suggestion(id: "ada", label: "Ada Lovelace", note: "Owns the build"),
            Suggestion(id: "grace", label: "Grace Hopper", note: "Reviews releases"),
            Suggestion(id: "retry.test.ts", label: "retry.test.ts", note: "File"),
        ]),
        Trigger(character: "/", label: "Commands", startOnly: true, options: [
            Suggestion(id: "review", label: "review", note: "Review the open diff"),
            Suggestion(id: "test", label: "test", note: "Run the tests, after two questions"),
            Suggestion(id: "explain", label: "explain", note: "Explain the last error"),
        ]),
    ]

    static func list(_ items: [String]) -> String {
        items.count < 2 ? items.joined() : items.dropLast().joined(separator: ", ") + " and " + items[items.count - 1]
    }

    /// What the answer says first about the mentions in the draft: who it looped in, which files it read.
    static func mentioning(in text: String) -> String {
        let mentioned = triggers[0].options.filter { text.contains("@\($0.label)") }
        let named = mentioned.filter { people.contains($0.id) }.map(\.label)
        let files = mentioned.filter { !people.contains($0.id) }.map(\.label)
        let parts: [String?] = [named.isEmpty ? nil : "I looped in \(list(named)).", files.isEmpty ? nil : "I read \(list(files)) first."]
        return parts.compactMap { $0 }.joined(separator: " ")
    }

    /// The subtasks of a run: two steps done before it, then the tests, nested.
    static func subtasks(of command: Reply.Command, done: Bool) -> [Subtask] {
        [
            Subtask(id: "read", title: "Read package.json", done: true, detail: "scripts.test"),
            Subtask(id: "build", title: "Build the test bundle", done: true, detail: "0.8 s"),
            Subtask(id: "run", title: "Run \(command.target)", done: done, children: [
                Subtask(id: "timeout", title: "retries after a timeout", done: true),
                Subtask(id: "gives-up", title: "gives up after three tries", done: done),
            ]),
        ]
    }

    /// How many subtasks are done, and how many there are, over the whole tree.
    static func tally(_ subtasks: [Subtask]) -> (done: Int, total: Int) {
        var done = 0, total = 0
        for subtask in subtasks {
            let inner = tally(subtask.children)
            done += inner.done + (subtask.done ? 1 : 0)
            total += inner.total + 1
        }
        return (done, total)
    }

    /// The first frame: a finished answer, its reasoning folded, with code,
    /// sources and the actions under it.
    static let seed = [
        Turn(id: 1, kind: .greeting, text: "Hi. I can hand this task to an agent, or show you how this chat is built. Type / for a command, or @ to mention someone."),
        Turn(id: 2, kind: .question, text: "How do I build a composer like this one?"),
        Turn(id: 3, kind: .answer, reply: Reply(
            reasoning: "They want the composer. A vertical text field grows with the draft, and one button can send or stop, so a few lines cover it.",
            text: "With a vertical TextField. It grows to five lines, sends on Return, and its button turns into Stop while a reply is on its way:",
            code: Reply.Code(language: "swift", title: "Composer.swift", source: "TextField(\"Message\", text: $draft, axis: .vertical)\n    .lineLimit(1...5)\n    .onSubmit(send)"),
            sources: [
                source("prompt-input", "PromptInput", "Enter sends, Shift+Enter adds a line."),
                source("reasoning", "Reasoning", "Folds itself away once the model is done."),
                source("code-block", "CodeBlock", "Highlighted source with a copy button."),
            ]
        ), duration: 2),
    ]

    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var turns = AssistantThread.seed
    @State private var draft = ""
    @State private var model = Model.balanced
    /// The answers being written: one from the composer, or the reply to
    /// questions sent meanwhile.
    @State private var pending: [Int] = []
    @State private var nextID = AssistantThread.seed.count + 1
    @State private var replyCount = 0
    @State private var writing: [Int: Task<Void, Never>] = [:]
    @State private var runs: [Int: Task<Void, Never>] = [:]
    /// Allow always: later commands run without asking.
    @State private var allowedAlways = false
    /// The answer whose text was just copied, for the check mark.
    @State private var copied: Int?
    /// The suggestion Return picks, and the word whose menu Escape closed.
    @State private var highlighted = 0
    @State private var dismissed: String?
    @FocusState private var fieldFocused: Bool

    public init() {}

    private var busy: Bool { !pending.isEmpty }
    private var running: Bool { turns.contains { $0.run == .running } }
    private var latestAnswer: Int? { turns.last { $0.kind == .answer }?.id }
    private var motion: Animation? { reduceMotion ? nil : .easeOut(duration: 0.25) }

    /// The menu for the word the draft ends with, unless Escape closed it.
    private var menu: TriggerMenu? {
        guard let last = draft.last, !last.isWhitespace else { return nil }
        let start = draft.lastIndex(where: \.isWhitespace).map { draft.index(after: $0) } ?? draft.startIndex
        let token = String(draft[start...])
        guard token != dismissed, let trigger = Self.triggers.first(where: { token.hasPrefix($0.character) }) else { return nil }
        if trigger.startOnly && !draft[..<start].allSatisfy(\.isWhitespace) { return nil }
        let query = String(token.dropFirst(trigger.character.count))
        let matches = trigger.options.filter { query.isEmpty || $0.label.localizedCaseInsensitiveContains(query) }
        return TriggerMenu(trigger: trigger, token: token, query: query, matches: matches)
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            header
            Rectangle().fill(theme.line).frame(height: 1)
            thread
            composer
        }
        .onChange(of: model) { _, model in
            note("Switched to \(model.rawValue)", tone: .accent)
        }
        .onDisappear {
            for task in writing.values { task.cancel() }
            for task in runs.values { task.cancel() }
        }
    }

    private var header: some View {
        HStack(spacing: 10) {
            SlantedPixel(size: 10)
                .frame(width: 30, height: 30)
                .background(theme.accentSoft, in: RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text("Assistant").font(.system(size: 14, weight: .semibold))
                Text(busy ? "Thinking…" : running ? "Running a command…" : "Online").font(.system(size: 13)).foregroundStyle(theme.muted)
            }
        }
        .padding(.bottom, 12)
    }

    private var thread: some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(spacing: 8) {
                    ForEach(turns) { row($0).id($0.id) }
                }
                .padding(.vertical, 12)
            }
            .frame(height: 300)
            .onChange(of: turns) { scrollToEnd(proxy) }
            .accessibilityElement(children: .contain)
            .accessibilityLabel("Conversation")
        }
    }

    @ViewBuilder private func row(_ turn: Turn) -> some View {
        switch turn.kind {
        case .greeting, .question: bubble(turn)
        case .answer: answer(turn)
        case .marker(let tone): marker(turn.text, tone: tone)
        }
    }

    private func bubble(_ turn: Turn) -> some View {
        let mine = turn.kind == .question
        return Text(turn.text)
            .font(.system(size: 13))
            .foregroundStyle(mine ? theme.accentText : theme.text)
            .padding(.horizontal, 11)
            .padding(.vertical, 8)
            .background(mine ? theme.accent : theme.surfaceRaised, in: RoundedRectangle(cornerRadius: theme.radius, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: theme.radius, style: .continuous).strokeBorder(mine ? .clear : theme.line))
            .frame(maxWidth: 260, alignment: mine ? .trailing : .leading)
            .frame(maxWidth: .infinity, alignment: mine ? .trailing : .leading)
            .transition(.opacity.combined(with: .offset(y: 4)))
            .accessibilityLabel("\(mine ? "You" : "Assistant"): \(turn.text)")
    }

    // The reasoning stays the same view while the answer is written, so it
    // can fold itself when the thinking ends. An answer that asks something
    // takes the thread's full width.
    @ViewBuilder private func answer(_ turn: Turn) -> some View {
        if let reply = turn.reply {
            let shape = RoundedRectangle(cornerRadius: theme.radius, style: .continuous)
            let asks = reply.command != nil || reply.asksQuestions
            VStack(alignment: .leading, spacing: 4) {
                VStack(alignment: .leading, spacing: 8) {
                    ReasoningDisclosure(thinking: turn.thinking, seconds: turn.duration, text: reply.reasoning)
                    if !turn.thinking {
                        Text(reply.text).fixedSize(horizontal: false, vertical: true)
                        if let code = reply.code { AnswerCode(code: code) }
                        if !reply.sources.isEmpty { AnswerSources(sources: reply.sources) }
                        if let command = reply.command {
                            ApprovalCard(command: command, decision: turn.decision) { decide(turn.id, $0) }
                            if let run = turn.run {
                                RunTask(command: command, done: run == .done)
                                if run == .done { Text(command.after).fixedSize(horizontal: false, vertical: true) }
                            }
                        }
                        if reply.asksQuestions {
                            QuestionsForm(title: questionsTitle(turn.id), sent: turn.answers) { answerQuestions(turn.id, $0) }
                        }
                    }
                }
                .font(.system(size: 13))
                .foregroundStyle(theme.text)
                .padding(.horizontal, 11)
                .padding(.vertical, 8)
                .background(theme.surfaceRaised, in: shape)
                .overlay(shape.strokeBorder(theme.line))
                if !turn.thinking { actions(turn, reply) }
            }
            .frame(maxWidth: asks ? .infinity : 290, alignment: .leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            .transition(.opacity.combined(with: .offset(y: 4)))
            .accessibilityElement(children: .contain)
            .accessibilityLabel("Assistant")
        }
    }

    // A second round of questions is numbered, so each form keeps its own name.
    private func questionsTitle(_ id: Int) -> String {
        let round = (turns.filter { $0.reply?.asksQuestions == true }.firstIndex(where: { $0.id == id }) ?? 0) + 1
        return round > 1 ? "Before I start (\(round))" : "Before I start"
    }

    private func actions(_ turn: Turn, _ reply: Reply) -> some View {
        HStack(spacing: 2) {
            iconButton(copied == turn.id ? .check : .copy, label: copied == turn.id ? "Copied" : "Copy") { copy(reply.copyText, from: turn.id) }
            if turn.id == latestAnswer && !turn.answered {
                iconButton(.refresh, label: "Retry") { retry(turn.id) }
            }
            iconButton(.thumbsUp, label: "Good response", on: turn.rating == .up) { rate(turn.id, .up) }
            iconButton(.thumbsDown, label: "Bad response", on: turn.rating == .down) { rate(turn.id, .down) }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Message actions")
    }

    private func iconButton(_ icon: SlantIcon, label: String, on: Bool = false, action: @escaping @MainActor () -> Void) -> some View {
        Button(action: action) {
            icon.font(.system(size: 12))
                .foregroundStyle(on ? theme.accent : theme.muted)
                .frame(width: 28, height: 28)
                .background(on ? theme.accentSoft : .clear, in: RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
        .accessibilityAddTraits(on ? .isSelected : [])
    }

    private func marker(_ text: String, tone: Turn.Tone) -> some View {
        HStack(spacing: 8) {
            Rectangle().fill(theme.line).frame(height: 1)
            SlantedPixel(size: 6, color: tone == .danger ? theme.danger : tone == .warning ? theme.warning : theme.accent).accessibilityHidden(true)
            Text(text).font(.system(size: 12)).foregroundStyle(theme.muted).fixedSize()
            Rectangle().fill(theme.line).frame(height: 1)
        }
        .padding(.vertical, 4)
        .accessibilityElement(children: .combine)
    }

    // The field grows to five lines, then scrolls. Its button sends, or stops
    // the reply on its way; Escape in the field stops it too. While the draft
    // ends in `@…` (or starts with `/…`), suggestions list above the field:
    // the arrow keys move between them, Return or Tab picks one, and Escape
    // closes them.
    private var composer: some View {
        let shape = RoundedRectangle(cornerRadius: theme.radius, style: .continuous)
        let open = menu
        return VStack(alignment: .leading, spacing: 8) {
            if let open { suggestions(open) }
            TextField("Ask the assistant…", text: $draft, axis: .vertical)
                .lineLimit(1...5)
                .textFieldStyle(.plain)
                .font(.system(size: 14))
                .focused($fieldFocused)
                .onSubmit {
                    if !pickHighlighted() { send() }
                }
                .onKeyPress(.downArrow) { moveHighlight(by: 1) }
                .onKeyPress(.upArrow) { moveHighlight(by: -1) }
                .onKeyPress(.tab) { pickHighlighted() ? .handled : .ignored }
                .onKeyPress(.escape) {
                    if let open {
                        dismissed = open.token
                        return .handled
                    }
                    guard busy else { return .ignored }
                    stop()
                    return .handled
                }
                .onChange(of: open?.token) { highlighted = 0 }
                .accessibilityLabel("Message")
            HStack(spacing: 6) {
                modelMenu
                Spacer(minLength: 8)
                Button {
                    if busy { stop() } else { send() }
                } label: {
                    (busy ? SlantIcon.stop : SlantIcon.arrowUp).font(.system(size: 12, weight: .semibold))
                }
                .buttonStyle(.tutnPrimary)
                .disabled(!busy && draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                .accessibilityLabel(busy ? "Stop" : "Send")
            }
        }
        .padding(10)
        .background(theme.surface, in: shape)
        .overlay(shape.strokeBorder(fieldFocused ? theme.accent : theme.lineStrong))
    }

    // The open menu's suggestions, the highlighted one marked; a click picks one.
    private func suggestions(_ open: TriggerMenu) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return VStack(alignment: .leading, spacing: 2) {
            Text(open.trigger.label.uppercased())
                .font(.system(size: 10, weight: .medium, design: .monospaced))
                .tracking(1)
                .foregroundStyle(theme.muted)
                .padding(.horizontal, 8)
                .padding(.vertical, 4)
                .accessibilityHidden(true)
            if open.matches.isEmpty {
                Text("No results for “\(open.query)”")
                    .font(.system(size: 12))
                    .foregroundStyle(theme.muted)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 5)
            }
            ForEach(Array(open.matches.enumerated()), id: \.element.id) { index, suggestion in
                let on = index == min(highlighted, open.matches.count - 1)
                Button { pick(suggestion, in: open) } label: {
                    HStack(spacing: 8) {
                        Text(open.trigger.character + suggestion.label).font(.system(size: 13, weight: .medium))
                        Text(suggestion.note).font(.system(size: 12)).foregroundStyle(theme.muted).lineLimit(1)
                        Spacer(minLength: 0)
                    }
                    .padding(.horizontal, 8)
                    .padding(.vertical, 5)
                    .contentShape(Rectangle())
                    .background(on ? theme.accentSoft : .clear, in: shape)
                }
                .buttonStyle(.plain)
                .foregroundStyle(theme.text)
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .padding(4)
        .background(theme.surfaceRaised, in: shape)
        .overlay(shape.strokeBorder(theme.line))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(open.trigger.label)
    }

    private var modelMenu: some View {
        Menu {
            Picker("Model", selection: $model) {
                ForEach(Model.allCases) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.inline)
        } label: {
            HStack(spacing: 6) {
                Text(model.rawValue)
                SlantIcon.chevronDown.font(.system(size: 10, weight: .semibold)).accessibilityHidden(true)
            }
        }
        .menuStyle(.button)
        .menuIndicator(.hidden)
        .buttonStyle(.tutnGhost)
        .fixedSize()
        .accessibilityLabel("Model")
        .accessibilityValue(model.rawValue)
    }

    private func moveHighlight(by step: Int) -> KeyPress.Result {
        guard let open = menu, !open.matches.isEmpty else { return .ignored }
        let count = open.matches.count
        highlighted = (min(highlighted, count - 1) + step + count) % count
        return .handled
    }

    // Picks the highlighted suggestion, if a menu is open with one.
    private func pickHighlighted() -> Bool {
        guard let open = menu, !open.matches.isEmpty else { return false }
        pick(open.matches[min(highlighted, open.matches.count - 1)], in: open)
        return true
    }

    // The word becomes the suggestion's text and a space.
    private func pick(_ suggestion: Suggestion, in open: TriggerMenu) {
        draft = String(draft.dropLast(open.token.count)) + open.trigger.character + suggestion.label + " "
        dismissed = nil
        fieldFocused = true
    }

    private func takeID() -> Int {
        defer { nextID += 1 }
        return nextID
    }

    private func nextReply() -> Reply {
        defer { replyCount += 1 }
        return Self.replies[replyCount % Self.replies.count]
    }

    // A command's answer, a mention's note before it, else the next in turn.
    private func reply(for text: String) -> Reply {
        let first = text.split(whereSeparator: \.isWhitespace).first.map(String.init) ?? ""
        var reply = Self.commandReplies[first] ?? nextReply()
        let mentions = Self.mentioning(in: text)
        if !mentions.isEmpty { reply.text = "\(mentions) \(reply.text)" }
        return reply
    }

    private func note(_ text: String, tone: Turn.Tone) {
        withAnimation(motion) { turns.append(Turn(id: takeID(), kind: .marker(tone), text: text)) }
        AccessibilityNotification.Announcement(text).post()
    }

    private func send() {
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty, !busy else { return }
        let question = takeID()
        let answer = takeID()
        let reply = self.reply(for: text)
        withAnimation(motion) {
            turns.append(Turn(id: question, kind: .question, text: text))
            turns.append(Turn(id: answer, kind: .answer, reply: reply, thinking: true, duration: model.seconds))
        }
        draft = ""
        dismissed = nil
        answerLater(answer, reply)
    }

    // The answer lands after the model's thinking time. A command lands
    // already running once Allow always was pressed.
    private func answerLater(_ id: Int, _ reply: Reply) {
        pending.append(id)
        let wait = model.thinkingTime
        writing[id] = Task {
            try? await Task.sleep(for: .milliseconds(wait))
            guard !Task.isCancelled else { return }
            pending.removeAll { $0 == id }
            writing[id] = nil
            guard let index = turns.firstIndex(where: { $0.id == id }) else { return }
            let auto = reply.command != nil && allowedAlways
            withAnimation(motion) {
                turns[index].thinking = false
                turns[index].replacing = nil
                if auto {
                    turns[index].decision = .always
                    turns[index].run = .running
                }
            }
            AccessibilityNotification.Announcement("\(Self.thoughtFor(turns[index].duration)). \(reply.text)").post()
            if auto { finishLater(id) }
        }
    }

    // An allowed command finishes after a moment.
    private func finishLater(_ id: Int) {
        runs[id] = Task {
            try? await Task.sleep(for: .milliseconds(Self.runTime))
            guard !Task.isCancelled else { return }
            runs[id] = nil
            guard let index = turns.firstIndex(where: { $0.id == id }) else { return }
            withAnimation(motion) { turns[index].run = .done }
            if let command = turns[index].reply?.command {
                AccessibilityNotification.Announcement("\(command.task), done. \(command.after)").post()
            }
        }
    }

    // Allowed, the command runs as a task in the same answer; rejected, a note says so.
    private func decide(_ id: Int, _ decision: Turn.Decision) {
        guard let index = turns.firstIndex(where: { $0.id == id }), turns[index].decision == nil else { return }
        turns[index].decision = decision
        if decision == .reject {
            note("Command rejected", tone: .danger)
            return
        }
        AccessibilityNotification.Announcement(Self.decided(decision)).post()
        if decision == .always { allowedAlways = true }
        withAnimation(motion) { turns[index].run = .running }
        finishLater(id)
    }

    // The answers sent, the assistant answers them in a new turn.
    private func answerQuestions(_ id: Int, _ answers: Answers) {
        guard let index = turns.firstIndex(where: { $0.id == id }) else { return }
        turns[index].answers = answers
        AccessibilityNotification.Announcement("Answers sent").post()
        let reply = Self.reply(to: answers)
        let answer = takeID()
        withAnimation(motion) { turns.append(Turn(id: answer, kind: .answer, reply: reply, thinking: true, duration: model.seconds)) }
        answerLater(answer, reply)
    }

    // Writes the latest answer again, in place. Its Retry button goes away
    // while it thinks, so focus moves to the field.
    private func retry(_ id: Int) {
        guard !busy, let index = turns.firstIndex(where: { $0.id == id }), let old = turns[index].reply, !turns[index].answered else { return }
        let reply = nextReply()
        turns[index].replacing = Turn.Replacing(reply: old, duration: turns[index].duration)
        turns[index].reply = reply
        turns[index].thinking = true
        turns[index].duration = model.seconds
        turns[index].rating = nil
        fieldFocused = true
        answerLater(id, reply)
    }

    private func stop() {
        guard busy else { return }
        for id in pending {
            writing[id]?.cancel()
            writing[id] = nil
            guard let index = turns.firstIndex(where: { $0.id == id }) else { continue }
            if let old = turns[index].replacing {
                turns[index].reply = old.reply
                turns[index].duration = old.duration
                turns[index].replacing = nil
                turns[index].thinking = false
            } else {
                turns[index] = Turn(id: id, kind: .marker(.warning), text: "Stopped before answering")
                AccessibilityNotification.Announcement("Stopped before answering").post()
            }
        }
        pending = []
        fieldFocused = true
    }

    private func rate(_ id: Int, _ rating: Rating) {
        guard let index = turns.firstIndex(where: { $0.id == id }) else { return }
        turns[index].rating = turns[index].rating == rating ? nil : rating
    }

    private func copy(_ text: String, from id: Int) {
        guard Clipboard.write(text) else { return }
        copied = id
        AccessibilityNotification.Announcement("Copied").post()
        Task {
            try? await Task.sleep(for: .seconds(1.6))
            if copied == id { copied = nil }
        }
    }

    private func scrollToEnd(_ proxy: ScrollViewProxy) {
        guard let last = turns.last else { return }
        withAnimation(motion) { proxy.scrollTo(last.id, anchor: .bottom) }
    }
}

/// The answer's reasoning. It opens while the model thinks, with "Thinking…"
/// shimmering in its title, and folds itself when the answer lands, unless
/// the reader opened or closed it meanwhile. Then its title says how long the
/// model thought.
private struct ReasoningDisclosure: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let thinking: Bool
    let seconds: Int
    let text: String
    @State private var open: Bool
    @State private var touched = false

    init(thinking: Bool, seconds: Int, text: String) {
        self.thinking = thinking
        self.seconds = seconds
        self.text = text
        _open = State(initialValue: thinking)
    }

    var body: some View {
        DisclosureGroup(isExpanded: Binding(get: { open }, set: { open = $0; if thinking { touched = true } })) {
            Text(text)
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
                .fixedSize(horizontal: false, vertical: true)
                .padding(.leading, 10)
                .overlay(alignment: .leading) { Rectangle().fill(theme.line).frame(width: 1) }
                .padding(.top, 4)
                .frame(maxWidth: .infinity, alignment: .leading)
        } label: {
            HStack(spacing: 6) {
                SlantIcon.sparkles.font(.system(size: 11)).foregroundStyle(theme.muted).accessibilityHidden(true)
                ReasoningShimmer(text: thinking ? "Thinking…" : AssistantThread.thoughtFor(seconds), active: thinking)
            }
            .font(.system(size: 12, weight: .medium))
        }
        .tint(theme.muted)
        .onChange(of: thinking) { _, thinking in
            let fold = thinking || !touched
            touched = false
            if fold { withAnimation(reduceMotion ? nil : .easeOut(duration: 0.2)) { open = thinking } }
        }
    }
}

/// Muted text with a lighter band sweeping across it while `active`. The
/// text stays real text; with reduced motion it is plain.
private struct ReasoningShimmer: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let text: String
    let active: Bool

    var body: some View {
        Text(text)
            .foregroundStyle(theme.muted)
            .overlay {
                if active && !reduceMotion {
                    TimelineView(.animation) { context in
                        let phase = context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 2) / 2
                        GeometryReader { proxy in
                            LinearGradient(colors: [theme.text.opacity(0), theme.text, theme.text.opacity(0)], startPoint: .leading, endPoint: .trailing)
                                .frame(width: proxy.size.width * 0.6)
                                .offset(x: (phase * 1.6 - 0.6) * proxy.size.width)
                        }
                    }
                    .mask(Text(text))
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
                }
            }
    }
}

/// Source in a bar with its language or file name and a copy button. Code
/// reads left to right, even in a right-to-left layout.
private struct AnswerCode: View {
    @Environment(\.tutnTheme) private var theme
    let code: AssistantThread.Reply.Code
    @State private var copied = false

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 8) {
                Text(code.title ?? code.language)
                    .font(.system(size: 11, design: .monospaced))
                    .foregroundStyle(theme.muted)
                    .lineLimit(1)
                Spacer(minLength: 8)
                Button(action: copy) {
                    HStack(spacing: 4) {
                        (copied ? SlantIcon.check : SlantIcon.copy).font(.system(size: 10)).accessibilityHidden(true)
                        Text(copied ? "Copied" : "Copy")
                    }
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(theme.muted)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(copied ? "Copied" : "Copy code")
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 6)
            Rectangle().fill(theme.line).frame(height: 1)
            ScrollView(.horizontal, showsIndicators: false) {
                Text(code.source)
                    .font(.system(size: 12, design: .monospaced))
                    .foregroundStyle(theme.text)
                    .textSelection(.enabled)
                    .fixedSize()
                    .padding(10)
            }
        }
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.line))
        .environment(\.layoutDirection, .leftToRight)
    }

    private func copy() {
        guard Clipboard.write(code.source) else { return }
        copied = true
        AccessibilityNotification.Announcement("Copied").post()
        Task {
            try? await Task.sleep(for: .seconds(1.6))
            copied = false
        }
    }
}

/// The pages an answer cites, folded under their count and numbered, so a
/// citation "[2]" matches the second.
private struct AnswerSources: View {
    @Environment(\.tutnTheme) private var theme
    let sources: [AssistantThread.Reply.Source]
    @State private var open = false

    var body: some View {
        DisclosureGroup(isExpanded: $open) {
            VStack(alignment: .leading, spacing: 8) {
                ForEach(Array(sources.enumerated()), id: \.element.id) { index, source in
                    HStack(alignment: .firstTextBaseline, spacing: 6) {
                        Text("\(index + 1).")
                            .font(.system(size: 11, design: .monospaced))
                            .foregroundStyle(theme.muted)
                            .accessibilityHidden(true)
                        VStack(alignment: .leading, spacing: 2) {
                            HStack(spacing: 6) {
                                Link(source.title, destination: source.url)
                                    .foregroundStyle(theme.accent)
                                Text("Slant docs").foregroundStyle(theme.muted)
                            }
                            Text(source.note)
                                .font(.system(size: 12))
                                .foregroundStyle(theme.muted)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    }
                }
            }
            .padding(.top, 6)
            .frame(maxWidth: .infinity, alignment: .leading)
        } label: {
            Text("\(sources.count) source\(sources.count == 1 ? "" : "s")")
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(theme.muted)
        }
        .tint(theme.muted)
    }
}

/// A request to run a command: a strip that says it waits (its pixel pulses,
/// still under reduced motion), the tool, what it wants and why, the command,
/// and Reject, Allow once and Allow always. Once answered, a status line takes
/// the buttons' place. With the card itself focused, Return allows once;
/// Escape anywhere in it rejects.
private struct ApprovalCard: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let command: AssistantThread.Reply.Command
    let decision: AssistantThread.Turn.Decision?
    let decide: @MainActor (AssistantThread.Turn.Decision) -> Void
    @State private var pulse = false
    @FocusState private var focused: Bool

    var body: some View {
        let card = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        VStack(alignment: .leading, spacing: 0) {
            if decision == nil {
                HStack(spacing: 8) {
                    SlantedPixel(size: 7, color: theme.warning)
                        .opacity(pulse ? 0.35 : 1)
                        .accessibilityHidden(true)
                    Text("Waiting for your approval").font(.system(size: 12, weight: .medium))
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(theme.warningSoft)
                .onAppear {
                    guard !reduceMotion else { return }
                    withAnimation(.easeInOut(duration: 0.9).repeatForever()) { pulse = true }
                }
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("Bash").font(.system(size: 11, design: .monospaced)).foregroundStyle(theme.muted)
                Text(command.title).font(.system(size: 13, weight: .semibold)).accessibilityAddTraits(.isHeader)
                Text(command.reason).font(.system(size: 12)).foregroundStyle(theme.muted).fixedSize(horizontal: false, vertical: true)
                ScrollView(.horizontal, showsIndicators: false) {
                    Text(command.source)
                        .font(.system(size: 12, design: .monospaced))
                        .textSelection(.enabled)
                        .fixedSize()
                        .padding(8)
                }
                .background(theme.background, in: card)
                .overlay(card.strokeBorder(theme.line))
                .environment(\.layoutDirection, .leftToRight)
                .padding(.top, 4)
                .accessibilityElement(children: .combine)
                .accessibilityLabel("Request details")
                .accessibilityValue(command.source)
            }
            .padding(10)
            Rectangle().fill(theme.line).frame(height: 1)
            Group {
                if let decision { status(decision) } else { actions }
            }
            .padding(10)
        }
        .background(theme.surface, in: card)
        .overlay(card.strokeBorder(theme.lineStrong))
        .clipShape(card)
        .focusable(decision == nil)
        .focused($focused)
        .onKeyPress(.return) { focused ? answer(.once) : .ignored }
        .onKeyPress(.escape) { answer(.reject) }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(command.title)
    }

    // The buttons in a row where they fit, else Allow always under the other two.
    private var actions: some View {
        let reject = Button("Reject") { decide(.reject) }.buttonStyle(.tutnSecondary)
        let once = Button("Allow once") { decide(.once) }.buttonStyle(.tutnSecondary)
        let always = Button("Allow always") { decide(.always) }.buttonStyle(.tutnPrimary)
        return VStack(alignment: .leading, spacing: 8) {
            Text("Return allows once, Escape rejects").font(.system(size: 11)).foregroundStyle(theme.muted)
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 6) { reject; once; always }
                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 6) { reject; once }
                    always
                }
            }
        }
    }

    private func status(_ decision: AssistantThread.Turn.Decision) -> some View {
        HStack(spacing: 6) {
            (decision == .reject ? SlantIcon.x : SlantIcon.check).font(.system(size: 11, weight: .semibold)).accessibilityHidden(true)
            Text(AssistantThread.decided(decision))
        }
        .font(.system(size: 12, weight: .medium))
        .foregroundStyle(decision == .reject ? theme.danger : theme.success)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func answer(_ choice: AssistantThread.Turn.Decision) -> KeyPress.Result {
        guard decision == nil else { return .ignored }
        decide(choice)
        return .handled
    }
}

/// A status mark: a small spinner while running, a check in the success tone once done.
private struct RunMark: View {
    @Environment(\.tutnTheme) private var theme
    let done: Bool
    let size: CGFloat

    var body: some View {
        Group {
            if done {
                SlantIcon.circleCheck.font(.system(size: size)).foregroundStyle(theme.success)
            } else {
                ProgressView().controlSize(.mini)
            }
        }
        .frame(width: size + 2, height: size + 2)
        .accessibilityHidden(true)
    }
}

/// The run an allowed command became: its mark, title and detail, then its
/// subtasks, nested, under a toggle that counts them over the whole tree.
private struct RunTask: View {
    @Environment(\.tutnTheme) private var theme
    let command: AssistantThread.Reply.Command
    let done: Bool
    @State private var open = true

    var body: some View {
        let subtasks = AssistantThread.subtasks(of: command, done: done)
        let count = AssistantThread.tally(subtasks)
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .top, spacing: 8) {
                RunMark(done: done, size: 14)
                VStack(alignment: .leading, spacing: 2) {
                    Text(command.task).font(.system(size: 13, weight: .semibold))
                    Text(done ? command.result : command.source).font(.system(size: 12)).foregroundStyle(theme.muted)
                }
            }
            .accessibilityElement(children: .combine)
            .accessibilityValue(done ? "Done" : "Running")
            DisclosureGroup(isExpanded: $open) {
                VStack(alignment: .leading, spacing: 4) {
                    ForEach(subtasks) { SubtaskRow(subtask: $0) }
                }
                .padding(.top, 4)
                .frame(maxWidth: .infinity, alignment: .leading)
            } label: {
                Text("Subtasks, \(count.done) of \(count.total) done")
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(theme.muted)
            }
            .tint(theme.muted)
        }
        .padding(10)
        .background(theme.surface, in: shape)
        .overlay(shape.strokeBorder(theme.line))
    }
}

/// One subtask, its own subtasks indented a step behind a hairline guide.
private struct SubtaskRow: View {
    @Environment(\.tutnTheme) private var theme
    let subtask: AssistantThread.Subtask

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 6) {
                RunMark(done: subtask.done, size: 11)
                Text(subtask.title).font(.system(size: 12))
                if let detail = subtask.detail {
                    Text(detail).font(.system(size: 11)).foregroundStyle(theme.muted)
                }
            }
            .accessibilityElement(children: .combine)
            .accessibilityValue(subtask.done ? "Done" : "Running")
            if !subtask.children.isEmpty {
                VStack(alignment: .leading, spacing: 4) {
                    ForEach(subtask.children) { SubtaskRow(subtask: $0) }
                }
                .padding(.leading, 14)
                .overlay(alignment: .leading) { Rectangle().fill(theme.line).frame(width: 1).padding(.leading, 6) }
            }
        }
    }
}

/// The assistant's questions as radio cards: the recommended choice starts
/// chosen and carries a badge, and Other reveals a field for the reader's own
/// words (Return in it sends). Sending checks each question and says what is
/// missing under it; once sent, the form becomes a summary of the answers.
private struct QuestionsForm: View {
    @Environment(\.tutnTheme) private var theme
    let title: String
    let sent: AssistantThread.Answers?
    let send: @MainActor (AssistantThread.Answers) -> Void
    @State private var choices = AssistantThread.recommended
    @State private var words: [String: String] = [:]
    @State private var tried = false
    @FocusState private var focusedOther: String?

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        VStack(alignment: .leading, spacing: 12) {
            Text(title).font(.system(size: 13, weight: .semibold)).accessibilityAddTraits(.isHeader)
            if let sent {
                summary(sent)
            } else {
                ForEach(Array(AssistantThread.questions.enumerated()), id: \.element.id) { index, question in
                    questionView(question, index: index)
                }
                Button("Send answers", action: submit).buttonStyle(.tutnPrimary)
            }
        }
        .padding(10)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(theme.surface, in: shape)
        .overlay(shape.strokeBorder(theme.lineStrong))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(title)
    }

    private func questionView(_ question: AssistantThread.Question, index: Int) -> some View {
        let issue = tried ? problem(of: question) : nil
        let field = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return VStack(alignment: .leading, spacing: 6) {
            Text("Question \(index + 1) of \(AssistantThread.questions.count)")
                .font(.system(size: 11, design: .monospaced))
                .foregroundStyle(theme.muted)
            Text(question.text).font(.system(size: 13, weight: .medium)).fixedSize(horizontal: false, vertical: true)
            VStack(spacing: 4) {
                ForEach(question.options) { option in
                    choice(question, id: option.id, label: option.label, note: option.note, recommended: option.recommended)
                }
                if question.other != nil {
                    choice(question, id: AssistantThread.other, label: "Other", note: nil, recommended: false)
                }
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(question.text)
            if let placeholder = question.other, choices[question.id] == AssistantThread.other {
                TextField(placeholder, text: Binding(get: { words[question.id] ?? "" }, set: { words[question.id] = $0 }))
                    .textFieldStyle(.plain)
                    .font(.system(size: 13))
                    .padding(.horizontal, 8)
                    .padding(.vertical, 6)
                    .background(theme.background, in: field)
                    .overlay(field.strokeBorder(issue == nil ? theme.lineStrong : theme.danger))
                    .focused($focusedOther, equals: question.id)
                    .onAppear { focusedOther = question.id }
                    .onSubmit(submit)
                    .accessibilityLabel("Other")
            }
            if let issue {
                HStack(spacing: 6) {
                    SlantIcon.circleAlert.font(.system(size: 11)).accessibilityHidden(true)
                    Text(issue)
                }
                .font(.system(size: 12))
                .foregroundStyle(theme.danger)
            }
        }
    }

    private func choice(_ question: AssistantThread.Question, id: String, label: String, note: String?, recommended: Bool) -> some View {
        let selected = choices[question.id] == id
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let radio = RoundedRectangle(cornerRadius: 3, style: .continuous)
        return Button {
            withAnimation(.easeOut(duration: 0.2)) { choices[question.id] = id }
        } label: {
            HStack(spacing: 10) {
                radio
                    .fill(selected ? theme.accent : .clear)
                    .overlay(radio.strokeBorder(selected ? theme.accent : theme.lineStrong, lineWidth: 1.5))
                    .frame(width: 12, height: 12)
                    .transformEffect(tutnSlant(width: 12))
                VStack(alignment: .leading, spacing: 1) {
                    HStack(spacing: 6) {
                        Text(label).font(.system(size: 13, weight: .medium))
                        if recommended { TUTNBadge("Recommended", tone: .accent) }
                    }
                    if let note { Text(note).font(.system(size: 12)).foregroundStyle(theme.muted) }
                }
                Spacer(minLength: 0)
            }
            .padding(10)
            .contentShape(shape)
            .background(shape.fill(selected ? theme.accentSoft : .clear))
            .overlay(shape.strokeBorder(selected ? theme.accent : theme.line))
        }
        .buttonStyle(.plain)
        .foregroundStyle(theme.text)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    // What stops a question's answer from being sent, if anything.
    private func problem(of question: AssistantThread.Question) -> String? {
        guard let choice = choices[question.id] else { return "Choose an answer." }
        if choice == AssistantThread.other && (words[question.id] ?? "").trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            return "Type your answer, or choose another option."
        }
        return nil
    }

    private func submit() {
        tried = true
        let missing = AssistantThread.questions.filter { problem(of: $0) != nil }.count
        guard missing == 0 else {
            AccessibilityNotification.Announcement(missing == 1 ? "1 question needs an answer" : "\(missing) questions need an answer").post()
            return
        }
        var answers: AssistantThread.Answers = [:]
        for question in AssistantThread.questions {
            let choice = choices[question.id]
            answers[question.id] = choice == AssistantThread.other
                ? AssistantThread.Answer(choice: nil, words: words[question.id]?.trimmingCharacters(in: .whitespacesAndNewlines))
                : AssistantThread.Answer(choice: choice, words: nil)
        }
        send(answers)
    }

    private func summary(_ answers: AssistantThread.Answers) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            ForEach(AssistantThread.questions) { question in
                let given = answers[question.id]
                VStack(alignment: .leading, spacing: 2) {
                    Text(question.text).font(.system(size: 12)).foregroundStyle(theme.muted)
                    Text(given?.words ?? question.options.first(where: { $0.id == given?.choice })?.label ?? "No answer").font(.system(size: 13))
                }
                .accessibilityElement(children: .combine)
            }
            HStack(spacing: 6) {
                SlantIcon.check.font(.system(size: 11, weight: .semibold)).accessibilityHidden(true)
                Text("Answers sent")
            }
            .font(.system(size: 12, weight: .medium))
            .foregroundStyle(theme.success)
        }
    }
}

/// The system clipboard, on iOS and macOS.
private enum Clipboard {
    @MainActor static func write(_ text: String) -> Bool {
        #if os(iOS)
        UIPasteboard.general.string = text
        return true
        #elseif os(macOS)
        NSPasteboard.general.clearContents()
        return NSPasteboard.general.setString(text, forType: .string)
        #else
        return false
        #endif
    }
}

#Preview {
    TUTNCard("Assistant") { AssistantThread() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
