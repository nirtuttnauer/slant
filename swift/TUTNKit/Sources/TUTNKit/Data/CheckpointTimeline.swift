import SwiftUI

/// An agent task's checkpoint history. Merging completes the final step;
/// Undo puts it back to waiting.
public struct CheckpointTimeline: View {
    @Environment(\.tutnTheme) private var theme
    @State private var merged = false

    public init() {}

    struct Step: Identifiable {
        let title: String
        let meta: String
        let time: String
        let done: Bool
        var id: String { title }
    }

    static let history = [
        Step(title: "Task created", meta: "From the backlog", time: "2h ago", done: true),
        Step(title: "Checkpoint saved", meta: "3 files · next step recorded", time: "1h ago", done: true),
        Step(title: "Review requested", meta: "Handoff sent to the reviewer", time: "48m ago", done: true),
        Step(title: "Checks passed", meta: "42 tests · lint clean", time: "12m ago", done: true),
    ]

    private var steps: [Step] {
        Self.history + [merged
            ? Step(title: "Merged", meta: "Into main", time: "just now", done: true)
            : Step(title: "Merge", meta: "Waiting for you", time: "—", done: false)]
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 6) {
                Text("TASK-24")
                    .font(.system(size: 12, design: .monospaced))
                    .foregroundStyle(theme.muted)
                Text("Persist agent checkpoints")
                    .font(.system(size: 14, weight: .medium))
            }
            VStack(alignment: .leading, spacing: 0) {
                ForEach(Array(steps.enumerated()), id: \.element.id) { index, step in
                    row(step, last: index == steps.count - 1)
                }
            }
            HStack(spacing: 8) {
                Button(merged ? "Merged" : "Merge") {
                    withAnimation(.spring(duration: 0.4)) { merged = true }
                }
                .buttonStyle(.tutnPrimary)
                .disabled(merged)
                if merged {
                    Button("Undo") {
                        withAnimation(.spring(duration: 0.4)) { merged = false }
                    }
                    .buttonStyle(.tutnGhost)
                }
            }
        }
    }

    private func row(_ step: Step, last: Bool) -> some View {
        HStack(alignment: .top, spacing: 10) {
            node(done: step.done)
                .frame(width: 14, alignment: .leading)
            VStack(alignment: .leading, spacing: 1) {
                Text(step.title)
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(step.done ? theme.text : theme.muted)
                Text(step.meta)
                    .font(.system(size: 12))
                    .foregroundStyle(theme.muted)
            }
            Spacer(minLength: 8)
            Text(step.time)
                .font(.system(size: 11, design: .monospaced))
                .foregroundStyle(theme.muted)
        }
        .padding(.bottom, 14)
        // The rail joining each node to the next.
        .background(alignment: .topLeading) {
            if !last {
                Rectangle()
                    .fill(theme.lineStrong)
                    .frame(width: 1)
                    .padding(.top, 14)
                    .offset(x: 6)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityValue(step.done ? "Done" : "Waiting")
    }

    /// A slanted square: filled once the step is done, outlined while waiting.
    private func node(done: Bool) -> some View {
        let shape = RoundedRectangle(cornerRadius: 2, style: .continuous)
        return shape
            .fill(done ? theme.accent : .clear)
            .overlay(shape.strokeBorder(done ? theme.accent : theme.lineStrong, lineWidth: 1.5))
            .frame(width: 10, height: 10)
            .transformEffect(tutnSlant(width: 10))
            .padding(.top, 4)
            .padding(.leading, 1)
    }
}

#Preview {
    TUTNCard("Checkpoint timeline") { CheckpointTimeline() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
