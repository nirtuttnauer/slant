import SwiftUI

/// Agent sessions by hour. Tap or hover a bar to read its value; with focus,
/// the arrow keys (and Home / End) move between bars, and VoiceOver can adjust
/// the selection by swiping up or down.
public struct SessionsBarChart: View {
    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var selected = SessionsBarChart.peak
    @State private var grown = false

    public init() {}

    static let hours = ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"]
    static let sessions = [64, 38, 22, 96, 284, 431, 512, 603, 548, 417, 356, 189]
    static let peak = sessions.firstIndex(of: sessions.max() ?? 0) ?? 0
    static let total = sessions.reduce(0, +)

    public var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                Text(Self.total.formatted())
                    .font(.system(size: 20, weight: .semibold, design: .monospaced))
                    .foregroundStyle(theme.text)
                Text("sessions today")
                    .font(.system(size: 13))
                    .foregroundStyle(theme.muted)
                Spacer(minLength: 8)
                readout
            }
            bars
                .frame(height: 110)
            HStack {
                ForEach(["00:00", "06:00", "12:00", "18:00", "23:00"], id: \.self) { label in
                    Text(label)
                    if label != "23:00" { Spacer(minLength: 0) }
                }
            }
            .font(.system(size: 10, design: .monospaced))
            .foregroundStyle(theme.muted)
            .accessibilityHidden(true)
        }
        .onAppear {
            if reduceMotion { grown = true } else { withAnimation(.spring(duration: 0.6)) { grown = true } }
        }
    }

    private var readout: some View {
        HStack(spacing: 6) {
            Text("\(Self.hours[selected]):00").foregroundStyle(theme.muted)
            Text("\(Self.sessions[selected])").foregroundStyle(theme.text)
        }
        .font(.system(size: 11, weight: .medium, design: .monospaced))
        .padding(.horizontal, 7)
        .padding(.vertical, 3)
        .background(theme.background, in: RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous).strokeBorder(theme.lineStrong))
        .accessibilityHidden(true)
    }

    private var bars: some View {
        GeometryReader { proxy in
            let peakValue = CGFloat(Self.sessions[Self.peak])
            HStack(alignment: .bottom, spacing: 6) {
                ForEach(Self.sessions.indices, id: \.self) { index in
                    let height = max(3, CGFloat(Self.sessions[index]) / peakValue * (proxy.size.height - 8))
                    RoundedRectangle(cornerRadius: 2, style: .continuous)
                        .fill(index == selected ? theme.accent : theme.lineStrong)
                        .frame(height: grown ? height : 0)
                        .frame(maxWidth: .infinity)
                        .animation(reduceMotion ? nil : .spring(duration: 0.6).delay(Double(index) * 0.04), value: grown)
                        .contentShape(Rectangle())
                        .onTapGesture { selected = index }
                        .onHover { inside in if inside { selected = index } }
                }
            }
            .frame(maxHeight: .infinity, alignment: .bottom)
        }
        .focusable()
        .onKeyPress(keys: [.leftArrow, .rightArrow, .home, .end]) { press in
            switch press.key {
            case .leftArrow: selected = max(0, selected - 1)
            case .rightArrow: selected = min(Self.sessions.count - 1, selected + 1)
            case .home: selected = 0
            default: selected = Self.sessions.count - 1
            }
            return .handled
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Agent sessions by hour")
        .accessibilityValue("\(Self.hours[selected]):00, \(Self.sessions[selected]) sessions")
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: selected = min(Self.sessions.count - 1, selected + 1)
            case .decrement: selected = max(0, selected - 1)
            @unknown default: break
            }
        }
    }
}

#Preview {
    TUTNCard("Sessions by hour") { SessionsBarChart() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
