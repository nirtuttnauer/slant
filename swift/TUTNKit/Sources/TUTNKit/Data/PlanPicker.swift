import SwiftUI

/// Three plans as a single-choice group. Click or tap a plan, or use the arrow
/// keys while the group has focus; the button follows the choice.
public struct PlanPicker: View {
    @Environment(\.tutnTheme) private var theme
    @State private var chosen = "studio"

    public init() {}

    struct Plan: Identifiable {
        let id: String
        let name: String
        let price: String
        let note: String
    }

    static let plans = [
        Plan(id: "solo", name: "Solo", price: "Free", note: "One workspace, local checkpoints"),
        Plan(id: "studio", name: "Studio", price: "$12", note: "Unlimited workspaces, shared memory"),
        Plan(id: "team", name: "Team", price: "$29", note: "Shared libraries and review"),
    ]

    private var chosenPlan: Plan { Self.plans.first { $0.id == chosen } ?? Self.plans[0] }

    public var body: some View {
        VStack(spacing: 14) {
            VStack(spacing: 6) {
                ForEach(Self.plans) { plan in
                    option(plan)
                }
            }
            .focusable()
            .onKeyPress(keys: [.upArrow, .downArrow, .leftArrow, .rightArrow]) { press in
                let index = Self.plans.firstIndex { $0.id == chosen } ?? 0
                let step = press.key == .upArrow || press.key == .leftArrow ? -1 : 1
                chosen = Self.plans[(index + step + Self.plans.count) % Self.plans.count].id
                return .handled
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel("Choose a plan")

            Button("Continue with \(chosenPlan.name)") {}
                .buttonStyle(.tutnPrimary)
                .frame(maxWidth: .infinity)
        }
    }

    private func option(_ plan: Plan) -> some View {
        let selected = plan.id == chosen
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let radio = RoundedRectangle(cornerRadius: 3, style: .continuous)
        return Button {
            withAnimation(.easeOut(duration: 0.2)) { chosen = plan.id }
        } label: {
            HStack(spacing: 12) {
                radio
                    .fill(selected ? theme.accent : .clear)
                    .overlay(radio.strokeBorder(selected ? theme.accent : theme.lineStrong, lineWidth: 1.5))
                    .frame(width: 12, height: 12)
                    .transformEffect(tutnSlant(width: 12))
                VStack(alignment: .leading, spacing: 1) {
                    Text(plan.name).font(.system(size: 13, weight: .semibold))
                    Text(plan.note).font(.system(size: 12)).foregroundStyle(theme.muted)
                }
                Spacer(minLength: 8)
                HStack(alignment: .firstTextBaseline, spacing: 1) {
                    Text(plan.price).font(.system(size: 15, weight: .semibold, design: .monospaced))
                    if plan.price != "Free" {
                        Text("/mo").font(.system(size: 11)).foregroundStyle(theme.muted)
                    }
                }
            }
            .padding(12)
            .contentShape(shape)
            .background(shape.fill(selected ? theme.accentSoft : .clear))
            .overlay(shape.strokeBorder(selected ? theme.accent : theme.line))
        }
        .buttonStyle(.plain)
        .foregroundStyle(theme.text)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

#Preview {
    TUTNCard("Plan picker") { PlanPicker() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
