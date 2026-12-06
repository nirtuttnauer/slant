/// Aftur's ticket: a header with the copy-prompt action, an editable title, a
/// status menu beside its save state, the description and completion criteria,
/// and the history that every status change adds to. Copy prompt is off in
/// Backlog and Canceled; a ticket in review offers Accept outcome and Return to
/// work; Reset demo, on the History tab, restores the starting ticket.
import SwiftUI

public struct TicketPanel: View {
    private struct Ticket {
        var title = "Persist agent checkpoints"
        var status = TaskStatus.inReview
        var description = "Save progress so every new chat starts with the next step."
        let criteria = ["The intended behavior is verified.", "The next step is recorded."]
        let checkpoint = "Saved task progress and verified restart recovery."
        let next = "Review the saved handoff and accept the outcome."
        var history = ["Demo agent saved a checkpoint."]
    }

    private enum Pane: String, CaseIterable { case overview = "Overview", history = "History & evidence" }
    private enum Field: Hashable { case title, description }

    @Environment(\.tutnTheme) private var theme
    @FocusState private var focus: Field?
    @State private var ticket = Ticket()
    @State private var pane = Pane.overview
    @State private var editing = false
    @State private var feedback = "Saved"
    @State private var copied = false
    @State private var isOpen = true
    @State private var updateOpen = false
    @State private var nextOpen = false

    public init() {}

    public var body: some View {
        if isOpen { content } else { closed }
    }

    private var copyable: Bool { ![.backlog, .canceled].contains(ticket.status) && !ticket.title.trimmingCharacters(in: .whitespaces).isEmpty }

