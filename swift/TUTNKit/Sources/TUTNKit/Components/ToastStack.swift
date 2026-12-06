import SwiftUI

/// Toasts stack newest first, dismiss themselves after a few seconds, and can be
/// closed by hand. Each new toast is announced to VoiceOver.
public struct ToastStack: View {
    struct Toast: Identifiable, Equatable {
        enum Kind { case success, info, error }
        let id = UUID()
        let kind: Kind
        let title: String
        let message: String
    }

    @Environment(\.tutnTheme) private var theme
    @State private var toasts: [Toast] = []

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 8) {
                Button("Success") { push(.success) }
                Button("Info") { push(.info) }
                Button("Error") { push(.error) }
            }
            .buttonStyle(.tutnSecondary)
            VStack(spacing: 8) {
                if toasts.isEmpty {
                    Text("Push a toast to see it here.")
                        .font(.system(size: 13))
                        .foregroundStyle(theme.muted)
                        .frame(maxWidth: .infinity, minHeight: 60)
                        .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
                            .strokeBorder(theme.line, style: StrokeStyle(lineWidth: 1, dash: [4, 3])))
                }
                ForEach(toasts) { toast in
                    ToastRow(toast: toast) { dismiss(toast) }
                        .transition(.asymmetric(insertion: .move(edge: .top).combined(with: .opacity), removal: .opacity))
                }
            }
        }
        .animation(.spring(duration: 0.3, bounce: 0.15), value: toasts)
    }

    private func push(_ kind: Toast.Kind) {
        let toast: Toast = switch kind {
        case .success: Toast(kind: .success, title: "Checkpoint saved", message: "TASK-24 is ready to hand off.")
        case .info: Toast(kind: .info, title: "Agent picked up the task", message: "Review bot started on PR #218.")
        case .error: Toast(kind: .error, title: "Upload failed", message: "model-weights.safetensors. Try again.")
        }
        toasts = Array(([toast] + toasts).prefix(3))
        AccessibilityNotification.Announcement("\(toast.title). \(toast.message)").post()
    }

    private func dismiss(_ toast: Toast) {
        toasts.removeAll { $0.id == toast.id }
    }
}

private struct ToastRow: View {
    @Environment(\.tutnTheme) private var theme
    let toast: ToastStack.Toast
    let onDismiss: () -> Void
    @State private var remaining: CGFloat = 1

    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            SlantedPixel(size: 8, color: toast.kind == .success ? theme.success : toast.kind == .error ? theme.danger : theme.accent)
                .padding(.top, 5)
            VStack(alignment: .leading, spacing: 2) {
                Text(toast.title).font(.system(size: 14, weight: .semibold))
                Text(toast.message).font(.system(size: 13)).foregroundStyle(theme.muted)
            }
            Spacer(minLength: 0)
            Button(action: onDismiss) { SlantIcon.x }
                .buttonStyle(.tutnGhost)
                .accessibilityLabel("Dismiss: \(toast.title)")
        }
        .padding(.leading, 12)
        .padding([.trailing, .vertical], 8)
        .background(theme.background, in: RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
        .overlay(alignment: .bottomLeading) {
            Rectangle().fill(theme.lineStrong).frame(height: 2)
                .scaleEffect(x: remaining, anchor: .leading)
        }
        .clipShape(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(theme.line))
        .onAppear { withAnimation(.linear(duration: 4)) { remaining = 0 } }
        // The task is cancelled if the toast is dismissed by hand first.
        .task {
            try? await Task.sleep(for: .seconds(4))
            if !Task.isCancelled { onDismiss() }
        }
    }
}

#Preview {
    TUTNCard("Toasts") { ToastStack() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
