import SwiftUI

/// An avatar stack with presence dots. Invite adds the next teammate.
public struct PresenceStack: View {
    struct Person: Identifiable, Hashable {
        enum Status: String { case online, away, offline }
        let initials: String
        let name: String
        let status: Status
        var id: String { initials }
    }

    @Environment(\.tutnTheme) private var theme
    @State private var people: [Person] = [
        Person(initials: "AK", name: "Ada K.", status: .online),
        Person(initials: "ML", name: "Milo L.", status: .online),
        Person(initials: "JR", name: "Juno R.", status: .away),
    ]
    @State private var others = 12

    private let invitees = [
        Person(initials: "TS", name: "Tal S.", status: .online),
        Person(initials: "OB", name: "Omer B.", status: .away),
        Person(initials: "NP", name: "Noa P.", status: .online),
    ]

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 12) {
                HStack(spacing: -8) {
                    ForEach(Array(people.enumerated()), id: \.element.id) { index, person in
                        avatar(person, tinted: index % 3 == 1)
                            .transition(.scale(scale: 0.6).combined(with: .opacity))
                    }
                }
                Text("and \(others) others")
                    .font(.system(size: 13))
                    .foregroundStyle(theme.muted)
                    .contentTransition(.numericText())
            }
            HStack {
                Text("\(people.filter { $0.status == .online }.count) online now")
                    .font(.system(size: 13))
                    .foregroundStyle(theme.muted)
                Spacer()
                Button(action: invite) { Label { Text("Invite") } icon: { SlantIcon.userPlus } }
                    .buttonStyle(.tutnSecondary)
            }
        }
        .animation(.spring(duration: 0.35, bounce: 0.2), value: people)
        .animation(.easeOut, value: others)
    }

    private func avatar(_ person: Person, tinted: Bool) -> some View {
        Text(person.initials)
            .font(.system(size: 11, weight: .semibold, design: .monospaced))
            .foregroundStyle(tinted ? theme.accent : theme.text)
            .frame(width: 34, height: 34)
            .background(Circle().fill(tinted ? theme.accentSoft : theme.surfaceRaised))
            .background(Circle().fill(theme.surface).padding(-2))
            .overlay(alignment: .bottomTrailing) {
                ZStack {
                    SlantedPixel(size: 13, color: theme.surface)
                    SlantedPixel(size: 8, color: color(for: person.status))
                }
                .offset(x: 2, y: 2)
            }
            .accessibilityElement()
            .accessibilityLabel("\(person.name), \(person.status.rawValue)")
    }

    private func color(for status: Person.Status) -> Color {
        switch status {
        case .online: theme.success
        case .away: theme.warning
        case .offline: theme.muted
        }
    }

    private func invite() {
        if let next = invitees.first(where: { !people.contains($0) }) {
            people.append(next)
        } else {
            others += 1
        }
    }
}

#Preview {
    TUTNCard("Presence") { PresenceStack() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
