/// Aftur's feedback sheet, twin of the web `Feedback` recipe (Slant's `Dialog`
/// around a `Textarea` well): a button presents a `.sheet` whose body is a
/// well recessed into it, the page colour with an inner hairline round a
/// borderless `TextEditor`, and the character count in the well's bottom row.
/// Under the well sits Include a screenshot; Send stays disabled while the text
/// is blank. What happened lands in the status line: sent, or discarded when
/// the sheet closes any other way with text in it. An empty sheet closes
/// without a word.
import SwiftUI

public struct FeedbackSheet: View {
    @Environment(\.tutnTheme) private var theme
    @State private var showSheet = false
    @State private var text = ""
    @State private var screenshot = false
    @State private var sent = false
    @State private var result = ""

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Button("Send feedback…") { showSheet = true }.buttonStyle(WorkspaceButtonStyle())
            Text(result.isEmpty ? "Nothing sent yet." : result)
                .font(.system(size: 12)).foregroundStyle(theme.muted)
                .accessibilityAddTraits(.updatesFrequently)
        }
        .sheet(isPresented: $showSheet, onDismiss: finish) {
            FeedbackForm(text: $text, screenshot: $screenshot, onCancel: { showSheet = false }) {
                sent = true
                showSheet = false
            }
        }
    }

    /// Send thanks you; any other close discards the draft, when there is one.
    private func finish() {
        if sent { result = "Thanks, your feedback was sent." }
        else if !FeedbackForm.isBlank(text) { result = "Feedback discarded." }
        sent = false
        text = ""
        screenshot = false
    }
}

/// The sheet, with focus of its own so the text takes it on appearing.
private struct FeedbackForm: View {
    static let limit = 500
    /// Within this many characters of the limit the count turns to the warning
    /// colour and, once typing pauses, VoiceOver hears what is left.
    static let near = 50

    static func isBlank(_ text: String) -> Bool { text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }

    @Environment(\.tutnTheme) private var theme
    @Binding var text: String
    @Binding var screenshot: Bool
    var onCancel: () -> Void
    var onSend: () -> Void
    @FocusState private var focused: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("Send feedback").font(.system(size: 18, weight: .semibold)).accessibilityAddTraits(.isHeader)
            VStack(alignment: .leading, spacing: 6) {
                Text("Your feedback").font(.system(size: 12)).foregroundStyle(theme.muted).accessibilityHidden(true)
                well
            }
            Toggle("Include a screenshot", isOn: $screenshot).toggleStyle(FeedbackCheckboxStyle())
            HStack(spacing: 8) {
                Spacer(minLength: 0)
                Button("Cancel", action: onCancel)
                    .buttonStyle(WorkspaceButtonStyle())
                    .keyboardShortcut(.cancelAction)
                // Return is a new line in the text; Command-Return sends.
                Button("Send", action: onSend)
                    .buttonStyle(WorkspaceButtonStyle(.primary))
                    .keyboardShortcut(.return, modifiers: .command)
                    .disabled(Self.isBlank(text))
            }
        }
        .padding(22)
        .frame(minWidth: 360)
        .foregroundStyle(theme.text)
        .presentationDetents([.height(400)])
        .presentationBackground(theme.surface)
        .onAppear { focused = true }
    }

    /// The well: the page colour with a soft inner shadow along its top, an
    /// inner hairline, and the accent edge underneath while the text has focus.
    private var well: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let count = text.count
        let left = Self.limit - count
        return VStack(alignment: .trailing, spacing: 2) {
            TextEditor(text: $text)
                .font(.system(size: 13))
                .lineSpacing(3)
                .scrollContentBackground(.hidden)
                .focused($focused)
                .focusEffectDisabled()
                .frame(minHeight: 96, maxHeight: 200)
                .overlay(alignment: .topLeading) { if text.isEmpty { placeholder } }
                .onChange(of: text) { _, value in
                    if value.count > Self.limit { text = String(value.prefix(Self.limit)) }
                }
                .accessibilityLabel("Your feedback")
                .accessibilityHint("\(count) of \(Self.limit) characters")
            Text("\(count) / \(Self.limit)")
                .font(.system(size: 11, design: .monospaced))
                .monospacedDigit()
                .foregroundStyle(left <= Self.near ? theme.warning : theme.muted)
                .accessibilityHidden(true)
        }
        .padding(.horizontal, 8)
        .padding(.top, 4)
        .padding(.bottom, 8)
        .background(shape.fill(theme.background.shadow(.inner(color: .black.opacity(0.35), radius: 3, y: 2))))
        .overlay(alignment: .bottom) { Rectangle().fill(theme.accent).frame(height: focused ? 2 : 0) }
        .clipShape(shape)
        .overlay(shape.strokeBorder(theme.lineStrong))
        // Near the limit, what is left is read out once typing pauses, never on every key.
        .task(id: left <= Self.near ? left : nil) {
            guard left <= Self.near else { return }
            try? await Task.sleep(for: .milliseconds(600))
            guard !Task.isCancelled else { return }
            AccessibilityNotification.Announcement(left == 0 ? "No characters left" : left == 1 ? "1 character left" : "\(left) characters left").post()
        }
    }

    /// The hint inside the empty editor, set where the editor puts its first line.
    private var placeholder: some View {
        Text("What should we improve?")
            .font(.system(size: 13))
            .foregroundStyle(theme.muted)
            .padding(.leading, 5)
            #if os(iOS)
            .padding(.top, 8)
            #endif
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

/// A checkbox whose box is the slanted pixel: filled with the accent and a
/// check when on. VoiceOver gets a standard toggle.
private struct FeedbackCheckboxStyle: ToggleStyle {
    @Environment(\.tutnTheme) private var theme

    func makeBody(configuration: Configuration) -> some View {
        let box = RoundedRectangle(cornerRadius: 3.5, style: .continuous)
        return Button { configuration.isOn.toggle() } label: {
            HStack(spacing: 10) {
                box.fill(configuration.isOn ? theme.accent : theme.background)
                    .overlay(box.strokeBorder(configuration.isOn ? theme.accent : theme.lineStrong, lineWidth: 1.5))
                    .overlay {
                        if configuration.isOn {
                            SlantIcon.check.upright.font(.system(size: 9, weight: .heavy)).foregroundStyle(theme.accentText)
                        }
                    }
                    .frame(width: 16, height: 16)
                    .transformEffect(tutnSlant(width: 16))
                configuration.label.font(.system(size: 13))
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(theme.text)
        .accessibilityRepresentation {
            Toggle(isOn: configuration.$isOn) { configuration.label }
        }
    }
}

#Preview {
    TUTNCard("Feedback") { FeedbackSheet() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
