import SwiftUI

/// A disclosure list where one answer is open at a time.
public struct DisclosureList: View {
    private struct Question: Identifiable {
        var id: String { question }
        let question: String
        let answer: String
    }

    @Environment(\.tutnTheme) private var theme
    @State private var open: String? = "Does it work offline?"

    private let questions = [
        Question(question: "Does it work offline?",
                 answer: "Yes. Tasks and checkpoints live in a local project folder and sync when you reconnect."),
        Question(question: "Can agents share context?",
                 answer: "Every handoff carries the goal, what changed, and the next step, so the next session starts warm."),
        Question(question: "Where is my data stored?",
                 answer: "On your machine, in plain files you can read, back up, or put under version control."),
    ]

    public init() {}

    public var body: some View {
        VStack(spacing: 0) {
            ForEach(questions) { item in
                let expanded = open == item.id
                if item.id != questions.first?.id {
                    Rectangle().fill(theme.line).frame(height: 1)
                }
                VStack(alignment: .leading, spacing: 0) {
                    Button {
                        withAnimation(.snappy(duration: 0.3)) { open = expanded ? nil : item.id }
                    } label: {
                        HStack {
                            Text(item.question).font(.system(size: 14, weight: .medium))
                            Spacer()
                            SlantIcon.plus
                                .font(.system(size: 12, weight: .medium))
                                .foregroundStyle(expanded ? theme.accent : theme.muted)
                                .rotationEffect(.degrees(expanded ? 45 : 0))
                        }
                        .frame(minHeight: 42)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityValue(expanded ? "Expanded" : "Collapsed")
                    .accessibilityHint(expanded ? "Collapses the answer" : "Shows the answer")

                    if expanded {
                        Text(item.answer)
                            .font(.system(size: 13))
                            .lineSpacing(3)
                            .foregroundStyle(theme.muted)
                            .padding(.bottom, 12)
                            .transition(.opacity.combined(with: .move(edge: .top)))
                    }
                }
                .clipped()
            }
        }
    }
}

#Preview {
    TUTNCard("Disclosure") { DisclosureList() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