    private var closed: some View {
        VStack(spacing: 12) {
            Text("Ticket closed.")
                .font(.system(size: 13)).foregroundStyle(theme.muted)
                .frame(maxWidth: .infinity).padding(.vertical, 20)
                .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(theme.line, style: StrokeStyle(lineWidth: 1, dash: [4, 3])))
            Button("Reopen TASK-24") { isOpen = true }.buttonStyle(WorkspaceButtonStyle())
        }
        .padding(.vertical, 24)
    }

    private var content: some View {
        VStack(alignment: .leading, spacing: 12) {
            header
            titleField
            HStack(spacing: 8) {
                StatusMenu(status: ticket.status, task: "TASK-24") { move($0, $1) }.padding(.leading, -8)
                Spacer(minLength: 0)
                Label { Text(feedback) } icon: { SlantIcon.check }.font(.system(size: 12)).foregroundStyle(theme.muted)
            }
            .padding(.top, -4)
            if ticket.status == .backlog { approval }
            properties
            WorkspaceTabs(label: "Ticket sections", selection: $pane)
            ScrollView { paneBody.frame(maxWidth: .infinity, alignment: .leading).padding(2) }
                .frame(maxHeight: 280)
                .accessibilityElement(children: .contain)
                .accessibilityLabel(pane.rawValue)
            if ticket.status == .inReview { actions }
        }
        .font(.system(size: 13))
        .foregroundStyle(theme.text)
        .task(id: copied) {
            guard copied else { return }
            try? await Task.sleep(for: .seconds(1.8))
            copied = false
        }
        .onChange(of: focus) { old, _ in if old != nil { commit() } }
    }

    private var header: some View {
        HStack(spacing: 8) {
            Button { isOpen = false } label: {
                SlantIcon.x.font(.system(size: 12, weight: .medium)).foregroundStyle(theme.muted)
                    .frame(width: 32, height: 32).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Close ticket")
            Text("Tickets › TASK-24")
                .font(.system(size: 11, design: .monospaced)).foregroundStyle(theme.muted).lineLimit(1)
            Spacer(minLength: 0)
            Button(action: copy) {
                HStack(spacing: 6) {
                    (copied ? SlantIcon.check : .copy).font(.system(size: 12))
                    Text(copied ? "Copied" : "Copy prompt")
                }
                .fixedSize()
            }
            .buttonStyle(WorkspaceButtonStyle(.primary, height: 30))
            .disabled(!copyable)
            .help(ticket.status == .backlog ? "Approve scope before copying an execution prompt." : "")
        }
    }

    private var titleField: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let binding = Binding(get: { ticket.title }, set: { ticket.title = $0.replacingOccurrences(of: "\n", with: " "); touch() })
        return TextField("Ticket title", text: binding, axis: .vertical)
            .textFieldStyle(.plain)
            .font(.system(size: 18, weight: .semibold))
            .focused($focus, equals: .title)
            .focusEffectDisabled()
            .padding(.horizontal, 6).padding(.vertical, 4)
            .background(focus == .title ? theme.background : .clear, in: shape)
            .overlay(alignment: .bottom) { Rectangle().fill(theme.accent).frame(height: focus == .title ? 2 : 0) }
            .clipShape(shape)
            .padding(.horizontal, -6)
            .accessibilityLabel("Ticket title")
    }

    private var approval: some View {
        HStack(spacing: 12) {
            Button("Approve scope") { move("Approve scope", .ready) }.buttonStyle(WorkspaceButtonStyle(.primary))
            Text("Proposed scope · awaiting your approval").font(.system(size: 12)).foregroundStyle(theme.muted)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 12).padding(.vertical, 10)
        .background(theme.background, in: RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(theme.line))
    }

    private var properties: some View {
        HStack(alignment: .top, spacing: 12) {
            property("Repository", "Project-wide")
            property("Source", "Agent continuity PRD")
        }
        .padding(.vertical, 12)
        .overlay(alignment: .top) { WorkspaceRule() }
        .overlay(alignment: .bottom) { WorkspaceRule() }
    }

    private func property(_ term: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(term.uppercased()).font(.system(size: 11, weight: .medium, design: .monospaced)).tracking(1.1).foregroundStyle(theme.muted)
            Label { Text(value) } icon: { SlantIcon.folder }.font(.system(size: 12))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder private var paneBody: some View {
        switch pane {
        case .overview:
            VStack(alignment: .leading, spacing: 14) {
                section("Description") {
                    if editing {
                        TextField("Task description", text: Binding(get: { ticket.description }, set: { ticket.description = $0; touch() }), axis: .vertical)
                            .textFieldStyle(.plain)
                            .lineLimit(3...8)
                            .focused($focus, equals: .description)
                            .workspaceField(focused: focus == .description, vertical: 8)
                    } else {
                        Text(ticket.description).foregroundStyle(theme.muted)
                    }
                    Button(editing ? "Read description" : "Edit description") { editing.toggle() }
                        .buttonStyle(WorkspaceButtonStyle(.quiet, height: 26, size: 12))
                }
                section("Completion criteria") {
                    ForEach(ticket.criteria, id: \.self) { line in
                        HStack(alignment: .top, spacing: 8) {
                            RoundedRectangle(cornerRadius: 2.5, style: .continuous).strokeBorder(theme.lineStrong, lineWidth: 1.5)
                                .frame(width: 11, height: 11).transformEffect(tutnSlant(width: 11)).padding(.top, 3)
                                .accessibilityHidden(true)
                            Text(line).foregroundStyle(theme.muted)
                        }
                    }
                }
                DisclosureGroup(isExpanded: $updateOpen) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Demo agent · Saved checkpoint").font(.system(size: 12))
                        Text(ticket.checkpoint)
                        DisclosureGroup(isExpanded: $nextOpen) { Text(ticket.next) } label: { Text("Next step").font(.system(size: 12, weight: .semibold)) }
                    }
                    .foregroundStyle(theme.muted)
                    .padding(.top, 6)
                } label: {
                    Text("Last update").font(.system(size: 12, weight: .semibold))
                }
            }
        case .history:
            VStack(alignment: .leading, spacing: 14) {
                section("History") {
                    ForEach(Array(ticket.history.enumerated()), id: \.offset) { index, line in
                        Text(line).font(.system(size: 12)).foregroundStyle(theme.muted)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(.top, index == 0 ? 0 : 8)
                            .overlay(alignment: .top) { if index > 0 { WorkspaceRule() } }
                    }
                }
                section("Saved checkpoint") { Text(ticket.checkpoint).foregroundStyle(theme.muted) }
                Button(action: reset) {
                    HStack(spacing: 6) {
                        SlantIcon.undo.font(.system(size: 11, weight: .medium))
                        Text("Reset demo")
                    }
                }
                .buttonStyle(WorkspaceButtonStyle(.quiet, height: 26, size: 12))
            }
        }
    }

    private func section<Body: View>(_ title: String, @ViewBuilder _ body: () -> Body) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.system(size: 12, weight: .semibold)).accessibilityAddTraits(.isHeader)
            body()
        }
    }

    private var actions: some View {
        let moves = TaskStatus.inReview.transitions
        return HStack(spacing: 8) {
            ForEach(Array(moves.enumerated()), id: \.offset) { index, item in
                Button(item.label) { move(item.label, item.to) }.buttonStyle(WorkspaceButtonStyle(index == 0 ? .primary : .secondary))
            }
        }
        .padding(.top, 12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .overlay(alignment: .top) { WorkspaceRule() }
    }

    private func touch() {
        feedback = "Unsaved changes"
        copied = false
    }

    private func reset() {
        ticket = Ticket()
        pane = .overview
        editing = false
        updateOpen = false
        nextOpen = false
        feedback = "Saved"
        copied = false
    }

    private func commit() {
        feedback = ticket.title.trimmingCharacters(in: .whitespaces).isEmpty ? "Add a ticket title before saving." : "Saved"
    }

    private func move(_ label: String, _ to: TaskStatus) {
        ticket.status = to
        ticket.history.insert("\(label) · Demo editor", at: 0)
        feedback = "Saved"
        copied = false
    }

    private func copy() {
        let text = "TASK-24: \(ticket.title)\nGoal: \(ticket.description)\nStatus: \(ticket.status.label)\nCompletion criteria:\n\(ticket.criteria.joined(separator: "\n"))\nLast update: \(ticket.checkpoint)\nNext: \(ticket.next)"
        #if canImport(UIKit)
        UIPasteboard.general.string = text
        copied = true
        #elseif canImport(AppKit)
        NSPasteboard.general.clearContents()
        copied = NSPasteboard.general.setString(text, forType: .string)
        if !copied { feedback = "Clipboard unavailable." }
        #else
        feedback = "Clipboard unavailable."
        #endif
    }
}

#Preview {
    TUTNCard("Ticket panel") { TicketPanel() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
