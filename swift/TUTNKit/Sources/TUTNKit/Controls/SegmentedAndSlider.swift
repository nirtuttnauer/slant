import SwiftUI

/// A segmented control and a slider with a slanted pixel thumb.
public struct SegmentedAndSlider: View {
    private let views = ["List", "Board", "Timeline"]
    private let range: ClosedRange<Double> = 0.5...3

    @Environment(\.tutnTheme) private var theme
    @Namespace private var selection
    @State private var view = "Board"
    @State private var speed = 1.4

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            segmented
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text("Agent speed").foregroundStyle(theme.muted)
                    Spacer()
                    Text("\(speed, format: .number.precision(.fractionLength(1)))×")
                        .font(.system(size: 13, design: .monospaced))
                }
                .font(.system(size: 13))
                slider
            }
        }
    }

    private var segmented: some View {
        let outer = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let inner = RoundedRectangle(cornerRadius: max(theme.smallRadius - 2, 2), style: .continuous)
        return HStack(spacing: 0) {
            ForEach(views, id: \.self) { item in
                Button {
                    withAnimation(.snappy(duration: 0.25)) { view = item }
                } label: {
                    Text(item)
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(view == item ? theme.text : theme.muted)
                        .frame(maxWidth: .infinity, minHeight: 30)
                        .background {
                            if view == item {
                                inner.fill(theme.surfaceRaised)
                                    .overlay(inner.strokeBorder(theme.lineStrong))
                                    .matchedGeometryEffect(id: "selection", in: selection)
                            }
                        }
                        .contentShape(inner)
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(view == item ? .isSelected : [])
            }
        }
        .padding(3)
        .background(outer.fill(theme.background))
        .overlay(outer.strokeBorder(theme.line))
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Board view")
    }

    private var slider: some View {
        GeometryReader { geometry in
            let fraction = (speed - range.lowerBound) / (range.upperBound - range.lowerBound)
            let thumb: CGFloat = 16
            ZStack(alignment: .leading) {
                Capsule().fill(theme.lineStrong).frame(height: 4)
                Capsule().fill(theme.accent).frame(width: max(4, geometry.size.width * fraction), height: 4)
                SlantedPixel(size: thumb, color: theme.text)
                    .offset(x: (geometry.size.width - thumb) * fraction)
            }
            .frame(maxHeight: .infinity)
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0).onChanged { drag in
                let value = range.lowerBound + Double(drag.location.x / geometry.size.width) * (range.upperBound - range.lowerBound)
                speed = (min(max(value, range.lowerBound), range.upperBound) * 10).rounded() / 10
            })
        }
        .frame(height: 22)
        // VoiceOver and keyboard users get a standard slider.
        .accessibilityRepresentation {
            Slider(value: $speed, in: range, step: 0.1) { Text("Agent speed") }
        }
    }
}

#Preview {
    TUTNCard("Segmented & slider") { SegmentedAndSlider() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
