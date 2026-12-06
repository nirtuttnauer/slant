import SwiftUI

/// Attachments uploading in place. In-progress files advance until done; the
/// failed one restarts from zero when retried.
public struct AttachmentList: View {
    @Environment(\.tutnTheme) private var theme
    @State private var files = AttachmentList.initial

    public init() {}

    struct Attachment: Identifiable {
        let name: String
        let type: String
        let size: String
        var progress: Int
        var failed = false
        var id: String { name }
        var done: Bool { !failed && progress >= 100 }
        var status: String { failed ? "Upload failed" : done ? "Uploaded" : "\(progress)%" }
    }

    static let initial = [
        Attachment(name: "agent-handoff.md", type: "MD", size: "12 KB", progress: 100),
        Attachment(name: "eval-results.csv", type: "CSV", size: "2.4 MB", progress: 38),
        Attachment(name: "model-weights.safetensors", type: "BIN", size: "1.8 GB", progress: 61, failed: true),
    ]

    private var uploading: Bool { files.contains { !$0.failed && $0.progress < 100 } }

    public var body: some View {
        VStack(spacing: 4) {
            ForEach($files) { $file in
                row(file) { file.failed = false; file.progress = 0 }
            }
        }
        // Restarts whenever uploading starts again, e.g. after a retry.
        .task(id: uploading) {
            while uploading {
                try? await Task.sleep(for: .milliseconds(140))
                guard !Task.isCancelled else { return }
                for index in files.indices where !files[index].failed && files[index].progress < 100 {
                    files[index].progress = min(100, files[index].progress + 4)
                }
            }
        }
    }

    private func row(_ file: Attachment, retry: @escaping () -> Void) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let barColor = file.failed ? theme.danger : file.done ? theme.success : theme.accent
        return HStack(alignment: .top, spacing: 12) {
            Text(file.type)
                .font(.system(size: 10, weight: .semibold, design: .monospaced))
                .foregroundStyle(theme.muted)
                .frame(width: 38, height: 38)
                .background(theme.background, in: shape)
                .overlay(shape.strokeBorder(theme.lineStrong))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 8) {
                    Text(file.name)
                        .font(.system(size: 13, weight: .medium))
                        .lineLimit(1)
                        .truncationMode(.middle)
                    Spacer(minLength: 0)
                    if file.failed {
                        Button("Retry", action: retry)
                            .buttonStyle(.plain)
                            .font(.system(size: 12, weight: .medium))
                            .foregroundStyle(theme.danger)
                            .padding(.horizontal, 8)
                            .frame(minHeight: 24)
                            .accessibilityLabel("Retry \(file.name)")
                    }
                }
                Text("\(file.size) · \(file.status)")
                    .font(.system(size: 11, design: .monospaced))
                    .foregroundStyle(file.failed ? theme.danger : theme.muted)
                track(progress: file.progress, color: barColor)
                    .accessibilityElement()
                    .accessibilityLabel("\(file.name) upload")
                    .accessibilityValue(file.status)
            }
        }
        .padding(10)
        .overlay(shape.strokeBorder(file.failed ? theme.danger.opacity(0.45) : .clear))
    }

    private func track(progress: Int, color: Color) -> some View {
        GeometryReader { proxy in
            ZStack(alignment: .leading) {
                Capsule().fill(theme.surfaceRaised)
                Capsule().fill(color)
                    .frame(width: proxy.size.width * CGFloat(progress) / 100)
                    .animation(.linear(duration: 0.2), value: progress)
            }
        }
        .frame(height: 4)
    }
}

#Preview {
    TUTNCard("Attachments") { AttachmentList() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
