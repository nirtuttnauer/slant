/// Aftur's review step: each completion criterion gets your verdict from a
/// three-way segmented control, the outcome can be accepted only once every one
/// is verified, and a note rides along when the task goes back to work. Once an
/// outcome is set the checks lock until Start over.
import SwiftUI

public struct ReviewChecks: View {
    fileprivate enum Verdict: String, CaseIterable {
        case unchecked = "Not checked", verified = "Verified by you", needsWork = "Needs work"

        var icon: SlantIcon {
            switch self {
            case .unchecked: .circle
            case .verified: .check
            case .needsWork: .circleAlert
            }
        }
    }

    private struct Outcome {
        let accepted: Bool
        let note: String
    }

    private static let criteria = [
        "Restart recovery restores the last checkpoint.",
        "The handoff names the next concrete step.",
        "Two agents writing at once lose no saved state.",
    ]

    @Environment(\.tutnTheme) private var theme
    @State private var checks = Array(repeating: Verdict.unchecked, count: ReviewChecks.criteria.count)
    @State private var note = ""
    @State private var noteOpen = false
    @State private var outcome: Outcome?

    public init() {}

    private var verified: Int { checks.filter { $0 == .verified }.count }
    private var ready: Bool { verified == Self.criteria.count }
    private var hint: String { ready ? "Every criterion is verified." : "Verify every criterion to accept." }

    public var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top, spacing: 12) {
                VStack(alignment: .leading, spacing: 0) {
                    Text("Completion criteria").font(.system(size: 14, weight: .semibold))
                    Text("Your checks verify the outcome.").font(.system(size: 13)).foregroundStyle(theme.muted)
                }
                Spacer(minLength: 0)
                WorkspaceCount("\(verified)/\(Self.criteria.count)").accessibilityHidden(true)
            }
            meter
            VStack(spacing: 0) {
                ForEach(Array(Self.criteria.enumerated()), id: \.offset) { index, criterion in
                    check(index, criterion)
                }
            }
            DisclosureGroup(isExpanded: $noteOpen) {
                TextField("Included when returning to work", text: $note, axis: .vertical)
                    .textFieldStyle(.plain)
                    .lineLimit(2...6)
                    .disabled(outcome != nil)
                    .workspaceField(vertical: 8)
                    .opacity(outcome != nil ? 0.6 : 1)
                    .accessibilityLabel("Review note")
                    .padding(.top, 8)
            } label: {
                Text("Add review note").font(.system(size: 12)).foregroundStyle(theme.muted)
            }
            if let outcome { result(outcome) } else { actions }
        }
        .font(.system(size: 13))
        .foregroundStyle(theme.text)
    }

    private var meter: some View {
        GeometryReader { proxy in
            ZStack(alignment: .leading) {
                RoundedRectangle(cornerRadius: 2).fill(theme.line)
                RoundedRectangle(cornerRadius: 2).fill(theme.accent)
                    .frame(width: proxy.size.width * CGFloat(verified) / CGFloat(Self.criteria.count))
            }
        }
        .frame(height: 4)
        .animation(.snappy(duration: 0.25), value: verified)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Criteria verified")
        .accessibilityValue("\(verified) of \(Self.criteria.count) verified")
    }

    private func check(_ index: Int, _ criterion: String) -> some View {
        let verdict = checks[index]
        return HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(criterion).lineSpacing(2)
                Text(verdict.rawValue)
                    .font(.system(size: 11, design: .monospaced))
                    .foregroundStyle(verdict == .verified ? theme.success : verdict == .needsWork ? theme.warning : theme.muted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .combine)
            VerdictPicker(label: criterion, selection: $checks[index])
                .disabled(outcome != nil)
        }
        .padding(.top, index == 0 ? 4 : 10)
        .padding(.bottom, 10)
        .overlay(alignment: .top) { if index > 0 { WorkspaceRule() } }
    }

    private var actions: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 8) {
                Button("Accept outcome") { outcome = Outcome(accepted: true, note: "all \(Self.criteria.count) criteria verified") }
                    .buttonStyle(WorkspaceButtonStyle(.primary))
                    .disabled(!ready)
                    .accessibilityHint(hint)
                Button("Return to work") { outcome = Outcome(accepted: false, note: note.trimmingCharacters(in: .whitespacesAndNewlines)) }
                    .buttonStyle(WorkspaceButtonStyle())
            }
            Text(hint).font(.system(size: 12)).foregroundStyle(theme.muted)
        }
    }

    private func result(_ outcome: Outcome) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let tone = outcome.accepted ? theme.success : theme.warning
        return HStack(spacing: 12) {
            (Text(outcome.accepted ? "Accepted" : "Returned to work").fontWeight(.semibold).foregroundStyle(tone)
                + Text(outcome.note.isEmpty ? "" : " · \(outcome.note)"))
                .frame(maxWidth: .infinity, alignment: .leading)
            Button("Start over") {
                checks = Array(repeating: .unchecked, count: Self.criteria.count)
                note = ""
                self.outcome = nil
            }
            .buttonStyle(WorkspaceButtonStyle(.ghost))
        }
        .padding(.leading, 12).padding([.vertical, .trailing], 8)
        .overlay(shape.strokeBorder(tone))
        .accessibilityElement(children: .contain)
    }
}

/// A three-way segmented control of icon-only segments: one radio group per
/// criterion, labelled by the criterion, each segment named by its verdict.
private struct VerdictPicker: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    var label: String
    @Binding var selection: ReviewChecks.Verdict

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        HStack(spacing: 2) {
            ForEach(ReviewChecks.Verdict.allCases, id: \.self) { verdict in segment(verdict) }
        }
        .padding(2)
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.lineStrong))
        .opacity(isEnabled ? 1 : 0.5)
        .focusable()
        .onKeyPress(keys: [.leftArrow, .rightArrow]) { press in
            let all = ReviewChecks.Verdict.allCases
            guard let index = all.firstIndex(of: selection) else { return .ignored }
            selection = all[(index + (press.key == .rightArrow ? 1 : all.count - 1)) % all.count]
            return .handled
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private func segment(_ verdict: ReviewChecks.Verdict) -> some View {
        let selected = selection == verdict
        let tone = verdict == .verified ? theme.success : verdict == .needsWork ? theme.warning : nil
        let shape = RoundedRectangle(cornerRadius: max(theme.smallRadius - 2, 0), style: .continuous)
        return Button { selection = verdict } label: {
            verdict.icon
                .font(.system(size: 12, weight: .semibold))
                .foregroundStyle(selected ? tone ?? theme.text : theme.muted)
                .frame(width: 28, height: 24)
                .background {
                    if selected, let tone {
                        shape.fill(theme.surface).overlay(shape.fill(tone.opacity(0.18)))
                    } else if selected {
                        shape.fill(theme.surfaceRaised).overlay(shape.strokeBorder(theme.lineStrong))
                    }
                }
                .contentShape(shape)
        }
        .buttonStyle(.plain)
        .help(verdict.rawValue)
        .accessibilityLabel(verdict.rawValue)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

#Preview {
    TUTNCard("Review checks") { ReviewChecks() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
