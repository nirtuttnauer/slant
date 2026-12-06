import SwiftUI

/// Settings switches with a slanted pixel knob.
public struct SettingsSwitches: View {
    private struct Setting: Identifiable {
        let id: String
        let label: String
        let hint: String
    }

    @Environment(\.tutnTheme) private var theme
    @State private var on = ["sync": true, "notify": false, "offline": true]

    private let settings = [
        Setting(id: "sync", label: "Sync checkpoints", hint: "Keep progress in the project folder"),
        Setting(id: "notify", label: "Notify on review", hint: "When an agent hands work back"),
        Setting(id: "offline", label: "Work offline", hint: "Queue changes until you reconnect"),
    ]

    public init() {}

    public var body: some View {
        VStack(spacing: 0) {
            ForEach(settings) { setting in
                if setting.id != settings.first?.id {
                    Rectangle().fill(theme.line).frame(height: 1)
                }
                Toggle(isOn: binding(for: setting.id)) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(setting.label).font(.system(size: 14, weight: .medium))
                        Text(setting.hint).font(.system(size: 12)).foregroundStyle(theme.muted)
                    }
                }
                .toggleStyle(PixelSwitchStyle())
                .padding(.vertical, 10)
            }
        }
    }

    private func binding(for key: String) -> Binding<Bool> {
        Binding(get: { on[key] ?? false }, set: { on[key] = $0 })
    }
}

/// A switch whose knob is the slanted pixel. The label sits on the left.
private struct PixelSwitchStyle: ToggleStyle {
    @Environment(\.tutnTheme) private var theme

    func makeBody(configuration: Configuration) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius + 2, style: .continuous)
        return HStack(spacing: 16) {
            configuration.label
            Spacer(minLength: 0)
            ZStack(alignment: configuration.isOn ? .trailing : .leading) {
                shape.fill(configuration.isOn ? theme.accent : theme.surfaceRaised)
                shape.strokeBorder(configuration.isOn ? theme.accent : theme.lineStrong)
                SlantedPixel(size: 14, color: configuration.isOn ? theme.accentText : theme.muted)
                    .padding(.horizontal, 4)
            }
            .frame(width: 40, height: 22)
            .contentShape(shape)
            .onTapGesture {
                withAnimation(.snappy(duration: 0.25)) { configuration.isOn.toggle() }
            }
        }
    }
}

#Preview {
    TUTNCard("Switches") { SettingsSwitches() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
