/// Aftur's sheets that ask before they act, twin of the web `ConfirmDialog`
/// recipe (Slant's `Dialog`): a static specimen of the Discard draft alert
/// above two triggers. Discard draft is an `.alert`, the web's `alertdialog`:
/// its answers sit side by side, and its safe choice, Keep editing, is the
/// cancel button. New project is a `.sheet` with a name field. What each returns
/// lands in the status line, and any other way of closing counts as Keep
/// editing or Canceled.
import SwiftUI

public struct ConfirmDialog: View {
    @Environment(\.tutnTheme) private var theme
    @State private var showDiscard = false
    @State private var showCreate = false
    @State private var created: String?
    @State private var name = ""
    @State private var result = ""

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            specimen
            HStack(spacing: 8) {
                Button("Discard draft…") { showDiscard = true }.buttonStyle(WorkspaceButtonStyle())
                Button("New project…") { showCreate = true }.buttonStyle(WorkspaceButtonStyle())
            }
            Text(result.isEmpty ? "Nothing opened yet." : result)
                .font(.system(size: 12)).foregroundStyle(theme.muted)
                .accessibilityAddTraits(.updatesFrequently)
        }
        .alert("Discard draft?", isPresented: $showDiscard) {
            Button("Keep editing", role: .cancel) { result = "Kept editing." }
            Button("Discard draft", role: .destructive) { result = "Draft discarded." }
        } message: {
            Text("Your new ticket has unsaved changes.")
        }
        .sheet(isPresented: $showCreate, onDismiss: {
            result = created.map { "Project “\($0)” created." } ?? "Canceled."
            created = nil
            name = ""
        }) {
            createSheet
        }
    }

    /// A picture of the alert, not a control: hidden from VoiceOver, focus and
    /// taps. Its answers share the row in equal halves, as the alert's do.
    private var specimen: some View {
        let shape = RoundedRectangle(cornerRadius: theme.radius, style: .continuous)
        return VStack(alignment: .leading, spacing: 6) {
            Text("Discard draft?").font(.system(size: 16, weight: .semibold)).tracking(-0.16)
            Text("Your new ticket has unsaved changes.").font(.system(size: 13)).lineSpacing(3).foregroundStyle(theme.muted)
            HStack(spacing: 8) {
                Button {} label: { Text("Keep editing").frame(maxWidth: .infinity) }
                    .buttonStyle(WorkspaceButtonStyle()).focusable(false)
                Button {} label: { Text("Discard draft").frame(maxWidth: .infinity) }
                    .buttonStyle(WorkspaceButtonStyle(.danger)).focusable(false)
            }
            .padding(.top, 10)
        }
        .padding(20)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.lineStrong))
        .shadow(color: .black.opacity(0.3), radius: 12, y: 8)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private var createSheet: some View {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        return VStack(alignment: .leading, spacing: 16) {
            Text("New project").font(.system(size: 18, weight: .semibold)).accessibilityAddTraits(.isHeader)
            VStack(alignment: .leading, spacing: 6) {
                Text("Name").font(.system(size: 12)).foregroundStyle(theme.muted)
                TextField("Name", text: $name)
                    .textFieldStyle(.plain)
                    .font(.system(size: 14))
                    .workspaceField()
                    .onChange(of: name) { _, value in if value.count > 100 { name = String(value.prefix(100)) } }
                    .onSubmit { if !trimmed.isEmpty { create(trimmed) } }
            }
            HStack(spacing: 8) {
                Spacer(minLength: 0)
                Button("Cancel") { showCreate = false }.buttonStyle(WorkspaceButtonStyle())
                Button("Create project") { create(trimmed) }
                    .buttonStyle(WorkspaceButtonStyle(.primary))
                    .disabled(trimmed.isEmpty)
            }
        }
        .padding(22)
        .frame(minWidth: 320)
        .foregroundStyle(theme.text)
        .presentationDetents([.height(240)])
        .presentationBackground(theme.surface)
    }

    private func create(_ project: String) {
        created = project
        showCreate = false
    }
}

#Preview {
    TUTNCard("Dialog") { ConfirmDialog() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
