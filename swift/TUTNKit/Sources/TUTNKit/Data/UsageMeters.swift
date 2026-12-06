import SwiftUI

/// A continuous meter and a pixel-segment meter whose value steps up and down.
public struct UsageMeters: View {
    @Environment(\.tutnTheme) private var theme
    @State private var storage = 18

    public init() {}

    private let upload = 72
    private let segments = 20

    public var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            meter("Upload", value: upload) {
                GeometryReader { proxy in
                    ZStack(alignment: .leading) {
                        Capsule().fill(theme.surfaceRaised)
                        Capsule().fill(theme.accent).frame(width: proxy.size.width * CGFloat(upload) / 100)
                    }
                }
                .frame(height: 4)
            }
            meter("Storage", value: storage) {
                let lit = Int((Double(storage) / 100 * Double(segments)).rounded())
                HStack(spacing: 3) {
                    ForEach(0..<segments, id: \.self) { index in
                        RoundedRectangle(cornerRadius: 2, style: .continuous)
                            .fill(index < lit ? theme.accent : theme.surfaceRaised)
                            .aspectRatio(1 / 1.6, contentMode: .fit)
                            .transformEffect(tutnSlant(width: 9))
                            .animation(.easeOut(duration: 0.25), value: lit)
                    }
                }
                .accessibilityAdjustableAction { direction in
                    switch direction {
                    case .increment: step(6)
                    case .decrement: step(-6)
                    @unknown default: break
                    }
                }
            }
            HStack(spacing: 8) {
                Button("−") { step(-6) }
                    .accessibilityLabel("Decrease storage")
                    .disabled(storage == 0)
                Button("+") { step(6) }
                    .accessibilityLabel("Increase storage")
                    .disabled(storage == 100)
                Text("\(storage) GB of 100 GB")
                    .font(.system(size: 11, design: .monospaced))
                    .foregroundStyle(theme.muted)
                    .padding(.leading, 4)
            }
            .buttonStyle(.tutnSecondary)
            .font(.system(size: 16, weight: .medium, design: .monospaced))
        }
    }

    private func step(_ change: Int) {
        storage = min(100, max(0, storage + change))
    }

    private func meter<Content: View>(_ label: String, value: Int, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(label).font(.system(size: 13))
                Spacer()
                Text("\(value)%")
                    .font(.system(size: 12, design: .monospaced))
                    .foregroundStyle(theme.muted)
                    .contentTransition(.numericText())
            }
            .accessibilityHidden(true)
            content()
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(label)
                .accessibilityValue("\(value) percent")
        }
    }
}

#Preview {
    TUTNCard("Meters") { UsageMeters() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
