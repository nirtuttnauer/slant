import SwiftUI

/// A multi-step progress: Plan, Build, Review, Ship. Completed steps are
/// checked; the current one carries the slanted pixel.
public struct ProgressStepper: View {
    private struct Step: Identifiable {
        let name: String
        let detail: String
        var id: String { name }
    }

    private enum StepState: String { case complete, current, upcoming }

    @Environment(\.tutnTheme) private var theme
    @State private var current = 1

    private let steps = [
        Step(name: "Plan", detail: "Goal and checks agreed"),
        Step(name: "Build", detail: "Agent works from the checkpoint"),
        Step(name: "Review", detail: "You approve the outcome"),
        Step(name: "Ship", detail: "Merged and released"),
    ]

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(Array(steps.enumerated()), id: \.element.id) { index, step in
                    row(step, state: state(at: index), isLast: index == steps.count - 1)
                }
            }
            HStack {
                Button("Back") { current = max(0, current - 1) }
                    .buttonStyle(.tutnGhost)
                    .disabled(current == 0)
                Spacer()
                if current == steps.count {
                    Button("Start again") { current = 0 }.buttonStyle(.tutnSecondary)
                } else {
                    Button(current == steps.count - 1 ? "Ship it" : "Next") { current += 1 }.buttonStyle(.tutnPrimary)
                }
            }
            Text(current == steps.count ? "All steps complete." : "Step \(current + 1) of \(steps.count): \(steps[current].name)")
                .font(.system(size: 13))
                .foregroundStyle(theme.muted)
        }
        .animation(.spring(duration: 0.3, bounce: 0.1), value: current)
    }

    private func state(at index: Int) -> StepState {
        index < current ? .complete : index == current ? .current : .upcoming
    }

    private func row(_ step: Step, state: StepState, isLast: Bool) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return HStack(alignment: .top, spacing: 12) {
            VStack(spacing: 0) {
                ZStack {
                    shape.fill(state == .complete ? theme.accent : theme.background)
                    shape.strokeBorder(state == .upcoming ? theme.lineStrong : theme.accent)
                    if state == .complete {
                        SlantIcon.check.font(.system(size: 10, weight: .bold)).foregroundStyle(theme.accentText)
                    } else if state == .current {
                        SlantedPixel(size: 8)
                    }
                }
                .frame(width: 22, height: 22)
                if !isLast {
                    Rectangle().fill(state == .complete ? theme.accent : theme.line).frame(width: 1).frame(minHeight: 20)
                }
            }
            VStack(alignment: .leading, spacing: 2) {
                Text(step.name)
                    .font(.system(size: 14, weight: .medium))
                    .foregroundStyle(state == .upcoming ? theme.muted : theme.text)
                Text(step.detail).font(.system(size: 13)).foregroundStyle(theme.muted)
            }
            .padding(.bottom, isLast ? 0 : 12)
        }
        .accessibilityElement(children: .combine)
        .accessibilityValue(state.rawValue)
        .accessibilityAddTraits(state == .current ? .isSelected : [])
    }
}

#Preview {
    TUTNCard("Progress steps") { ProgressStepper() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
